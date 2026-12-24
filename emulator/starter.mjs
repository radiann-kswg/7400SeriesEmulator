// 自作 CPU のカードと、CPU の全回路を、サンドボックスで開ける回路 JSON にその場で展開する。
// 正本はサブモジュールの card.json と cpu.mjs の結線。ここには写しを持たず、代わりの型番や族も当てはめない。
import {existsSync,readFileSync} from 'node:fs'
import {models} from './cpu.mjs'
import * as library from './catalog.mjs'
import palette from './palette.json' with {type:'json'}
import {dipHeight,empty,unitHeight} from './sandbox.mjs'
import {wirable} from './timed.mjs'

const parts=new Map(library.list().map(p=>[p.id,p]))
const RAIL={GND:0,VCC:1}
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i))

// ---- 置き場所 ----
// 入力からの段の深さを列にし、列の中は、つながる相手の高さの順に並べる。長い列は折り返す。
function arrange(doc,sizes) {
  const outs=p=>p.ic ? parts.get(p.ic).pins.filter(q=>!['input','inout'].includes(q.direction)).map(q=>p.pins[q.pin]) : [p.out]
  const ins=p=>p.ic ? parts.get(p.ic).pins.filter(q=>q.direction==='input').map(q=>p.pins[q.pin]) : p.in
  const maker=new Map(doc.parts.flatMap(p=>outs(p).filter(n=>n && !Object.hasOwn(RAIL,n)).map(n=>[n,p])))
  const depth=new Map()
  function deep(p) {   // 帰還は、たどっている途中の部品で切る
    if (depth.has(p)) return depth.get(p)
    depth.set(p,0)
    if (p.model!=='DFF') depth.set(p,1+Math.max(0,...ins(p).map(n=>maker.get(n)).filter(Boolean).map(deep)))
    return depth.get(p)
  }
  doc.parts.forEach(deep)
  const size=p=>sizes(p)+54, middle=new Map()   // 名札 24、下の注記 17、12 刻みへの丸めの分をあける。middle は部品 → 縦の中央
  let x, tall=620
  // 横長になりすぎる間は、列を長くして並べ直す。
  do { x=260; tall*=1.2; columns() } while (x>tall*2)
  function columns() { for (const d of [...new Set(depth.values())].sort((a,b)=>a-b)) {
    const near=p=>{ const y=ins(p).map(n=>middle.get(maker.get(n))).filter(v=>v!==undefined); return y.length ? y.reduce((a,b)=>a+b)/y.length : 0 }
    const column=doc.parts.filter(p=>depth.get(p)===d).map(p=>[near(p),p]).sort((a,b)=>a[0]-b[0])
    let y=60
    for (const [,p] of column) {
      if (y>60 && y+size(p)>tall) { y=60; x+=230 }
      doc.layout[p.ref]=[x,Math.round(y/12)*12]
      middle.set(p,y+size(p)/2)
      y+=size(p)
    }
    x+=230
  } }
  const rows=Math.max(10,Math.floor(tall/60)), left=Math.ceil(doc.inputs.length/rows)
  doc.inputs.forEach((n,i)=>{ doc.layout[n]=[260-200*(left-Math.floor(i/rows)),60+60*(i%rows)] })
  Object.keys(doc.leds).forEach((id,i)=>{ doc.layout[id]=[x+30+150*Math.floor(i/rows),60+60*(i%rows)] })
}
// DIP と論理シンボルの高い方を空けておき、どちらの表示でも重ならないようにする。
const heights=new Map()
function height(p) {
  if (!p.ic) return 60
  if (!heights.has(p.ic)) heights.set(p.ic,Math.max(dipHeight(parts.get(p.ic).pins.length),library.symbol(p.ic).reduce((h,u)=>h+unitHeight(u),0)))
  return heights.get(p.ic)
}

// 名前の末尾の番号が 0 からそろう線を、上の桁から並べたまとまりにする。
function groups(names) {
  const found=Map.groupBy(names.filter(n=>/\d$/.test(n)),n=>n.replace(/\d+$/,''))
  return [...found].filter(([base,list])=>list.length>2 && range(list.length,i=>base+i).every(n=>list.includes(n)))
    .map(([base,list])=>({name:base.replace(/_$/,''),nets:range(list.length,i=>base+(list.length-1-i))}))
}

// ---- カード ----
const source=path=>new URL('../'+path+'/card.json',import.meta.url)
// 実型番の族。SN74ALS240AN → ALS、SN7489N → 標準 TTL。読み取れなければ undefined とし、標準 TTL とはみなさない。
export const familyOf=device=>{ const found=device?.match(/74([A-Z]*)\d/); return found ? found[1] || 'TTL' : undefined }
const NOTE='IC だけを載せています。入力はスイッチ、出力は LED です。抵抗はプルだけを残し、コンデンサ・表示器・コネクタは省いています。'
// 読めないカードがあっても、ほかのカードと CPU は開けるように、理由を付けて返す。
function card(path) {
  const {name}=palette.cards[path], base={id:'card-'+name.replace(' ','-'),name}
  try { return expand(path,base) } catch (e) { return {...base,title:name,reason:e.message} }
}
function expand(path,base) {
  const {name}=base, file=source(path)
  if (!existsSync(file)) return {...base,title:name,reason:'サブモジュールが未取得'}
  const {title,connector,components}=JSON.parse(readFileSync(file)), ics=components.filter(c=>c.part), reasons=new Set()
  const doc={...empty(),title:name+'　'+title,note:NOTE}
  for (const c of ics) {
    const part=parts.get(c.part)
    if (!part?.use) { reasons.add(c.part+' を模擬できない'); continue }
    const family=familyOf(c.device)
    if (part.system==='74' && !part.families.includes(family)) { reasons.add((c.device ?? c.part)+' の族を決められない'); continue }
    const pins={}
    for (const {pin,direction} of part.pins) {
      const net=c.pins[pin]
      if (net===undefined) throw Error(name+' '+c.ref+' の '+pin+' 番がありません')
      if (direction==='ground' && net!=='GND' || direction==='power' && net!=='VCC') throw Error(name+' '+c.ref+' の電源端子が合いません: '+pin)
      if (wirable(direction) && net!=='NC') pins[pin]=net
    }
    doc.parts.push({ref:c.ref,ic:c.part,...part.system==='74' ? {family} : {},pins})
  }
  if (reasons.size) return {...base,title,reason:[...reasons].join('、')}
  const signals=connector.signals ?? [], driven=new Set(), read=new Set(), count=new Map()
  for (const p of doc.parts) for (const {pin,direction} of parts.get(p.ic).pins) if (p.pins[pin]) {
    const n=p.pins[pin]
    count.set(n,(count.get(n) ?? 0)+1)
    if (['input','inout'].includes(direction)) read.add(n)
    if (direction!=='input') driven.add(n)
  }
  for (const n of Object.keys(RAIL)) if (count.has(n)) doc.pulls[n]=RAIL[n]
  const manual=new Set(components.filter(c=>c.kind==='SW').flatMap(c=>Object.values(c.pins)))
  for (const c of components.filter(c=>['R','RN'].includes(c.kind))) {
    const nets=Object.values(c.pins), rail=nets.find(n=>Object.hasOwn(RAIL,n))
    if (rail) for (const n of nets) if (n!==rail && count.has(n)) doc.pulls[n]=RAIL[rail]
  }
  doc.inputs=[...read].filter(n=>!driven.has(n) && !Object.hasOwn(RAIL,n) && (!Object.hasOwn(doc.pulls,n) || signals.includes(n) || manual.has(n)))
  // コネクタの並びに合わせると、スイッチと LED がカードの端子と同じ順になる。
  const order=n=>{ const i=signals.indexOf(n); return i<0 ? Infinity : i }
  doc.inputs.sort((a,b)=>order(a)-order(b) || (a<b ? -1 : 1))
  // コネクタの表に出力がないカード（表示の駆動など）は、ほかの IC が読まない出力に LED を付ける。
  let outputs=[...driven].filter(n=>signals.includes(n)).sort((a,b)=>order(a)-order(b))
  if (!outputs.length) outputs=[...driven].filter(n=>!read.has(n))
  outputs.forEach((n,i)=>{ doc.leds['LED'+(i+1)]=n })
  // 1 か所にしかつながらない線は、開放のままにする。
  for (const p of doc.parts) for (const [pin,n] of Object.entries(p.pins)) if (count.get(n)===1 && !doc.inputs.includes(n) && !outputs.includes(n) && !Object.hasOwn(doc.pulls,n)) delete p.pins[pin]
  doc.events=[Object.fromEntries(doc.inputs.map(n=>[n,doc.pulls[n] ?? (n.endsWith('_n') ? 1 : 0)]))]
  doc.groups=groups([...doc.inputs,...outputs])
  arrange(doc,height)
  return {...base,title,doc}
}

// ---- CPU ----
const GATE={Not:'NOT',And:'AND',Or:'OR',XOr:'XOR',D_FF:'DFF'}
const CPUS={
  td4:{name:'TD4',model:'td4',cards:[]},
  ttm8:{name:'TTM8',model:'ttm8',cards:[]},
  x5y2dp:{name:'X5Y2DP',model:'x5y2dp',cards:['decimalist/hw/cards/out','decimalist/structure/hw/cards/show']},
  '7400sccp8':{name:'7400sCCP8',model:'7400sccp8',suite:'sccp8_ops',without:'乗算の組',cards:['processor/hw/cards/reg8_574']}
}
// CPU の結線と、その検証の表を返す。表は試験でも使う。
export async function machine(id) {
  const {name,model,suite:wanted,without,cards}=CPUS[id], {suite,parts:wiring}=(await models[model]()).find(b=>!wanted || b.suite.id===wanted)
  const family=new Map(cards.flatMap(path=>JSON.parse(readFileSync(source(path))).components).filter(c=>c.part).map(c=>[c.part,familyOf(c.device)]))
  const ics=wiring.filter(p=>p.part).length
  const doc={...empty(),delay:'zero',title:name+' の全回路',
    note:(ics ? '実際の IC は、カード（'+cards.map(path=>palette.cards[path].name).join('・')+'）の '+ics+' 個だけです。ほかは' : '実際の IC は使わず、すべて')+'理想の論理素子 '+(wiring.length-ics)+' 個（部品番号が G で始まる）で代えています。'+
      (without ? without+'は載せていません。' : '')+'素子の遅延は 0 なので、時間は論理段（Δ）で見ます。'}
  doc.inputs=[...suite.inputs]
  doc.parts=wiring.map((p,i)=>{
    if (p.gate) return {ref:'G'+(i+1),model:GATE[p.gate],in:p.b===undefined ? [p.a] : [p.a,p.b],out:p.y,...p.gate==='D_FF' ? {initial:0} : {}}
    if (parts.get(p.part).system==='74' && !family.get(p.part)) throw Error('族を決められません: '+p.part)
    return {ref:p.ref,ic:p.part,family:family.get(p.part),pins:Object.fromEntries(parts.get(p.part).pins.filter(q=>wirable(q.direction) && p.pins[q.pin]!=='NC').map(q=>[q.pin,p.pins[q.pin]]))}
  })
  const used=new Set(doc.parts.flatMap(p=>p.ic ? Object.values(p.pins) : p.in))
  for (const n of Object.keys(RAIL)) if (used.has(n)) doc.pulls[n]=RAIL[n]
  // RAM と 1 番以降の出力ポートは数が多いので、LED を付けない。
  const net=n=>suite.taps?.[n] ?? n, watched=suite.outputs.filter(n=>!/^(RAM|OUT[1-9]\d*_)/.test(n))
  for (const n of watched) doc.leds['LED_'+n]=net(n)
  // X5Y2DP の桁は二五進なので、2 進の数として読めるのは PC だけ。
  doc.groups=groups(watched).filter(g=>id!=='x5y2dp' || g.name==='PC').map(g=>({name:g.name,nets:g.nets.map(net)}))
  const levels=suite.rows.map(r=>Object.fromEntries(suite.inputs.map(n=>[n,r[n]])))
  doc.events=levels.map((r,i)=>Object.fromEntries(Object.entries(r).filter(([n,v])=>!i || levels[i-1][n]!==v)))
  arrange(doc,height)
  return {doc,suite,levels,net}
}

const cards=()=>Object.keys(palette.cards).map(card)
export const list=()=>({cards:cards().map(({id,name,title,reason})=>({id,title:name+'　'+title,reason})),cpus:Object.entries(CPUS).map(([id,{name}])=>({id:'cpu-'+id,title:name+' の全回路'}))})
export async function open(id) {
  if (id.startsWith('cpu-') && Object.hasOwn(CPUS,id.slice(4))) return (await machine(id.slice(4))).doc
  const found=cards().find(c=>c.id===id)
  if (!found?.doc) throw Error('開けない回路です: '+id+(found ? '　'+found.reason : ''))
  return found.doc
}
