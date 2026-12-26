import {open as simulate,plain,wirable} from '/timed.mjs'
import * as edit from '/sandbox.mjs'
import {moments,readout} from '/observe.mjs'

const $=id=>document.getElementById(id)
const NS='http://www.w3.org/2000/svg'
const make=(node,attrs,kids)=>{
  for (const [k,v] of Object.entries(attrs ?? {})) {
    if (v===undefined || v===false) continue
    if (k.startsWith('on')) node.addEventListener(k.slice(2),v)
    else node.setAttribute(k,v===true ? '' : v)
  }
  node.append(...kids.flat().filter(k=>k!==null && k!==undefined && k!==false))
  return node
}
const h=(tag,attrs,...kids)=>make(document.createElement(tag),attrs,kids)
const s=(tag,attrs,...kids)=>make(document.createElementNS(NS,tag),attrs,kids)

let library=null, inside=null, catalog=new Map()
// at は何回目の入力か、moment はその中の何番目の変化か（Infinity は最後）。
let doc=edit.empty(), sim=null, frames=[], at=0, moment=Infinity
let selected=null, from=null, pointer=null, past=[], future=[], view={x:0,y:0,k:1}
const STORE='7400-sandbox'
const MAX_EVENTS=1000

const say=(text,bad=false)=>{ $('message').textContent=text; $('message').className=bad ? 'bad' : ''; mode() }
const mode=()=>{ $('mode').textContent=(from ? '配線中' : selected ? '選択中' : '待機中')+'　'+(doc.inputs.length+doc.parts.length+Object.keys(doc.leds).length)+' 部品　注意 '+$('alerts').textContent }

// ---- 模擬 ----
function rerun() {
  frames=[]
  sim=simulate(doc,library)
  for (const e of doc.events) {
    frames.push(sim.advance(e))
    if (frames.at(-1).status==='unsettled') break
  }
  at=Math.min(at,frames.length-1)
  moment=Infinity
}
const clampMoment=()=>{ const list=moments(frames,at); moment=Math.max(0,Math.min(moment,list.length-1)); return list }

function commit(next,{replace=false,last=false}={}) {
  const before=doc
  try { doc=next; rerun() } catch (e) { doc=before; rerun(); render(); say(e.message,true); return false }
  if (!replace) { past.push(before); if (past.length>200) past.shift(); future=[] }
  if (last) at=frames.length-1
  try { localStorage.setItem(STORE,JSON.stringify(doc)) } catch { /* 保存できない設定でも操作は続ける */ }
  say('')
  render()
  return true
}
const attempt=f=>{ try { return commit(f()) } catch (e) { say(e.message,true); return false } }

// 入力を 1 つ加える。前の時点を見ているときは、そこから先を捨ててやり直す。
function input(...events) {
  if (at<frames.length-1) { doc={...doc,events:doc.events.slice(0,at+1)}; rerun() }
  if (frames.at(-1)?.status==='unsettled') return say('未整定で止まっています。配線を直すか、前の入力へ戻ってください。',true)
  if (doc.events.length+events.length>MAX_EVENTS) return say('入力の履歴が '+MAX_EVENTS+' 回に達しました。新しく始めてください。',true)
  // 途中で未整定になったら、そこまでの入力だけを残す。
  const ran=[]
  for (const e of events) {
    ran.push(e); frames.push(sim.advance(e))
    if (frames.at(-1).status==='unsettled') break
  }
  doc={...doc,events:[...doc.events,...ran]}
  at=frames.length-1; moment=Infinity
  try { localStorage.setItem(STORE,JSON.stringify(doc)) } catch { /* 同上 */ }
  render()
}
const inputNow=n=>doc.events.slice(0,at+1).findLast(e=>Object.hasOwn(e,n))?.[n] ?? 'Z'

// ---- 図形 ----
const {PITCH}=edit, WIDTH=108, BAR=24   // BAR は型番を入れる名札の高さ
function shape(id,p=doc.parts.find(p=>p.ref===id)) {
  const [x,y]=doc.layout[id]
  if (doc.inputs.includes(id)) return {kind:'switch',id,x,y,w:84,h:36,pins:[{id,x:96,y:18,side:1}]}
  if (Object.hasOwn(doc.leds,id)) return {kind:'led',id,x,y,w:36,h:36,pins:[{id,x:-10,y:18,side:-1}]}
  if (!p.ic) return {kind:'gate',id,x,y,w:WIDTH,h:Math.max(p.in.length*PITCH+24,60),part:p,
    pins:[...p.in.map((_,i)=>({id:id+'.in'+i,x:-10,y:24+i*PITCH,side:-1,num:'',name:'入力 '+(i+1)})),{id:id+'.out',x:WIDTH+10,y:24,side:1,num:'',name:'出力'}]}
  return {kind:'ic',id,x,y,part:p,info:catalog.get(p.ic),...outline(id,p)}
}

// IC の外形。DIP は実物の端子の並び、論理シンボルは回路ごとの枠に分け、入力を左、出力を右に置く。
const symbols=new Map()
function outline(id,p) {
  const {ic}=p, w=Math.max(WIDTH,Math.ceil((title(p).length*14+4)/12)*12)   // 型番は 1 字 14px。8 字以上なら胴を広げる
  const info=catalog.get(ic), pin=(q,x,y,side,more)=>({id:id+'.'+q.pin,num:q.pin,name:q.name,x,y,side,...more})
  if (!info || doc.look!=='symbol') {
    const n=info?.pins.length ?? 14, half=n/2
    return {w,h:edit.dipHeight(n),pins:(info?.pins ?? []).map((q,i)=>pin(q,i<half ? -10 : w+10,18+(i<half ? i : n-1-i)*PITCH,i<half ? -1 : 1,{fixed:!wirable(q.direction)}))}
  }
  if (!symbols.has(ic)) symbols.set(ic,library.symbol(ic))
  const units=symbols.get(ic), pins=[], cells=[]
  let y=0
  for (const u of units) {
    const sides=[-1,1].map(side=>u.pins.filter(q=>q.side===side)), rows=Math.max(...sides.map(a=>a.length)), h=edit.unitHeight(u)
    for (const list of sides) list.forEach((q,i)=>pins.push(pin(q,q.side<0 ? -10 : w+10,y+h/2+(u.shape ? i-(list.length-1)/2 : i-(rows-1)/2)*PITCH,q.side,
      {clock:q.clock,lift:Boolean(u.shape),low:!u.shape && /^~\{/.test(q.name)})))
    cells.push({...u,y,h})
    y+=h
  }
  return {w,h:y,pins,cells}
}
// 門の記号（MIL）。[輪郭, 出力側の先端, 入力線の終わり]
const GATES={BUF:['M38 -13L64 0L38 13Z',64,38],AND:['M36 -14H50A14 14 0 0 1 50 14H36Z',64,36],OR:['M34 -14Q44 0 34 14C50 14 60 9 66 0C60 -9 50 -14 34 -14Z',66,42]}
GATES.XOR=[GATES.OR[0]+'M29 -14Q39 0 29 14',66,42]
function drawCell(c,pins,w) {
  if (!c.shape) return []
  const [d,tip,back]=GATES[c.shape], mid=c.y+c.h/2, ins=pins.filter(p=>p.side<0 && p.y>c.y && p.y<c.y+c.h), ys=ins.map(p=>p.y), end=tip+(c.invert ? 8 : 0)
  // 入力が門の背より広いときは、背を上下に延ばして受ける。
  const wing=Math.max(...ys)-mid>12 && s('path',{class:'lead',d:`M36 ${Math.min(...ys)}V${Math.max(...ys)}`})
  return [s('path',{class:'lead',d:ins.map(p=>`M0 ${p.y}H${Math.abs(p.y-mid)>12 ? 36 : back}`).join('')+`M${end} ${mid}H${w}`}),wing,
    s('path',{class:'gate',d,transform:`translate(0 ${mid})`}),c.invert && s('circle',{class:'gate',cx:tip+4,cy:mid,r:4}),
    // ひし形と下線は、開放形の出力の印。
    c.open && s('path',{class:'gate',d:`M${end+6} ${mid}l5 -5l5 5l-5 5zM${end+6} ${mid+8}h10`})]
}
const ids=()=>[...doc.inputs,...doc.parts.map(p=>p.ref),...Object.keys(doc.leds)]
let shown={}   // 見ている時点の値
let clash=new Set()   // 見ている時点で競合している線
let doubt=new Set()   // 見ている時点で、電圧を保証できず X と読んでいる端子
const valueOf=net=>net===null ? 'free' : clash.has(net) ? 'vC' : 'v'+(shown[net] ?? 'Z')
const WORDS={vC:'競合',v0:'L',v1:'H',vX:'不定',vZ:'浮き',free:'未接続'}

// 値を資料で確かめていない事柄。配置した部品の下に添える。
function unproven(p) {
  const used=library.conditions(p.ic,p.family ?? catalog.get(p.ic).family,doc.supply)
  const list=[doc.delay!=='zero' && used.delay===undefined && '遅延',used.levels===undefined && '電圧'].filter(Boolean)
  return list.length ? list.join('・')+' 未検証' : ''
}

function curve(a,b) {
  const reach=Math.max(26,Math.min(110,Math.hypot(a.x-b.x,a.y-b.y)*.42))
  return `M${a.x} ${a.y}C${a.x+a.side*reach} ${a.y} ${b.x+(b.side ?? 0)*reach} ${b.y} ${b.x} ${b.y}`
}

// 値ごとに形も変える: H は塗り、L は中抜き、不定は ×、浮きは丸、競合は !。
function pad(v,x,y) {
  if (v==='vZ') return [s('circle',{class:'pad',cx:x,cy:y,r:4.6})]
  const e=v==='free' ? 3.4 : 5, box=s('rect',{class:'pad',x:x-e,y:y-e,width:2*e,height:2*e})
  const mark={vX:`M${x-3} ${y-3}l6 6m0 -6l-6 6`,vC:`M${x} ${y-3.4}v4m0 2v1`}[v]
  return mark ? [box,s('path',{class:'mark',d:mark})] : [box]
}

// 部品の形と線の道筋。値だけが変わったときと、見る場所を動かしたときは作り直さない。
let plan={key:[]}
function layout() {
  const key=[doc.inputs,doc.parts,doc.leds,doc.pulls,doc.layout,doc.look]
  if (key.every((v,i)=>v===plan.key[i])) return plan
  const parts=new Map(doc.parts.map(p=>[p.ref,p])), shapes=ids().map(id=>shape(id,parts.get(id))), places=new Map(), nets=new Map(), legs=[], first=new Map()
  for (const g of shapes) for (const p of g.pins) places.set(p.id,{x:g.x+p.x,y:g.y+p.y,side:p.side})
  for (const [net,ends] of Map.groupBy(edit.terminals(doc),t=>t.net)) {
    for (const t of ends) nets.set(t.id,net)
    // 近い端子から順に継ぎ足す。配線の長さが短くなり、たどりやすい。
    const [root,...rest]=ends.map(t=>places.get(t.id)).filter(Boolean), far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
    if (!root) continue
    first.set(net,root)
    const left=rest.map(b=>({a:root,b,d:far(root,b)}))
    while (left.length) {
      const next=left.reduce((m,q)=>q.d<m.d ? q : m), {a,b}=next
      legs.push({net,a,b,d:curve(a,b)})
      left.splice(left.indexOf(next),1)
      for (const q of left) { const d=far(b,q.b); if (d<q.d) { q.a=b; q.d=d } }
    }
  }
  return plan={key,shapes,places,nets,legs,first}
}

// 部品が多い回路では、見えている部品と、そこにつながる線だけを描く。引いて見ているときは、部品を値の色の四角にし、名前と端子を省く。
const MANY=150, FAR=.45
let drawn=null   // いま描いてある範囲と、省いているかどうか
const windowed=()=>{ const r=$('board').getBoundingClientRect(); return {x0:-view.x/view.k,y0:-view.y/view.k,x1:(r.width-view.x)/view.k,y1:(r.height-view.y)/view.k} }
function drawFar({shapes,legs}) {
  const box=g=>`M${g.x} ${g.y}h${g.w}v${g.h}h${-g.w}z`, value=g=>g.kind==='switch' ? 'v'+inputNow(g.id) : g.kind==='led' ? valueOf(doc.leds[g.id]) : g.kind==='gate' ? valueOf(g.part.out) : ''
  const paths=(list,look,d)=>[...Map.groupBy(list,look)].map(([c,all])=>s('path',{class:c,d:all.map(d).join('')})), mine=shapes.filter(g=>g.id===selected)
  return s('g',{class:'far'},...paths(legs,l=>'wire '+valueOf(l.net),l=>l.d),...paths(shapes,g=>'block '+value(g),box),
    ...paths(legs.filter(l=>'net:'+l.net===selected),()=>'wire mine',l=>l.d),...paths(mine,()=>'mine',box))
}

// 見る場所だけを動かす。描いてある範囲の外へ出るときに限り、描き直す。
function slide() {
  const w=windowed(), d=drawn
  if (d.far!==(doc.parts.length>MANY && view.k<FAR) || w.x0<d.x0 || w.y0<d.y0 || w.x1>d.x1 || w.y1>d.y1) return drawBoard()
  const gap=24*view.k*(view.k<.3 ? 10 : 1), dots=$('dots')
  for (const [k,v] of Object.entries({width:gap,height:gap,x:view.x-gap/2,y:view.y-gap/2})) dots.setAttribute(k,v)
  dots.firstChild.setAttribute('x',gap/2-.5); dots.firstChild.setAttribute('y',gap/2-.5)
  const snap=v=>Math.round(v*devicePixelRatio)/devicePixelRatio   // 画素の境目に合わせて、文字をにじませない
  $('scene').setAttribute('transform',`translate(${snap(view.x)} ${snap(view.y)}) scale(${view.k})`)
}

function drawBoard() {
  const board=$('board'), focused=document.activeElement?.closest?.('#board [data-id]')?.dataset.id
  const plan=layout(), {places,nets}=plan, many=doc.parts.length>MANY, far=many && view.k<FAR
  const w=windowed(), pad4=(w.x1-w.x0)/4
  drawn=many && !far ? {x0:w.x0-pad4,y0:w.y0-pad4,x1:w.x1+pad4,y1:w.y1+pad4,far} : {x0:-Infinity,y0:-Infinity,x1:Infinity,y1:Infinity,far}
  const near=(x0,y0,x1,y1)=>x1>=drawn.x0 && x0<=drawn.x1 && y1>=drawn.y0 && y0<=drawn.y1
  const boxes=[]
  const parts=far ? [drawFar(plan)] : plan.shapes.filter(g=>near(g.x-60,g.y-30,g.x+g.w+110,g.y+g.h+30)).map(g=>{
    const {id}=g, on=selected===id
    if (g.part) boxes.push(s('rect',{x:g.x,y:g.y,width:g.w,height:g.h}))
    const pins=g.pins.map(p=>{
      if (p.fixed) return s('g',{class:'pin fixed'},s('rect',{class:'pad',x:p.x-3,y:p.y-3,width:6,height:6}))
      const net=nets.get(p.id) ?? null, bad=doubt.has(p.id), v=bad ? 'vX' : valueOf(net)
      return s('g',{class:'pin '+v+(from===p.id ? ' from' : ''),tabindex:0,role:'button','data-pin':p.id,'data-id':p.id,
        'aria-label':(g.kind==='switch' ? 'スイッチ ' : g.kind==='led' ? 'LED ' : '')+p.id+' '+plain(p.name ?? '')+' '+WORDS[v]+(net ? ' 線 '+net : '')+(bad ? ' は '+WORDS[valueOf(net)]+'。電圧を保証できないので不定と読みます' : '')},
        s('circle',{class:'hit',cx:p.x,cy:p.y,r:11}),...pad(v,p.x,p.y))
    })
    const lift=g.kind==='ic' ? BAR : g.kind==='gate' ? 20 : 0
    const labels=lift ? [
      // IC の名札は型番だけ。部品番号は、端子番号の列の上に出す。
      ...g.kind==='ic' ? [s('text',{class:'model on-bar',x:g.w/2,y:-4,'text-anchor':'middle'},title(g.part)),s('text',{class:'name',x:-6,y:-8,'text-anchor':'end'},id)] :
        [s('text',{class:'name on-bar',x:g.w/2,y:-6,'text-anchor':'middle'},id+'　'+g.part.model)],
      ...g.pins.flatMap(p=>[
        s('text',{class:'pinname'+(/^~\{/.test(p.name) ? ' bar' : ''),x:p.side<0 ? (p.clock ? 13 : p.lift ? 4 : 7) : g.w-(p.lift ? 4 : 7),y:p.y+(p.lift ? -3 : 4),'text-anchor':p.side<0 ? 'start' : 'end'},plain(p.name)),
        p.num && s('text',{class:'num',x:p.x+p.side*9,y:p.y-5,'text-anchor':p.side<0 ? 'end' : 'start'},p.num)]),
      g.info && s('text',{class:'unproven',x:g.w/2,y:g.h+17,'text-anchor':'middle'},unproven(g.part))] : []
    const v=g.kind==='led' ? valueOf(doc.leds[id]) : g.kind==='switch' ? 'v'+inputNow(id) : ''
    const now=g.kind==='switch' ? inputNow(id) : null
    const body=g.kind==='switch' ? [s('rect',{class:'slot',x:0,y:0,width:g.w,height:g.h}),
        now!=='Z' && s('rect',{class:'knob',x:now===1 ? g.w/2 : 0,y:0,width:g.w/2,height:g.h}),
        s('text',{class:'name',x:0,y:-7},id+(now==='Z' ? '　切り離し' : '')),
        ...[0,1].map(b=>s('text',{class:now===b ? 'now' : '',x:g.w*(b ? .75 : .25),y:g.h/2+4,'text-anchor':'middle'},String(b)))] :
      g.kind==='led' ? [s('path',{class:'rays',d:'M18 -1v-6M18 37v6M34 2l4 -4M34 34l4 4M2 2l-4 -4M2 34l-4 4'}),s('circle',{class:'lens',cx:18,cy:18,r:14}),
        s('text',{class:'glyph',x:18,y:22,'text-anchor':'middle'},{vX:'?',vZ:'~',vC:'!'}[v] ?? ''),
        s('text',{class:'name',x:52,y:22},(doc.leds[id] ?? id)+(v==='free' ? '' : ' '+(v==='vC' ? '競合' : v.slice(1))))] :
      [s('rect',{class:'body',x:0,y:0,width:g.w,height:g.h}),s('rect',{class:'head-bar',x:-.75,y:-lift,width:g.w+1.5,height:lift}),
        g.kind==='ic' && !g.cells && s('path',{class:'head-bar',d:`M${g.w/2-7} 0a7 7 0 0 0 14 0`}),
        ...(g.cells ?? []).flatMap(c=>[c.y>0 && s('path',{class:'cut',d:`M0 ${c.y}H${g.w}`}),...drawCell(c,g.pins,g.w)]),
        ...g.pins.map(p=>p.clock && s('path',{class:'lead',d:`M0 ${p.y-5}L9 ${p.y}L0 ${p.y+5}`})),
        ...g.pins.map(p=>p.low && s('circle',{class:'gate',cx:p.side<0 ? -3 : g.w+3,cy:p.y,r:3}))]
    return s('g',{class:'part '+(g.kind==='led' || g.kind==='switch' ? g.kind+' ' : '')+(on ? 'on ' : '')+(g.kind==='led' ? v : ''),
      transform:`translate(${g.x} ${g.y})`,'data-part':id,'data-id':'part:'+id,tabindex:0,role:'group','aria-label':id+(g.part?.ic ? ' '+title(g.part) : '')},
      s('rect',{class:'frame',x:-4,y:-4-lift,width:g.w+8,height:g.h+8+lift}),...body,...labels,...pins)
  })
  const wires=[], over=[]
  if (!far) {
    // プルの付いた線は、最初の端子の外側に電源か GND の印を出す。
    for (const net of Object.keys(doc.pulls)) if (plan.first.has(net)) {
      const {x,y,side}=plan.first.get(net), up=doc.pulls[net]===1, px=x+side*34
      wires.push(s('g',{class:'pull '+valueOf(net)},s('path',{d:`M${x} ${y}H${px}`}),s('path',{d:up ? `M${px} ${y}V${y-7}M${px-7} ${y-7}h14` : `M${px} ${y}V${y+6}M${px-7} ${y+6}h14M${px-4} ${y+9}h8`}),
        s('text',{x:px+side*11,y:y+4,'text-anchor':side<0 ? 'end' : 'start'},up ? 'H' : 'L')))
    }
    for (const {net,a,b,d} of plan.legs) if (near(a.x,a.y,a.x,a.y) || near(b.x,b.y,b.x,b.y)) {
      const look='wire '+valueOf(net)+(selected==='net:'+net ? ' on' : '')
      wires.push(s('path',{class:look,d}),valueOf(net)==='vC' && s('path',{class:'wire gap',d}),s('path',{class:'grab','data-net':net,d}))
      over.push(s('path',{class:look+' over',d}))
    }
  }
  // 線は部品の下に描き、IC の中を通る所だけ上から薄く重ねる。
  const start=from && places.get(from)
  board.classList.toggle('wiring',Boolean(from))
  board.replaceChildren(s('defs',{},s('pattern',{id:'dots',patternUnits:'userSpaceOnUse'},s('rect',{class:'grid',width:1,height:1})),s('clipPath',{id:'inside'},...boxes)),
    s('rect',{width:'100%',height:'100%',fill:'url(#dots)'}),s('g',{id:'scene'},
    ...parts.length ? [] : [s('text',{class:'name',x:0,y:0},'左の一覧から部品を選ぶと、ここに置きます。')],
    ...wires.filter(Boolean),...parts,s('g',{'clip-path':'url(#inside)'},...over),start && s('path',{class:'rubber',d:pointer ? curve(start,{...pointer,side:0}) : ''})))
  slide()
  if (focused) board.querySelector(`[data-id="${CSS.escape(focused)}"]`)?.focus({preventScroll:true})
}

// 74x00 に族を差し込んだ表示名。74LS00 など。
const model=t=>h('b',{class:'model'},t)
const title=p=>{
  const info=catalog.get(p.ic), family=p.family ?? info?.family
  return info?.system==='74' ? p.ic.replace('x',family==='TTL' ? '' : family) : p.ic
}

let least=.3   // いちばん引いたときの倍率。大きい回路は全体が入るところまで引ける。
function fit() {
  const box=$('board').getBoundingClientRect(), all=layout().shapes
  if (!all.length) { view={x:60,y:80,k:1}; return drawBoard() }
  const x0=Math.min(...all.map(g=>g.x))-50, y0=Math.min(...all.map(g=>g.y))-44
  const x1=Math.max(...all.map(g=>g.x+g.w))+(all.some(g=>g.kind==='led') ? 110 : 50), y1=Math.max(...all.map(g=>g.y+g.h))+30
  const room=Math.min(1.5,box.width/(x1-x0),box.height/(y1-y0)), dpr=devicePixelRatio
  // 等倍以上で入るときは、ドット文字の 1 ドットが画面の画素の整数倍になる倍率へ落とす。
  const k=Math.floor(room*dpr)>=dpr ? Math.floor(room*dpr)/dpr : room<.5 ? room*.94 : room   // 引いた表示では、まわりに余白を残す
  least=Math.min(.3,k)
  view={k,x:(box.width-(x1-x0)*k)/2-x0*k,y:(box.height-(y1-y0)*k)/2-y0*k}
  drawBoard()
}

// ---- 動いた順 ----
// 時刻が決まらない変化は、数えられた分の時刻に「不明」を添える。
const when=(p,f)=>doc.delay==='zero' ? 'Δ'+p.delta : p.time-f.time+' ns'+(p.unknown ? '＋不明' : '')+(p.delta ? ' Δ'+p.delta : '')
function drawWave() {
  const f=frames[at], head=$('scopeTitle')
  if (!f) return
  const event=doc.events[at], what=Object.entries(event).map(([n,v])=>n+'='+v).join('、')
  const list=clampMoment(), here=list[moment]
  head.textContent=(at+1)+' / '+frames.length+' 回目の入力'+(what ? '　'+what : '')+'　'+when(here,f)
  const words={settled:'整定しました',moving:'まだ動いています（区間の終わりで予約が残っています）',unsettled:'未整定のため止めました'}
  $('verdict').textContent=here.end || f.status!=='settled' ? words[f.status] : '伝わる途中です'; $('verdict').className=here.end ? '' : 'bad'
  $('more').hidden=f.status!=='moving' || at<frames.length-1
  $('prev').disabled=at===0; $('next').disabled=at>=frames.length-1
  $('back').disabled=at===0 && moment===0; $('forth').disabled=at>=frames.length-1 && moment===list.length-1
  const LIMIT=240, changes=f.changes.slice(0,LIMIT)
  const points=[...new Map(changes.map(c=>[c.time+':'+c.delta,c])).values()], hazy=new Set(changes.filter(c=>c.unknown).map(c=>c.time+':'+c.delta))
  const names=[...new Set(changes.map(c=>c.net))], left=92, width=Math.max(320,$('wave').clientWidth-8)
  if (!names.length) { $('wave').replaceChildren(h('p',{class:'dim'},'この入力で変わった線はありません。')); $('path').textContent=''; $('wave').onclick=null; return }
  // 横軸は ns。同じ時刻の Δ 段は、重ならないように少しずつ右へずらす。
  const span=Math.max(1,points.at(-1).time-f.time), room=Math.max(0,width-left-90-points.length*10), x=new Map()
  points.forEach((m,i)=>x.set(m.time+':'+m.delta,left+16+(m.time-f.time)/span*room+i*Math.max(10,span===1 ? 44 : 10)))
  const end=Math.max(width-14,...x.values())+0, row=28, top=22, y=(n,v)=>top+names.indexOf(n)*row+(v===1 ? 5 : v===0 ? 21 : 13)
  const kids=[]
  let ticked=-Infinity
  for (const m of points) {
    const px=x.get(m.time+':'+m.delta)
    if (px-ticked>46 || points.length<24) kids.push(s('path',{class:'rule',d:`M${px} ${top}V${top+names.length*row}`,'stroke-width':1}))
    if (px-ticked>46) { kids.push(s('text',{class:'tick',x:px,y:13,'text-anchor':'middle'},doc.delay==='zero' ? 'Δ'+m.delta : (span===1 && m.delta ? 'Δ'+m.delta : m.time-f.time+' ns')+(hazy.has(m.time+':'+m.delta) ? '＋?' : ''))); ticked=px }
  }
  for (const n of names) {
    kids.push(s('text',{x:4,y:top+names.indexOf(n)*row+17},n))
    const own=changes.filter(c=>c.net===n)
    let px=left, value=own[0].before
    for (const c of [...own,null]) {
      const to=c ? x.get(c.time+':'+c.delta) : end
      kids.push(s('path',{class:'v'+value,d:`M${px} ${y(n,value)}H${to}`}))
      if (c) { kids.push(s('path',{class:'v'+c.after+(c.unknown ? ' hazy' : ''),d:`M${to} ${y(n,value)}V${y(n,c.after)}`}),c.unknown && s('text',{class:'ask',x:to-4,y:top+names.indexOf(n)*row+17,'text-anchor':'end'},'?')); value=c.after; px=to }
    }
  }
  const p=f.path
  if (p) {
    let last=null
    const start=p.from===null ? null : changes.find(c=>c.net===p.from && c.time===f.time)
    if (start) last=[x.get(start.time+':'+start.delta),y(start.net,start.after)]
    for (const hop of p.hops) {
      const c=changes.findLast(c=>c.net===hop.net && c.time===hop.time)
      if (!c) continue
      const next=[x.get(c.time+':'+c.delta),y(c.net,c.after)]
      if (last) kids.push(s('path',{class:'hop',d:`M${last}L${next}`}))
      kids.push(s('circle',{class:'dot',cx:next[0],cy:next[1],r:4}))
      last=next
    }
  }
  const mark=x.get(here.time+':'+here.delta)
  if (mark!==undefined) kids.unshift(s('path',{class:'cursor',d:`M${mark} ${top-4}V${top+names.length*row+4}`}))
  $('wave').onclick=e=>{
    const px=e.clientX-$('wave').firstChild.getBoundingClientRect().left
    const near=points.reduce((a,b)=>Math.abs(x.get(b.time+':'+b.delta)-px)<Math.abs(x.get(a.time+':'+a.delta)-px) ? b : a)
    moment=list.findIndex(p=>p.time===near.time && p.delta===near.delta)
    render()
  }
  $('wave').replaceChildren(s('svg',{width:end+14,height:top+names.length*row+6,role:'img','aria-label':'変わった線を、変わった順に並べた波形'},...kids.filter(Boolean)))
  const count=source=>p?.hops.filter(q=>q.source===source).length ?? 0, unknown=count('missing'), slow=count('maxOnly'), bare=count('ideal'), lent=p?.hops.filter(q=>q.borrowed).length
  const basis=[p && p.hops.length>bare && (doc.delay==='max' ? '最大値' : '代表値'),slow && '代表値がない '+slow+' 段は最大値',bare && '理想の素子 '+bare+' 段は 0 ns と数えています'].filter(Boolean).join('、')
  $('path').replaceChildren(...p?.hops.length ? [f.status!=='settled' ? '最後の変化までの経路　' : f.unknown ? '時刻の分からない段があるため、いちばん遅い経路は決められません。最後に数えた経路　' : 'いちばん遅い経路　',h('b',{},(p.hops.length>8 ? '… → ' : '')+[p.from,...p.hops.map(q=>q.net)].filter(Boolean).slice(-9).join(' → ')),
    doc.delay==='zero' ? '　'+p.hops.length+' 段' : (p.ns===null ? '　合計は不明（数えられた分 '+p.known+' ns'+(unknown ? '、値のない段 '+unknown : '')+(lent ? '、別の電圧の値で代用した段 '+lent : '')+'）' : '　'+p.ns+' ns（'+basis+'）')] : [],
    f.changes.length>LIMIT ? '　最初の '+LIMIT+' 回の変化だけを描いています（全 '+f.changes.length+' 回）。' : '')
}

// ---- 右の欄 ----
function drawInputs() {
  $('inputs').replaceChildren(...doc.inputs.length ? doc.inputs.map(n=>{
    const now=inputNow(n)
    return h('div',{},h('b',{},n),
      h('span',{class:'seg',role:'group','aria-label':n},[0,1,'Z'].map(v=>h('button',{'aria-pressed':String(now===v),'data-key':n+v,onclick:()=>input({[n]:v})},String(v)))),
      h('button',{'data-key':n+'p',title:'反転して戻す',disabled:now!==0 && now!==1,onclick:()=>input({[n]:1-now},{[n]:now})},'1 回打つ'))
  }) : [h('p',{class:'dim'},'スイッチを置くと、ここで 0・1・Z を切り替えられます。')])
}

// 宣言した線のまとまりを数として読む。途中の値と整定した値を同じ所に、別の名前で並べる。
function drawReadouts() {
  const digits=r=>r ? r.bits.join('')+'　'+(r.number ?? (r.bits.includes('X') ? '不定' : '浮き')) : 'まだありません'
  const here=clampMoment()[moment], stamp=(at+1)+' 回目の入力　'+when(here,frames[at])+'　'
  $('readouts').replaceChildren(...(doc.groups ?? []).map(g=>{
    const r=readout(frames,at,moment,g.nets)
    return h('div',{class:'readout '+r.state},h('b',{},g.name),
      h('button',{'aria-label':g.name+' の表示をやめる',onclick:()=>commit({...doc,groups:doc.groups.filter(q=>q!==g)})},'外す'),
      h('div',{class:'bits'},g.nets.map((n,i)=>h('span',{class:'v'+r.raw.bits[i]+(r.changed[i] ? ' changed' : ''),title:n+(r.changed[i] ? '（この時点で変化）' : '')},String(r.raw.bits[i]),h('i',{},r.changed[i] ? '▲' : ''))),
        h('strong',{},r.raw.number===null ? '数にならない' : String(r.raw.number))),
      h('p',{class:'state'},stamp+{settled:'整定した値です',moving:'途中の値です',unsettled:'未整定で止めた時点の値です'}[r.state]),
      h('dl',{},h('dt',{},'直近の整定値'),h('dd',{},digits(r.settled)),h('dt',{},'この入力の最終結果（計算済みの参考値）'),h('dd',{},r.final ? digits(r.final) : '整定していません')))
  }))
}
$('group').addEventListener('submit',e=>{
  e.preventDefault()
  const nets=$('groupNets').value.trim().split(/\s+/).filter(Boolean)
  if (attempt(()=>edit.group(doc,nets.join(' '),nets))) $('groupNets').value=''
})

const link=(url,text)=>/^https:\/\//.test(url ?? '') ? h('a',{href:url,target:'_blank',rel:'noreferrer'},text) : text
function drawSelected() {
  const box=$('selected'), rows=[]
  const row=(name,...value)=>rows.push(h('dt',{},name),h('dd',{},...value))
  const net=selected?.startsWith('net:') ? selected.slice(4) : null
  box.hidden=!selected
  if (!selected) return box.replaceChildren()
  let heading, actions=[], opened=null   // heading は文字列か、その並び。opened は中を開ける IC
  if (net!==null) {
    const ends=edit.terminals(doc).filter(t=>t.net===net)
    heading='線 '+net
    row('名前',h('input',{value:net,'aria-label':'線の名前',onchange:e=>{ const to=e.target.value.trim(); if (attempt(()=>edit.renameNet(doc,net,to))) select('net:'+to); else e.target.value=net }}))
    row('値',WORDS[valueOf(net)])
    row('つながっている端子',h('div',{class:'actions'},ends.map(t=>h('button',{title:'外す','aria-label':t.id+' を外す',onclick:()=>attempt(()=>edit.disconnect(doc,t.id))},t.id+' を外す'))))
    const now=doc.pulls[net]
    row('抵抗',h('span',{class:'seg',role:'group','aria-label':'プル'},[[1,'H へ'],[0,'L へ'],[null,'なし']].map(([v,t])=>
      h('button',{'aria-pressed':String((now ?? null)===v),onclick:()=>attempt(()=>edit.pull(doc,ends[0].id,v))},t))))
  } else if (doc.inputs.includes(selected)) {
    heading='スイッチ '+selected
    row('名前',h('input',{value:selected,'aria-label':'スイッチの名前',onchange:e=>{ const to=e.target.value.trim(), old=selected; if (attempt(()=>edit.renameNet(doc,old,to))) select(to); else e.target.value=old }}))
  } else if (Object.hasOwn(doc.leds,selected)) heading='LED '+selected
  else {
    const p=doc.parts.find(p=>p.ref===selected), info=p.ic && catalog.get(p.ic)
    heading=p.ic ? [h('b',{},p.ref),'　',model(title(p))] : [p.ref+'　'+p.model]
    if (!p.ic) row('種類','真理値表の素の部品（遅延 0）')
    if (info) {
      opened=p
      const family=p.family ?? info.family, sheet=info.timing[family], rule=library.families[family], used=library.conditions(p.ic,family,doc.supply)
      const near=(v,verb)=>v===undefined || v===0 || v===doc.supply ? '。' : '。'+doc.supply+' V に対して '+v+' V の列'+verb
      row('機能',info.title || '名称の記録なし')
      if (info.families.length>1) row('族',h('select',{'aria-label':'族',onchange:e=>attempt(()=>{
        const next=structuredClone(doc), q=next.parts.find(q=>q.ref===selected); q.family=e.target.value; return next })},
        info.families.map(f=>h('option',{value:f,selected:f===family},library.families[f].title+(info.timing[f] ? '' : '（遅延は未検証）')))))
      row('分類',library.categories[info.category])
      if (info.roles.length) row('CPU での役割',info.roles.map(r=>r.tags.map(t=>library.tags[t]).join('・')+'（'+r.card+'）').join('、'))
      if (info.equivalent.length) row('対応する 74 系',h('div',{class:'actions'},info.equivalent.map(model)))
      const url=info.reference.match(/https:\/\/\S+/)?.[0]
      row('論理と端子の出典',link(url,info.reference.replace(/;?\s*https:\/\/\S+/,'') || '資料を開く'))
      row('論理の試験',info.system==='74' ? '7400SeriesStructures の試験に、この型番の動作例があります。' : '資料の式か機能表と、このリポジトリの試験で照合しています。')
      row('遅延の出典',...sheet ? [link(sheet.url,[sheet.maker,sheet.device,sheet.doc,'p.'+sheet.page].filter(Boolean).join(' ')),
        sheet.cond ? '　'+sheet.cond : '　代表値は 25 ℃・CL 50 pF、最大値は −40〜85 ℃',
        used.delay===undefined ? '。'+doc.supply+' V に使える列がないため、この部品の遅延は不明として伝えます。' : near(used.delay,used.borrowed ? 'で代用します。その電圧の値ではないので、時刻は不明として伝えます。' : 'を使います。'),
        used.maxOnly ? '代表値の記載がない経路は最大値を使います。' : '',info.system==='74' ? '論理の出典の品とは別の場合があります。' : ''] :
        ['未検証。この族の値を資料で照合していないため、値を入れず、不明として伝えます。'])
      row('電圧の条件',rule.doc ? rule.doc+(rule.supply ? '　電源 '+rule.supply.join('〜')+' V' : '')+(used.levels===undefined ? '。'+doc.supply+' V に使える値がないため、つないだ相手が読めるかは不明です。' : near(used.levels,'で比べます。')+(rule.levels[doc.supply] || Object.keys(rule.levels).length===1 ? '' : '資料に '+doc.supply+' V の列はなく、'+used.levels+' V の条件を 5 V±10 % で使うときの下限の値として読んでいます。')+'保証できない値は、受け側が X と読みます。') : '未検証。この族の電源範囲と入出力電圧は照合していないため、つないだ相手が読めるかは不明です。')
      if (info.note) row('扱い',info.note)
    }
  }
  if (net===null) actions=[opened && inside && h('button',{onclick:()=>openInside(opened)},'中を開く'),h('button',{onclick:drop},'消す')]
  box.replaceChildren(h('h2',{},...[heading].flat()),h('dl',{},...rows),h('div',{class:'actions'},...actions))
}

// ---- 型番の中 ----
const OPS={NOT:'反転',BUF:'そのまま通す',LATCH:'ラッチ',RISE:'立ち上がりで記憶',FALL:'立ち下がりで記憶',MUX:'2 つから選ぶ',TRI:'3 ステート出力',OC:'開放形の出力',DEFAULT:'浮いたときの既定値'}
const DEPTH={
  element:['素子図',()=>'このゲートを素子で描いた図です。'],
  elements:['素子層まで',()=>'NAND と NOT に分けた教材の図と、その素子の図です。'],
  gates:['ゲートまで',(g,f)=>'教材の図までです。'+f+' の '+g.missing.join('・')+' は図なしです。別の族の図では代用しません。'],
  two:['2 入力の例',(g,f)=>'このゲートは '+g.inputs+' 入力ですが、図は 2 入力の例です。'+(g.missing ? f+' の '+g.missing.join('・')+' は図なしです。' : '')],
  binary:['2 値の説明例',()=>'H と L だけの動きを説明する例です。不定や浮き、入力の同時変化では、模擬の結果と違うことがあります。'],
  stage:['出力段の例',()=>'出力段の作りを示す例です。'],
  none:['図なし',(g,f)=>f+' に、この動きの図はありません。別の族の図では代用しません。']}
// ~{Q} の形の端子名は、上に線を引いて出す。
const signal=name=>name.split(/(~\{.*?\})/).filter(Boolean).map(t=>/^~\{/.test(t) ? h('span',{class:'bar'},t.slice(2,-1)) : t)
const signals=names=>names.flatMap((n,i)=>[i ? '　' : null,...signal(n)])
const LETTER={0:'L',1:'H',X:'X',Z:'Z'}
const level=v=>h('i',{class:'level v'+v,title:WORDS['v'+v]},LETTER[v])
// 図は 1 度だけ読み、名前の書かれた場所を覚える。
const plans=new Map()
const spots=src=>plans.get(src) ?? plans.set(src,fetch(src).then(r=>r.ok ? r.text() : Promise.reject(Error('図を読めません: '+src))).then(inside.places)).get(src)
function openInside(p) {
  const info=catalog.get(p.ic), family=p.family ?? info.family, name=library.families[family].title, groups=inside.inside(info,family)
  const size=g=>['AND','NAND','OR','NOR','XOR'].includes(g.op) ? g.inputs+' 入力' : OPS[g.op]
  const log=inside.watch(doc,library,p.ref,groups,at,moment), now=log.at(-1)
  // 名前と値の組。値は、部品が読んでいる入力と、遅延を除いて求めた出力。
  const terms=(names,nets)=>names.flatMap((n,i)=>[i ? '　' : null,h('b',{},signal(n)),level(now[nets[i]])])
  // 読み終えた図を使い回し、値を替えてもスクロールの位置を保つ。
  const images=new Map()
  const show=(g,gate=g.gates[0],picked={},scroll=0)=>{
    const [label,why]=DEPTH[g.level], can=g.level==='element' || Boolean(g.pattern), shown=can ? inside.overlay(g,gate,log) : null
    for (const b of $('gates').querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.group===g))
    const again=(...change)=>{ const key=document.activeElement?.dataset?.key; show(g,...change,$('figure').scrollTop); $('figure').querySelector(`[data-key="${key}"]`)?.focus({preventScroll:true}) }
    const figure=f=>{
      // 教材を分けた先の素子の図には、選んだゲート 1 個の値を重ねる。
      const same=f.op ? shown?.parts.filter(q=>q.op===f.op) ?? [] : [], part=same.find(q=>q.ref===picked[f.op]) ?? same[0], marks=f.op ? part?.marks : shown?.marks
      const values=marks ? Object.entries(marks).map(([n,v])=>plain(n)+' = '+LETTER[v]).join('、') : ''
      const img=images.get(f.src) ?? images.set(f.src,h('img',{src:f.src})).get(f.src)
      img.alt=(f.op ?? g.op)+' の図　'+f.note+(values && '　いまの値 '+values)
      const sheet=h('a',{href:f.src,target:'_blank',class:'sheet'},img)
      if (marks) spots(f.src).then(list=>sheet.append(...list.filter(m=>Object.hasOwn(marks,m.name)).map(m=>{
        // style 属性は CSP で止まるので、要素の style に入れる。
        const mark=h('span',{class:'at'+(m.left ? ' left' : /^[GU]\d+$/.test(m.name) ? ' gate' : ''),'aria-hidden':'true'},level(marks[m.name]))
        Object.assign(mark.style,{left:m.x*100+'%',top:m.y*100+'%'})
        return mark
      }))).catch(e=>say(e.message,true))
      return h('figure',{},h('figcaption',{},(f.op ? f.op+'　' : '')+f.note,same.length>1 ? h('span',{class:'seg',role:'group','aria-label':'値を重ねる '+f.op},
        same.map(q=>h('button',{'aria-pressed':String(q===part),'data-key':f.src+q.ref,onclick:()=>again(gate,{...picked,[f.op]:q.ref})},q.ref))) : part && '　'+part.ref),sheet)
    }
    $('figure').replaceChildren(h('p',{},h('b',{},g.op),'　'+size(g)+'　'+label),h('p',{class:'dim'},why(g,name),
        can ? shown ? '' : g.op+' の教材の図は、この入力では収束しないか、モデルと違う値になります。図に値は重ねていません。' : g.figures.length ? 'この図には値を重ねません。' : ''),
      h('ul',{'aria-label':'つながりと、いまの値',class:'links'},g.gates.map((x,i)=>{
        const text=[...terms(x.outs,x.nets.outs),' ← ',...terms(x.ins,x.nets.ins)]
        return h('li',{},can && g.gates.length>1 ? h('button',{class:'plain','aria-pressed':String(x===gate),'data-key':'gate'+i,onclick:()=>again(x,picked)},text) : text)
      })),
      ...g.figures.map(figure))
    $('figure').scrollTop=scroll
  }
  $('insideTitle').replaceChildren(h('b',{},p.ref),model(title(p)),'の等価モデル')
  $('insideNote').textContent='仕様の動きをゲートで表した等価モデルです。この IC の内部回路ではありません。図は '+name+' の代表例か教材です。値は '+(at+1)+' 回目の入力　'+when(clampMoment()[moment],frames[at])+' のもので、遅延を除いて求めています。素子の電圧と電流は計算していません。'
  $('gates').replaceChildren(...groups.map(g=>{
    const b=h('button',{onclick:()=>show(g)},h('b',{},g.op),h('i',{},g.gates.length+' 個'),h('span',{},size(g)+'　'+DEPTH[g.level][0]))
    b.group=g
    return h('li',{},b)
  }))
  show(groups[0])
  $('inner').showModal()
}

function drawDiagnostics() {
  const f=frames[at], bad=[], notes=[]
  const add=(text,target,level='bad')=>(level==='bad' ? bad : notes).push(h('li',{},h('button',{class:level,onclick:()=>select(target)},text)))
  const why=d=>d.from+' の '+d.level+' は'+(d.level==='H' ? '最低 '+d.out+' V、'+d.to+' は '+d.need+' V 以上が必要です。プルアップか HCT を検討してください。' :
    '最大 '+d.out+' V、'+d.to+' は '+d.need+' V 以下が必要です。')
  const levels=sim.issues.filter(d=>d.kind==='level'), told=new Set()
  for (const d of f?.diagnostics ?? []) {
    if (d.kind==='misread') {
      const id=d.ref+'.'+d.pin, level=d.value===1 ? 'H' : 'L', cause=levels.filter(q=>q.to===id && q.level===level)
      if (told.has(id+level)) continue
      told.add(id+level)
      add(id+'（線 '+d.net+'）は、届いた '+level+' の電圧を保証できないので X と読みます。'+why(cause[0]),'net:'+d.net)
    }
    if (d.kind==='conflict') add('線 '+d.net+' で '+d.drivers.map(x=>x.replace('input.','スイッチ ')).join(' と ')+' が違う値を出しています。',
      'net:'+d.net)
    if (d.kind==='floating') add(d.ref+' の '+d.pin+' 番（線 '+d.net+'）が浮いています。'+(d.reads==='X' ? '値は決まりません。' : d.reads===1 ? 'TTL なので H と読みます。' : 'L と読みます。'),'net:'+d.net)
  }
  for (const d of sim.issues) {
    if (d.kind==='supply') add(d.ref+' の電源は '+d.range.join('〜')+' V です。'+d.supply+' V は範囲外です。',d.ref)
    if (d.kind==='level' && !told.has(d.to+d.level)) add(why(d),'net:'+d.net)
  }
  // 数の多い知らせは、族や部品でまとめて 1 件にする。
  const list=(a,n=6)=>a.slice(0,n).join('・')+(a.length>n ? ' ほか '+(a.length-n) : '')
  const vague=sim.issues.filter(d=>d.kind==='unknown-level'), lines=[...new Set(vague.map(d=>d.net))]
  if (lines.length) {
    const used=[...new Set(vague.flatMap(d=>d.refs))], names=used.map(ref=>sim.devices.find(d=>d.ref===ref).family)
    add(doc.supply+' V の入出力電圧を照合していない族（'+list([...new Set(names)])+'）が関わる線 '+lines.length+' 本（'+list(lines)+'）は、読めるかどうか不明です。値はそのまま伝えます'+(doc.delay==='zero' ? '。' : 'が、通った先の時刻も不明です。'),used[0],'note')
  }
  const pulled=sim.issues.filter(d=>d.kind==='pull').map(d=>d.net)
  if (pulled.length) add('プルアップの抵抗値は未確認です（線 '+list(pulled)+'）。H として伝えますが、電流と立ち上がりの時間を計算していないので、保証はしません。','net:'+pulled[0],'note')
  const late=Map.groupBy(f?.missing ?? [],q=>q.ref)
  if (late.size) add('遅延の値がない部品 '+late.size+' 個（'+list([...late].map(([ref,q])=>ref+' の '+q[0].from+'→'+q[0].to+' 番'),4)+'）を通りました。そこから先の時刻は不明です。途中の短い変化（ハザード）を見落とすことがあります。',[...late.keys()][0],'note')
  for (const d of f?.diagnostics ?? []) if (d.kind==='open')
    add(d.ref+' の未接続の入力 '+d.pins.length+' 本（'+d.pins.join('・')+' 番）は '+(d.reads==='X' ? '不定' : d.reads===1 ? 'H' : 'L')+' と読みます。',d.ref,'note')
  $('alerts').textContent=bad.length ? bad.length+' 件' : 'なし'
  $('diagnostics').replaceChildren(...bad.length+notes.length ? [...bad,...notes] : [h('li',{class:'dim'},'いまの回路に気になる点はありません。')])
}

function render() {
  // 描き直しても、押していたボタンに焦点を残す。
  const key=document.activeElement?.dataset?.key
  $('supply').value=String(doc.supply)
  for (const [id,v] of [['delay',doc.delay],['look',doc.look]]) for (const b of $(id).children) b.setAttribute('aria-pressed',String(b.dataset.v===v))
  $('title').textContent=doc.title ?? ''
  const about=[doc.note,doc.parts.length>MANY && '引いている間は名前と端子を省きます。ホイールで寄ると、見えている部品とその線を描きます。'].filter(Boolean)
  $('note').textContent=about.join(''); $('note').hidden=!about.length
  $('undo').disabled=!past.length; $('redo').disabled=!future.length
  if (selected?.startsWith('net:') ? !edit.terminals(doc).some(t=>'net:'+t.net===selected) : !ids().includes(selected)) selected=null
  const p=clampMoment()[moment], order=(a,b)=>a.time-b.time || a.delta-b.delta
  shown=p.values
  const current=frames[at].diagnostics.filter(d=>d.from && order(d.from,p)<=0 && (!d.to || order(p,d.to)<0))
  clash=new Set(current.filter(d=>d.kind==='conflict').map(d=>d.net))
  doubt=new Set(current.filter(d=>d.kind==='misread').map(d=>d.ref+'.'+d.pin))
  drawInputs(); drawReadouts(); drawSelected(); drawDiagnostics(); drawBoard(); drawWave(); mode()
  if (key) document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus()
}
function select(id) { selected=id; drawSelected(); drawBoard(); mode() }
function drop() {
  if (!selected || selected.startsWith('net:')) return
  const id=selected
  selected=null
  attempt(()=>edit.remove(doc,id))
}
const travel=(a,b)=>{ if (!a.length) return; b.push(doc); commit(a.pop(),{replace:true}) }

// ---- 端子・部品・基板の操作 ----
const toBoard=e=>{ const r=$('board').getBoundingClientRect(); return {x:(e.clientX-r.left-view.x)/view.k,y:(e.clientY-r.top-view.y)/view.k} }
function press(pin) {
  if (!from) { from=pin; pointer=null; say('つなぐ相手の端子を選んでください。Esc でやめます。'); return drawBoard() }
  const a=from
  from=null; pointer=null
  if (a===pin) {
    const net=edit.netOf(doc,pin)
    say('')
    return select(net===null ? pin.split('.')[0] : 'net:'+net)
  }
  if (!attempt(()=>edit.connect(doc,a,pin))) drawBoard()
}
let drag=null
$('board').addEventListener('pointerdown',e=>{
  if (e.button) return
  const pin=e.target.closest('[data-pin]')?.dataset.pin
  if (pin) return press(pin)
  const net=e.target.closest('[data-net]')?.dataset.net
  // 省いて描いている間は、座標から部品を探す。
  const spot=toBoard(e), hit=drawn.far && layout().shapes.find(g=>spot.x>=g.x && spot.x<=g.x+g.w && spot.y>=g.y && spot.y<=g.y+g.h)
  if (net) { from=null; return select('net:'+net) }
  if (from) { from=null; say(''); return drawBoard() }
  const part=e.target.closest('[data-part]')?.dataset.part
  drag={part,hit,start:[e.clientX,e.clientY],origin:part ? doc.layout[part] : [view.x,view.y],moved:false,before:doc}
  $('board').setPointerCapture(e.pointerId)
  if (!part) $('board').classList.add('pan')
})
$('board').addEventListener('pointermove',e=>{
  if (from) { pointer=toBoard(e); const line=$('board').querySelector('.rubber'); return line?.setAttribute('d',curve(layout().places.get(from),{...pointer,side:0})) }
  if (!drag) return
  const dx=e.clientX-drag.start[0], dy=e.clientY-drag.start[1]
  if (!drag.moved && Math.hypot(dx,dy)<4) return
  drag.moved=true
  if (drag.part) {
    const snap=v=>Math.round(v/12)*12
    doc={...doc,layout:{...doc.layout,[drag.part]:[snap(drag.origin[0]+dx/view.k),snap(drag.origin[1]+dy/view.k)]}}
    drawBoard()
  } else { view={...view,x:drag.origin[0]+dx,y:drag.origin[1]+dy}; slide() }
})
$('board').addEventListener('pointerup',()=>{
  if (!drag) return
  const d=drag
  drag=null
  $('board').classList.remove('pan')
  if (!d.moved) {
    if (d.part && d.part===selected && doc.inputs.includes(d.part)) return input({[d.part]:inputNow(d.part)===1 ? 0 : 1})
    return select(d.part ?? (d.hit ? d.hit.id : null))
  }
  if (d.part) { const after=doc; doc=d.before; commit(after); select(d.part) }
})
$('board').addEventListener('wheel',e=>{
  e.preventDefault()
  const r=$('board').getBoundingClientRect(), k=Math.max(least,Math.min(3,view.k*Math.exp(-e.deltaY*.0015))), px=e.clientX-r.left, py=e.clientY-r.top
  view={k,x:px-(px-view.x)*k/view.k,y:py-(py-view.y)*k/view.k}
  slide()
},{passive:false})
$('board').addEventListener('keydown',e=>{
  const pin=e.target.closest('[data-pin]')?.dataset.pin, part=e.target.closest('[data-part]')?.dataset.part
  const move={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key]
  if (['Enter',' '].includes(e.key)) { e.preventDefault(); if (pin) press(pin); else if (part) select(part) }
  else if (move && part && !pin) { e.preventDefault(); const [x,y]=doc.layout[part]; commit({...doc,layout:{...doc.layout,[part]:[x+move[0],y+move[1]]}}); select(part) }
})
addEventListener('keydown',e=>{
  if (e.target.closest?.('input,select,dialog')) return
  if (e.key==='Escape') { from=null; pointer=null; say(''); select(null) }
  else if (e.key==='Delete' || e.key==='Backspace') drop()
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='z') { e.preventDefault(); if (e.shiftKey) travel(future,past); else travel(past,future) }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='y') { e.preventDefault(); travel(future,past) }
})

// 見えている範囲の中央から、重ならない場所を探して置く。
function put(kind) {
  const r=$('board').getBoundingClientRect(), all=layout().shapes
  let x=Math.round((r.width/2-view.x)/view.k/12)*12-48, y=Math.round((r.height/3-view.y)/view.k/12)*12-24
  const form=kind.ic && outline('',kind), size=form ? [form.w,form.h] : [90,36]
  const hits=()=>all.some(g=>x<g.x+g.w+48 && x+size[0]+48>g.x && y<g.y+g.h+48 && y+size[1]+48>g.y)
  for (let i=0;i<400 && hits();i++) { y+=48; if (i%8===7) { y-=384; x+=72 } }
  const {doc:next,id}=edit.add(doc,kind,[x,y])
  if (commit(next)) { select(id); const p=shape(id); if (p.x*view.k+view.x>r.width-160 || (p.y+p.h)*view.k+view.y>r.height) fit() }
}

// ---- 部品の一覧 ----
const SYSTEMS=[['','すべて'],['74','74 系'],['4000','4000 系'],['К155','К155'],['DIP','汎用']]
let system='', all=[]
// 自作 CPU のカードでの使われ方。tag を渡すと、その役割で使うカードだけ。
const used=(p,tag)=>(p.roles ?? []).filter(r=>!tag || r.tags.includes(tag)).map(r=>r.card)
const latin=t=>t.toUpperCase().replace(/[АВЕКМНОРСТХЛИДГ]/g,c=>({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'N',О:'O',Р:'R',С:'S',Т:'T',Х:'H',Л:'L',И:'I',Д:'D',Г:'G'})[c])
const sourced=p=>library.families[p.family].levels ? p.timing[p.family] ? '遅延の出典あり' : Object.keys(p.timing).length ? '遅延は別の族だけ' : '遅延は未検証' :
  p.timing[p.family] ? '電圧は未検証' : '遅延・電圧は未検証'
function drawParts() {
  const words=latin($('query').value.trim()).split(/\s+/).filter(Boolean)
  const match=p=>words.every(w=>{
    const id=latin(p.id), number=w.replace(/^74(HCU|HCT|HC|ALS|AS|LS|S|F|H)?(?=\d)/,'74X')
    return id.includes(w) || id.includes(number) || latin(p.title).includes(w) || (p.equivalent ?? []).some(n=>[w,number].includes(latin(n)))
  })
  const category=$('category').value, tag=$('role').value
  const hits=all.filter(p=>(!system || p.system===system) && (!category || p.category===category) && (!tag || used(p,tag).length) && match(p)), use=hits.filter(p=>p.use), off=hits.filter(p=>p.excluded)
  const rows=[...use.map(p=>h('li',{},h('button',{onclick:()=>put({ic:p.id})},model(p.id),h('i',{},sourced(p)),h('span',{},p.title),tag && h('span',{},used(p,tag).join('、'))))),
    ...words.length ? off.slice(0,40).map(p=>h('li',{},h('div',{class:'off'},model(p.id),h('i',{},'置けません'),h('span',{},p.title+'　'+p.excluded)))) : []]
  $('parts').replaceChildren(...rows)
  $('count').textContent=use.length+' 型番を置けます。'+(off.length ? words.length ? '置けない型番 '+off.length+' 件は理由を添えています。' : '置けない型番は検索すると理由が出ます。' : '')
}
for (const id of ['query','category','role']) $(id).addEventListener('input',drawParts)
$('systems').append(...SYSTEMS.map(([v,t])=>h('button',{'aria-pressed':String(v===system),onclick:e=>{
  system=v
  for (const b of $('systems').children) b.setAttribute('aria-pressed',String(b===e.currentTarget))
  drawParts()
}},t)))

// ---- 上の操作 ----
$('supply').append(...[2,3.3,4.5,5,6,10,12,15].map(v=>h('option',{value:v},v+' V')))
$('supply').addEventListener('change',e=>commit({...doc,supply:Number(e.target.value)}))
$('delay').addEventListener('click',e=>{ const v=e.target.dataset.v; if (v && v!==doc.delay) commit({...doc,delay:v}) })
$('undo').addEventListener('click',()=>travel(past,future))
$('redo').addEventListener('click',()=>travel(future,past))
$('fit').addEventListener('click',fit)
$('look').addEventListener('click',e=>{ const v=e.target.dataset.v; if (v && v!==doc.look) { commit({...doc,look:v}); fit() } })
$('addSwitch').addEventListener('click',()=>put('switch'))
$('addLed').addEventListener('click',()=>put('led'))
$('more').addEventListener('click',()=>input({}))
const go=(i,m=Infinity)=>{ at=i; moment=m; render() }
$('back').addEventListener('click',()=>moment ? go(at,moment-1) : go(at-1))
$('forth').addEventListener('click',()=>moment<moments(frames,at).length-1 ? go(at,moment+1) : go(at+1,0))
$('prev').addEventListener('click',()=>go(at-1))
$('next').addEventListener('click',()=>go(at+1))
function load(raw) {
  let next
  try { next=edit.normalize(raw) } catch (e) { say(e.message,true); return false }
  selected=null; from=null; at=0
  if (!commit(next,{last:true})) return false
  fit()
  return true
}
$('new').addEventListener('click',()=>{ load(edit.empty()); say('新しい回路にしました。Ctrl+Z で前の回路に戻せます。') })
$('save').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,1)],{type:'application/json'}))
  h('a',{href:url,download:'sandbox.json'}).click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
})
$('open').addEventListener('change',async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if (!file) return
  if (file.size>2e6) return say('2 MB を超えるファイルは開けません。',true)
  try { load(JSON.parse(await file.text())) } catch { say('JSON として読めないファイルです。',true) }
})
const EXAMPLES={half_adder:'半加算器',ripple:'リップルカウンタ（途中の値）',counter:'4 ビットカウンタ',jk_latch:'JK ラッチ',mixed_family:'LS から HC へつなぐ'}
$('example').append(...Object.entries(EXAMPLES).map(([v,t])=>h('option',{value:v},t)))
const example=async id=>{
  const res=await fetch((/^(card|cpu)-/.test(id) ? '/starter/' : '/sandbox/')+id+'.json')
  if (!res.ok) return say(await res.text(),true)
  return load(await res.json())
}
// 自作 CPU のカードと、CPU の全回路。開けないカードは、理由を添えて選べなくする。
fetch('/starters.json').then(r=>r.ok ? r.json() : null).then(list=>{
  if (list) $('example').append(...[['自作 CPU のカード',list.cards],['CPU の全回路',list.cpus]].map(([label,all])=>h('optgroup',{label},all.map(c=>h('option',{value:c.id,disabled:Boolean(c.reason)},c.title+(c.reason ? '（'+c.reason+'）' : ''))))))
}).catch(e=>console.error(e))
$('example').addEventListener('change',e=>{ const id=e.target.value; e.target.value=''; if (id) example(id) })
$('legend').append(...[['v1','H'],['v0','L'],['vX','不定'],['vZ','浮き'],['vC','競合']].map(([v,name])=>h('span',{},
  s('svg',{width:46,height:14,'aria-hidden':'true'},s('path',{class:'wire '+v,d:'M2 7H30'}),v==='vC' && s('path',{class:'wire gap',d:'M2 7H30'}),s('g',{class:v},...pad(v,38,7))),name)))
new ResizeObserver(()=>drawWave()).observe($('wave'))
new ResizeObserver(()=>{ if (drawn) slide() }).observe($('board'))   // 広げたときに、描いていない所を残さない

try {
  library=await import('/catalog.mjs')
  all=library.list()
  catalog=new Map(all.filter(p=>p.use).map(p=>[p.id,p]))
  // 選択肢には、置ける型番の数を添える。
  const count=new Map([...Map.groupBy(catalog.values(),p=>p.category)].map(([name,list])=>[name,list.length]))
  $('category').append(...Object.entries(library.categories).map(([id,name])=>h('option',{value:id},name+'（'+(count.get(id) ?? 0)+'）')))
  $('role').append(...Object.entries(library.tags).map(([tag,name])=>h('option',{value:tag},name+'（'+all.filter(p=>used(p,tag).length).length+'）')))
} catch (e) {
  console.error(e)
}
// 図の索引がなくても、回路は動かせる。
try { inside=await import('/inside.mjs') } catch (e) { console.error(e) }
drawParts()
let saved=null
try { saved=JSON.parse(localStorage.getItem(STORE)) } catch { /* 壊れた保存は使わない */ }
if (!library) { load(saved ?? edit.empty()); say('IC の一覧を読めません。README の「まず試す」の手順でサブモジュールを取得してから開き直してください。',true) }
else if (!saved || !load(saved)) await example('half_adder')
past=[]; future=[]; render()
