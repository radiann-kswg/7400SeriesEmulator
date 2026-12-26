import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import manifest from './cpu/7400sccp8/manifest.json' with {type:'json'}

export const revision='df2dcd7788ec33a5c242e6290d4e44d4b7051fae'
const ids='main acc alu8 bsel clk ctrl io loader_port mul nixie_141 panel_port pc pmem ram reg8_574 rsel'.split(' ')

// Read only the fixed design files from Git. Never use the working tree as a substitute.
function snapshot(){
  const names=['system.json',...ids.flatMap(id=>['card.json','WIRING.md'].map(name=>'cards/'+id+'/'+name))]
  const input=names.map(path=>revision+':hw/'+path+'\n').join('')
  for(const path of ['../processor/','../../7400SeriesProcessor/']){
    const cwd=fileURLToPath(new URL(path,import.meta.url))
    let bytes
    try{
      bytes=execFileSync('git',['--no-replace-objects','--no-lazy-fetch','cat-file','--batch'],{
        cwd,input,windowsHide:true,maxBuffer:4*1024*1024,stdio:['pipe','pipe','pipe']
      })
    }catch{continue}
    if(bytes.subarray(0,bytes.indexOf(10)).toString().endsWith(' missing'))continue
    const data={}
    let pos=0
    for(const name of names){
      const end=bytes.indexOf(10,pos)
      const head=bytes.toString('utf8',pos,end).match(/^[a-f0-9]+ blob (\d+)$/)
      assert.ok(head,'Missing '+name)
      pos=end+1+Number(head[1])
      assert.equal(bytes[pos],10,name)
      data[name]=bytes.toString('utf8',end+1,pos++)
    }
    return data
  }
  throw Error('processor または隣の 7400SeriesProcessor に基準版 df2dcd7 が必要です。')
}

// Compare each table row with card.json, including explicitly open contacts.
export function checkSheet(card,connectors,markdown){
  const expected=new Map(),pins=[]
  function expect(ref,num,net,part){
    const key=ref+'.'+num
    assert.ok(!expected.has(key) && net,card.card+'.'+key)
    expected.set(key,{net,part})
  }
  for(const c of card.components)
    for(const [num,net] of Object.entries(c.pins))expect(c.ref,num,net,c)
  for(const [ref,signals] of Object.entries(connectors))
    signals.forEach((net,i)=>expect(ref,i+1,net))
  const clean=text=>text.replace(/\x60/g,'').trim()
  let section,ref
  for(const [i,line] of markdown.split(/\r?\n/).entries()){
    if(line.startsWith('## ')){
      section=line.slice(3)
      if(section==='ネット一覧')break
      ref=section.split(' — ')[0]
    }
    if(!line.startsWith('| '))continue
    const [p,a,b,c,d]=line.slice(1,-1).split('|').map(s=>s.trim())
    function pin(part,num,text,name='',dir=''){
      const key=part+'.'+num,where=card.card+'.'+key
      const value=expected.get(key)
      assert.ok(value,'Unexpected or duplicate '+where)
      const marked=text.match(/^\x60([^\x60]+)\x60(?: (.*))?$/)
      let net=marked?.[1]??text
      if(net.startsWith('（未接続: ') || net===value.part?.nc?.[num])net='NC'
      assert.equal(net,value.net,where+' WIRING.md L'+(i+1)+' / card.json')
      expected.delete(key)
      const v=value.part
      pins.push({ref:part,num:Number(num),net,name,dir,line:i+1,device:v?.device||v?.value||'接続口',
        note:net==='NC'?clean(text):v?.role||marked?.[2]||section.slice(section.indexOf(' — ')+3)})
    }
    if(/^\d+$/.test(p)){
      if(c!==undefined)pin(ref,p,c,a,b)
      else if(b!==undefined)pin(ref,p,b,a)
      else pin(ref,p,a)
    }else if(/^[A-Z]+\d+$/.test(p)){
      if(section.startsWith('集合抵抗')){
        pin(p,1,b,'共通')
        for(const match of c.matchAll(/(\d+): \x60([^\x60]+)\x60/g))pin(p,match[1],match[2])
      }else{
        assert.equal(section,'受動部品')
        pin(p,1,c)
        pin(p,2,d)
      }
    }
  }
  assert.ok(pins.length && !expected.size,'Missing '+card.card+'.'+expected.keys().next().value)
  return pins
}

// A shared name is meaningful only on one board. Cross boards only at a defined mate.
export function connect(cards,pairs){
  const groups=new Map()
  for(const [id,{pins}] of Object.entries(cards)){
    for(const pin of pins){
      pin.key=id+'.'+pin.ref+'.'+pin.num
      pin.group=pin.net==='NC'?pin.key:id+':'+pin.net
      if(!groups.has(pin.group))groups.set(pin.group,[])
      groups.get(pin.group).push(pin)
    }
  }
  const jack=(id,ref)=>cards[id].pins.filter(p=>p.ref===ref).sort((a,b)=>a.num-b.num)
  for(const [left,a,right,b] of pairs){
    const one=jack(left,a),two=jack(right,b)
    assert.ok(one.length && one.length===two.length,left+'.'+a+' / '+right+'.'+b)
    for(const [i,p] of one.entries()){
      const q=two[i]
      assert.equal(p.num,q.num)
      assert.equal(p.net==='NC',q.net==='NC',p.key)
      if(p.net==='NC')continue
      p.mate=q.key
      q.mate=p.key
      if(p.group===q.group)continue
      const from=groups.get(q.group),to=groups.get(p.group)
      groups.delete(q.group)
      for(const pin of from)pin.group=p.group
      to.push(...from)
    }
  }
}

export function loadWiring(){
  const files=snapshot(),system=JSON.parse(files['system.json'])
  const cards={},jacks={}
  for(const id of ids){
    const card=JSON.parse(files['cards/'+id+'/card.json'])
    assert.equal(card.card,id)
    cards[id]={title:card.title,status:card.status}
    jacks[id]={}
    for(const jack of [card.connector,...(card.extra_connectors??[])].filter(Boolean))
      jacks[id][jack.ref]=jack.port?system.ports[jack.port].signals:jack.signals
  }
  const pairs=[]
  for(const {ref,mate,port} of system.motherboard){
    const other=['loader','panel'].includes(mate)?mate+'_port':mate
    const signals=port?system.ports[port].signals:jacks[other].J1
    assert.deepEqual(jacks[other].J1,signals,ref)
    jacks.main[ref]=signals
    pairs.push(['main',ref,other,'J1'])
  }
  assert.equal(pairs.length,13)
  // io/DESIGN.md: J3 and the register J1 mate by pin number, not by local name.
  pairs.push(['io','J3','reg8_574','J1'])
  for(const id of ids){
    const src='cards/'+id+'/'
    cards[id].pins=checkSheet(JSON.parse(files[src+'card.json']),jacks[id],files[src+'WIRING.md'])
  }
  connect(cards,pairs)
  return {revision,cards,wave:manifest.revision}
}

export function wiringPage(){
  const data=loadWiring()
  const html=readFileSync(new URL('ui/wiring.html',import.meta.url),'utf8')
  return html.replace('<!--snapshot-->',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const page=wiringPage()
  mkdirSync(new URL('../.temp/',import.meta.url),{recursive:true})
  writeFileSync(new URL('../.temp/wiring.html',import.meta.url),page)
  console.log('7400sCCP8 '+revision.slice(0,7)+'  .temp/wiring.html')
}
