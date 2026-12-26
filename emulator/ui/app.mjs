import {simulate,csv} from '/engine.mjs'
import {timeline} from '/timeline.mjs'
import {configureProgram,programWave,showPhase,processorDiagram} from '/processor.mjs'

const $=id=>document.getElementById(id)
const profiles={
  ripple:['3 ビットカウンタ','リップルカウンタ','CLK の立ち下がりで進みます。途中の 000 は確定値に含めません。'],
  bus:['三状態バス','共有バスと出力許可','EA・EB で出力を許可します。両方を切ると Z、逆の値を同時に駆動すると X です。'],
  quad:['4030 · XOR','4030  /  4 回路 XOR','各組の入力が異なるときに Y が 1 になります。4000SeriesCollection の端子表を参照します。'],
  nand:['NAND','2 入力 NAND','入力 A と B をどちらも 1 にすると Y は 0 になります。'],
  feedback:['帰還 NAND','NAND の出力を入力に戻す','EN が 0 なら Y は 1 です。「1 段進む」で EN を 1 にすると、Y が反転を繰り返します。'],
  reg8_574:['7400sCCP8 · 574','出力ポート  /  reg8_574','CLK の立ち上がりで D を保持します。OE_n が 1 の間は Q を切り離します。'],
  out:['X5Y2DP · OUT','十進出力ラッチ  /  out','SH0_n と SH1_n は外部入力です。CLR は VALID だけを消し、桁と carry は保持します。'],
}
let id, spec, result, points, index, busy=false
const isCard=()=>id==='reg8_574'||id==='out'
const isCPU=()=>result.granularity==='phase'
const stoppedCPU=()=>result.status==='unsettled' && result.granularity==='logic'
const color=v=>v===1?'#64f5be':v===0?'#85a4c1':v==='Z'?'#c6a9ff':'#ffbe69'
const text=(x,y,s,fill='#dfecf6',size=16)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-size="${size}">${s}</text>`
const wire=(d,v)=>`<path d="${d}" stroke="${color(v)}" stroke-width="3" fill="none"/>`
const pad=(x,y,n,v)=>`<circle cx="${x}" cy="${y}" r="7" fill="${color(v)}"/>`+text(x,y-18,n+' '+v,color(v))
const box=(x,y,w,h,label,sub)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" stroke="#486176" stroke-width="2" fill="#182936"/>`+
  text(x+w/2,y+h/2-4,label,'#f0fafc',20)+text(x+w/2,y+h/2+22,sub,'#afc5d5',14)

function diagram(v) {
  let drawing=''
  if(stoppedCPU()) {
    drawing=box(204,80,372,128,'行 '+(result.time+1)+'  未整定・Δ512','回路の変化を波形で確認してください')
  } else if(isCPU()) {
    drawing=processorDiagram(points[index].data,result.origin,{box,text,wire},result.isa)
  } else if(id==='ripple') {
    drawing=pad(55,145,'CLK',v.CLK)+wire('M55 145H124',v.CLK)
    for(let i=0;i<3;i++) {
      const x=124+i*208,n='Q'+i
      drawing+=box(x,92,126,106,'U'+(i+1),'TFF  ↓')+wire('M'+(x+126)+' 145h82',v[n])+pad(x+166,145,n,v[n])
    }
    drawing+=text(390,256,'Q2 Q1 Q0   /   '+[v.Q2,v.Q1,v.Q0].join('  '),'#64f5be',23)
  } else if(id==='quad') {
    for(let i=0;i<4;i++) {
      const x=390*(i%2),y=78+142*(i>>1),out='Y'+i
      drawing+=box(x+138,y-47,108,94,'G'+i,'XOR')
      for (let j=0;j<2;j++) {
        const n='I'+(i*2+j),row=y-24+48*j
        drawing+=pad(x+58,row,n,v[n])+wire('M'+(x+58)+' '+row+'h80',v[n])
      }
      drawing+=wire('M'+(x+246)+' '+y+'h84',v[out])+pad(x+330,y,out,v[out])
    }
  } else if(id==='nand') {
    drawing=box(308,84,152,132,'U1','NAND')
    for(const [n,y] of [['A',116],['B',184]])
      drawing+=pad(126,y,n,v[n])+wire('M126 '+y+'H308',v[n])
    drawing+=wire('M460 150H646',v.Y)+pad(646,150,'Y',v.Y)
  } else if(id==='feedback') {
    drawing=box(308,60,152,132,'U1','NAND')+
      pad(126,94,'EN',v.EN)+wire('M126 94H308',v.EN)+
      wire('M460 126H646',v.Y)+pad(646,126,'Y',v.Y)+
      wire('M548 126V246H216V158H308',v.Y)+
      '<circle cx="548" cy="126" r="5" fill="'+color(v.Y)+'"/>'+
      text(380,274,'Y → U1.B',color(v.Y))
  } else if(id==='bus') {
    for(const [i,n,y] of [[1,'A',90],[2,'B',226]]) {
      const enable='E'+n
      drawing+=pad(110,y,n,v[n])+wire('M110 '+y+'H260',v[n])+box(260,y-38,138,76,'U'+i,'TRI')
      drawing+=pad(330,y-58,enable,v[enable])+wire('M330 '+(y-58)+'v20',v[enable])
      drawing+=wire('M398 '+y+'H522V158',v[enable]?v[n]:'Z')
    }
    drawing+=wire('M522 158H663',v.BUS)+pad(663,158,'BUS',v.BUS)
  } else if(id==='reg8_574') {
    drawing=box(278,38,224,236,'U1  ·  574','CLK '+v.CLK+'     OE_n '+v.OE_n)
    for(let i=0;i<8;i++) {
      const y=58+i*28,d=v['D'+i],q=v['Q'+i]
      drawing+=text(128,y+5,'D'+i+'  '+d,color(d))+wire('M176 '+y+'H278',d)+
        wire('M502 '+y+'H604',q)+text(662,y+5,'Q'+i+'  '+q,color(q))
    }
  } else {
    for(const [i,n] of ['O0','O1','O_C','VALID'].entries()) {
      const y=52+i*66
      const word=k=>['Y','X2','X1','X0'].map(p=>v[k+'_'+p]).join('')
      const left=i<2?word('A'+i):i===2?v.C:1
      const right=i<2?word(n):v[n]
      drawing+=text(72,y+5,(i<2?'A'+i:i===2?'C':'VCC')+' '+left)+wire('M129 '+y+'H180',Number(left)>0?1:0)+
        box(180,y-29,170,58,'U'+[1,2,3,5][i],'173')+wire('M350 '+y+'H398',String(right).includes('X')?'X':Number(right)>0?1:0)+
        text(464,y+5,n+' '+right)
    }
    drawing+=box(558,42,194,86,'U6  ·  OR','OUT_INH  '+v.OUT_INH)+
      box(558,165,194,86,'U4  ·  NOR','SHOW  '+v.SHOW)+text(656,282,'DEC '+v.DEC_ON+'  CARRY '+v.CARRY_ON)
  }
  $('diagram').innerHTML=drawing
}

const columnLimit=40
let firstColumn=0
function plot() {
  const rows=[]
  let names=stoppedCPU()?[...new Set([...result.changes.filter(c=>c.delta===512).map(c=>c.net),...spec.inputs])]:
    result.isa?[...spec.inputs,...spec.tests.outputs]:
    isCPU()?['CLK','RST','CF0',...spec.tests.outputs.filter(n=>n!=='CF0'),'IN0','IN1','IN2','IN3']:Object.keys(points[0].values)
  if (result.isa?.fields.Q) {
    const group=$('signals').value
    names=group==='control'?names.filter(n=>!/^(RAM|OUT)/.test(n)):
      ['CLK','Q0','Q1','WRn0','OSTBn0',...names.filter(n=>n.startsWith(group))]
  }
  const limited=isCPU() || stoppedCPU()
  firstColumn=limited?Math.max(0,Math.min(index-columnLimit/2,points.length-columnLimit)):0
  const visible=limited?points.slice(firstColumn,firstColumn+columnLimit):points
  if(id==='out') names.sort((a,b)=>Number(!['CLK','VALID','O_C','OUT_INH','CLR','WINH','OUTLD_n'].includes(a))-Number(!['CLK','VALID','O_C','OUT_INH','CLR','WINH','OUTLD_n'].includes(b)))
  rows.push('<div class="ticks"><label>'+(isCPU()?'行 · 位相':isCard()?'t · PIN':'t · Δ')+'</label>'+visible.map((p,i)=>
    '<button data-i="'+(firstColumn+i)+'">'+(isCPU()?(p.time+1)+(p.values.CLK?' 後':' 前'):
      p.time+(isCard()?'':' · '+p.delta)+(p.end?' ✓':''))+'</button>').join('')+'</div>')
  for (const n of names) {
    let row='<div><label>'+n+'</label>'
    for (const [offset,p] of visible.entries()) {
      const i=firstColumn+offset
      const bit=p.values[n],level=b=>b===1?6:b===0?28:17
      const prev=points[i-1]?.values[n]??bit
      const path=wire('M1 '+level(prev)+'V'+level(bit)+'H100',bit)
      row+='<button class="cell" tabindex="-1" data-i="'+i+'" aria-label="'+n+' '+bit+'"><svg viewBox="0 0 100 34" preserveAspectRatio="none">'+path+
        (typeof bit==='string'?text(50,13,bit,color(bit),13):'')+'</svg></button>'
    }
    rows.push(row+'</div>')
  }
  $('plot').innerHTML=rows.join('')
}

function renderLogic(p,tail) {
  const v=p.values
  const atLimit=tail && index===points.length-1
  $('status').textContent=atLimit?'未整定・Δ'+p.delta:p.diagnostics.length?'要確認':p.end?'整定済み':'遷移中'
  $('status').className=p.diagnostics.length||!p.end?'warn':''
  $('note').textContent=tail?'Δ512 でも信号が変化したため停止しました。途中の値は JSON で保存できます。':
    !p.end?'遷移中です。「整定まで」で次の入力操作に進めます。':profiles[id][2]
  $('step').textContent='t '+p.time+(isCard()?' / PIN':'    Δ '+p.delta)
  $('inputs').innerHTML=spec.inputs.map(n=>'<button '+(p.end?'':'disabled ')+'data-net="'+n+'" aria-pressed="'+(v[n]===1)+'">'+n+'<b>'+v[n]+'</b></button>').join('')
  $('inspect').innerHTML=p.diagnostics.map(d=>'<strong>'+d.net+(d.kind==='conflict'?' 駆動競合 '+d.drivers.join(', '):' 入力開放')+'</strong>').join('')+
    '<h3>この段の変化</h3>'+(p.changes.map(c=>'<div><span>'+c.net+'　'+(c.before??'—')+' → '+c.after+'</span><span>'+(c.drivers.join(', ')||'解放')+'</span></div>').join('')||'変化なし')
}

function render() {
  const p=points[index]
  const stopped=result.status==='unsettled', tail=stopped && p.time===result.time
  diagram(p.values)
  if (isCPU()) {
    showPhase(result,index,spec.manifest.maxCycles)
    $('status').className=$('advance').disabled?'warn':''
  } else renderLogic(p,tail)
  if (stoppedCPU()) {
    $('inputs').hidden=true
    $('panelTitle').textContent='停止時の回路'
    $('panelHint').textContent='Δ'
    $('note').textContent='行 '+(result.time+1)+' で未整定のため停止しました。途中値は JSON に保存できます。「初期状態」で再実行します。'
  }
  $('prev').disabled=!index
  $('next').disabled=index===points.length-1
  $('next').textContent=isCPU()?'次の列 →':isCard()?'次の入力 →':'1 段進む →'
  $('settle').disabled=index===points.length-1
  $('settle').textContent=stopped && index>=points.findLastIndex(q=>q.end)?'末尾まで':'整定まで'
  $('last').hidden=!tail || !result.frames.length
  $('csv').disabled=stopped
  $('csv').title=stopped?'未整定の入力があります。途中値は JSON で保存できます。':'整定値を保存'
  $('settle').hidden=isCard()||isCPU()
  $('clock').hidden=isCPU()||stoppedCPU()||!spec.inputs.includes('CLK')
  $('clock').disabled=!p.end
  for(const b of $('plot').querySelectorAll('button')) b.classList.toggle('current',Number(b.dataset.i)===index)
  for (const tick of $('plot').querySelectorAll('.ticks button')) {
    const active=Number(tick.dataset.i)===index
    tick.tabIndex=active?0:-1
    tick.setAttribute('aria-current',String(active))
  }
  const marker=$('plot').querySelector('.current'), track=$('plot').parentElement
  const offset=marker.getBoundingClientRect().left-track.getBoundingClientRect().left
  const left=$('plot').querySelector('label').offsetWidth
  if(offset<left||offset+marker.offsetWidth>track.clientWidth)
    track.scrollLeft+=offset-left-Math.floor((track.clientWidth-left-marker.offsetWidth)/2)
}

async function load(key,events,test) {
  if(busy) return
  busy=true
  $('trial').disabled=true
  $('error').hidden=true
  $('status').textContent='読込中…'
  try {
    const card=['reg8_574','out'].includes(key)
    const r=card?await fetch('/card/'+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(events||[])}):
      events ? null : await fetch('/'+(key==='quad'?'4030':key)+'.json'+(test?'?test='+encodeURIComponent(test):''))
    if(r && !r.ok) throw Error(await r.text())
    const data=r?await r.json():{...spec}
    if(events && !card) data.events=events
    const machine=key.startsWith('cpu/')
    if (machine && key!=='cpu/'+data.manifest.id) throw Error('manifest.json　id が選択した機種と異なります')
    const wave=machine?programWave(data):card?data:{...simulate(data),inputs:data.inputs,parts:data.parts,events:data.events,versions:data.versions}
    const columns=wave.granularity==='phase'?wave.frames:timeline(wave,[...data.inputs,...data.parts.map(p=>p.out)])
    id=key
    spec=data
    result=wave
    points=columns
    index=isCPU()?1:events||stoppedCPU()?points.length-1:Math.max(0,points.findIndex(p=>p.end))
    $('testLabel').hidden=!(data.choices?.length>1)
    $('trial').replaceChildren(...(data.choices??[]).map(c=>new Option(c.label,c.id,false,c.id===wave.test)))
    $('signals').hidden=!wave.isa?.fields.Q
    $('signals').replaceChildren(new Option('制御・レジスタ','control'))
    if (wave.isa?.fields.Q) for (const key of Object.keys(wave.isa.fields))
      if (/^(RAM|OUT)/.test(key)) $('signals').add(new Option(key.slice(0,-1),key))
    for(const b of $('profiles').children)b.setAttribute('aria-pressed',String(b.dataset.id===id))
    $('title').textContent=machine?data.manifest.name+(wave.isa?'　命令と観測点':'　分岐とレジスタ'):profiles[id][1]
    $('origin').textContent=machine?data.manifest.name+' · '+data.manifest.blocks.PC:card?'JSON · PIN':id==='quad'?'4030 · LOGIC':'JSON · LOGIC'
    $('origin').title=machine?data.manifest.source+' / '+data.manifest.revision:''
    if(machine && data.manifest.id==='7400sccp8')$('origin').textContent+=' · 波形 '+data.manifest.revision
    $('plot').parentElement.scrollTop=0
    configureProgram(wave,selectColumn)
    plot()
    render()
  } catch(e) {
    if (result?.test) $('trial').value=result.test
    if(points) render()
    $('error').textContent=e.message+(['quad','out','reg8_574','cpu/7400sccp8','cpu/x5y2dp'].includes(key)?
      '　固定版のサブモジュールと試験環境を確認してください。':'')
    $('error').hidden=false
  } finally {busy=false;$('trial').disabled=false}
}

function addProfile(key,label) {
  const button=document.createElement('button')
  button.dataset.id=key
  button.textContent=label
  button.setAttribute('aria-pressed','false')
  $('profiles').append(button)
}
for (const [key,[label]] of Object.entries(profiles)) addProfile(key,label)
$('profiles').onclick=e=>{if(e.target.dataset.id) load(e.target.dataset.id)}
async function change(n,cycle=false) {
  if(!n || busy || !points[index].end) return
  const p=points[index], events=spec.events.slice(0,p.time+1)
  if(events.length+(cycle?2:1)>128) { $('error').textContent='128 ステップに達しました。初期状態に戻してください。'; $('error').hidden=false;return }
  events.push({[n]:p.values[n]===1?0:1})
  if(cycle) events.push({CLK:p.values.CLK})
  await load(id,events)
  if(!cycle) $('inputs').querySelector('[data-net="'+n+'"]')?.focus({preventScroll:true})
}
$('inputs').onclick=e=>change(e.target.closest('button')?.dataset.net)
$('clock').onclick=()=>change('CLK',true)
$('trial').onchange=e=>load(id,null,e.target.value)
$('signals').onchange=()=>{plot();render()}
$('reset').onclick=()=>load(id,null,result.test)
$('last').onclick=()=>{selectColumn(points.findLastIndex(p=>p.end));$('next').focus({preventScroll:true})}
$('prev').onclick=()=>selectColumn(index-1)
$('next').onclick=()=>selectColumn(index+1)
$('settle').onclick=()=>{let i=index;while(i+1<points.length){i++;if(points[i].end)break}selectColumn(i)}
$('plot').onclick=e=>{const i=e.target.closest('button')?.dataset.i;if(i!==undefined)selectColumn(Number(i))}
function selectColumn(i) {
  if (busy || i<0 || i>=points.length) return
  index=i
  if ((isCPU() || stoppedCPU()) && (i<firstColumn || i>=firstColumn+columnLimit)) plot()
  render()
}
$('plot').onkeydown=e=>{
  const to={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:points.length-1}
  if (!Object.hasOwn(to,e.key) || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  selectColumn(to[e.key])
  $('plot').querySelector('.ticks .current')?.focus({preventScroll:true})
}
function recalculate(action) {
  if (busy || !isCPU()) return
  try {
    const wave=programWave(spec,result,action)
    result=wave
    points=stoppedCPU()?timeline(wave,[...spec.inputs,...spec.parts.map(p=>p.out)]):wave.frames
    if (action.extend || stoppedCPU()) index=points.length-1
    configureProgram(wave,selectColumn)
    plot()
    render()
    $('error').hidden=true
  } catch (e) {
    $('error').textContent=e.message
    $('error').hidden=false
    render()
  }
}
$('cycle').onchange=e=>selectColumn(Number(e.target.value))
$('bank').onchange=e=>selectColumn(Number(e.target.value))
$('inputWord').onchange=e=>recalculate({index,patch:{IN:Number(e.target.value)}})
$('rst').onclick=()=>recalculate({index,patch:{RST:1-points[index].values.RST}})
$('advance').onclick=()=>{
  if (result.isa) return selectColumn(points[index].instruction.last)
  const next=index+(index%2?2:1)
  if (next<points.length) selectColumn(next)
  else recalculate({extend:true})
}
function save(ext,content) {
  const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a')
  a.download=(result.test??result.id??id)+'.'+ext;a.href=url;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
$('json').onclick=()=>save('json',JSON.stringify(result,null,2))
$('csv').onclick=()=>save('csv',csv(result))
await load('ripple')
try {
  const response=await fetch('/cpus.json')
  if (!response.ok) throw Error(await response.text())
  for (const cpu of await response.json()) {
    const key='cpu/'+cpu.id
    profiles[key]=[cpu.name+' · 命令と波形','','']
    addProfile(key,profiles[key][0])
  }
} catch (e) {
  $('error').textContent='CPU 一覧　'+e.message
  $('error').hidden=false
}
