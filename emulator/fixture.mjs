import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, unlinkSync, rmdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { testFile,requirePass } from './digital.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const hashes={
  'Digital.jar':'72199dd6200b4928a2d72dad7b19f0fa354e92cf0ce9bd6859c75f415b97e388',
  '7400':'12fa10b65abc55d0ebd72eb7b4b7fb788b550072d6b8add272a666be5b88f197',
  '7402':'00df6cd03a8288ffed78afa7a073bc8f3d8537ca9540e18c96d30b2b1a398d4e',
  '7432':'bf0ac459904e965b02a78a07af9defa796f5a0ea59468e739dc5e99794077647',
  '74173':'b0bedf5cc77abd117b4ca45b523f21bea9b3f3e6f242be220751b0d10b9ad3a0',
  '74574':'a913f9b08fa66a81dbf9c5ffba9c5ba1965cc065c071f93de91b01552164fea2'
}
export function digital() {
  const pilot=process.env.DIGITAL_PILOT || join(homedir(),'AppData/Local/7400-Digital-Pilot')
  const home=resolve(process.env.DIGITAL_HOME || join(pilot,'digital/Digital'))
  const bin=join(pilot,'java')
  const jres=existsSync(bin) ? readdirSync(bin).map(d=>join(bin,d,'bin/java.exe')).filter(p=>existsSync(p)) : []
  const java=process.env.DIGITAL_JAVA || jres[0] || 'java'
  function check(path,expected) {
    const got=createHash('sha256').update(readFileSync(path)).digest('hex')
    if (got!==expected) throw Error('SHA-256 mismatch '+path+' '+got)
  }
  const jar=join(home,'Digital.jar')
  check(jar,hashes['Digital.jar'])
  const zip=join(pilot,'Digital-v0.31.zip')
  if (!process.env.DIGITAL_HOME && existsSync(zip))
    check(zip,'12f014c8b99140554f8f7464ebc771bbe3de6af39c83c20463492bcb892afc69')
  console.log('Digital v0.31 JAR SHA-256 '+hashes['Digital.jar'])
  return (suite,components,negative=false)=>{
    for (const part of new Set(components.map(p=>p.part).filter(Boolean))) {
      const id=part.replace('x','')
      const kind=id.length===5?'flipflops':'basic'
      check(join(home,'lib/DIL Chips/74xx',kind,id+'.dig'),hashes[id])
    }
    const dir=join(root,'.temp')
    mkdirSync(dir,{recursive:true})
    const tmp=mkdtempSync(join(dir,'digital-'))
    const circ=join(tmp,'board.dig'), tests=join(tmp,'cases.dig')
    writeFileSync(circ,circuitFile(suite,components))
    writeFileSync(tests,testFile(suite))
    const result=spawnSync(java,['-Djava.awt.headless=true','-cp',jar,'CLI','test','-circ',circ,'-tests',tests,'-verbose'],
      {cwd:home,encoding:'utf8',windowsHide:true,timeout:90000,maxBuffer:16*1024*1024})
    try {
      if (result.error) throw result.error
      if (!negative) requirePass(suite.id,result.status,result.stdout)
      else if (result.status!==1 || !result.stdout.startsWith(suite.id+': failed ('))
        throw Error('Expected a value mismatch in '+suite.id+', got '+result.stdout.slice(0,250))
    } catch(e) {
      e.message+=' '+(result.stderr??'').slice(0,500)+' files: '+tmp
      throw e
    }
    unlinkSync(circ)
    unlinkSync(tests)
    rmdirSync(tmp)
  }
}

function circuitFile({inputs,outputs},components) {
  const elements=[], wires=[]
  function add(type,x,y,key,value) {
    if (!/^[a-zA-Z0-9_.]+$/.test(type) || (key && !/^[A-Za-z][A-Za-z0-9_]*$/.test(value)))
      throw Error('Invalid element or net '+value)
    const attr=key?'<entry><string>'+key+'</string><string>'+value+'</string></entry>':''
    elements.push('<visualElement><elementName>'+type+'</elementName><elementAttributes>'+attr+
      '</elementAttributes><pos x="'+x+'" y="'+y+'"/></visualElement>')
  }
  function port(n,x,y,dx,dy=0) {
    if (n==='NC') return
    const a=x+dx,b=y+dy
    add('Tunnel',a,b,'NetName',n)
    wires.push('<wire><p1 x="'+x+'" y="'+y+'"/><p2 x="'+a+'" y="'+b+'"/></wire>')
  }
  for (const [i,n] of inputs.entries()) {add('In',40,80*i+40,'Label',n); port(n,40,80*i+40,40)}
  for (const [i,n] of outputs.entries()) {add('Out',1640,80*i+40,'Label',n); port(n,1640,80*i+40,-40)}
  if (components.some(p=>p.part)) {
    add('Ground',240,40); port('GND',240,40,40)
    add('VDD',240,120); port('VCC',240,120,40)
  }
  for (const [i,p] of components.entries()) {
    const x=440+(i%3)*400,y=120+Math.floor(i/3)*500
    if (p.part) {
      const id=p.part.replace('x','')
      if (!Object.hasOwn(hashes,id)) throw Error('Unsupported DIL '+id)
      add(id+'.dig',x,y,'Label',p.ref)
      // v0.31 DILShape. Each selected library part has Width=5.
      const count=Object.keys(p.pins).length
      for(let k=1;k<=count;k++) {
        if(k<=count/2) port(p.pins[k],x,y+40*(k-1),-40)
        else port(p.pins[k],x+120,y+40*(count-k),40)
      }
    } else if (p.gate==='TransGate') {
      add(p.gate,x,y)
      port(p.a,x,y,-40); port(p.b,x+40,y,40)
      port(p.en,x+20,y-20,0,-40); port(p.inv,x+20,y+20,0,40)
    } else if (p.gate==='Not') {
      add('Not',x,y)
      port(p.a,x,y,-40); port(p.y,x+40,y,40)
    } else if (p.gate==='XOr') {
      add('XOr',x,y)
      port(p.a,x,y,-40); port(p.b,x,y+40,-40); port(p.y,x+60,y+20,40)
    } else throw Error('Unknown Digital element')
  }
  return '<circuit><version>1</version><attributes/><visualElements>'+elements.join('')+
    '</visualElements><wires>'+wires.join('')+'</wires></circuit>'
}
