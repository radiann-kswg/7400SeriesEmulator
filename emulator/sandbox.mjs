// サンドボックスの回路 JSON を作り、直す。画面にも模擬にも依存しない。どの関数も元の doc を変えずに新しい doc を返す。
// 端子の呼び名: IC は "U1.3"（端子番号）、素の部品は "U1.in0"・"U1.out"、スイッチと LED は名前そのもの。
// スイッチは同じ名前のネットを必ず持つ（模擬の inputs がネット名のため）。
export const FORMAT='7400-sandbox'
const NAME=/^[A-Za-z][A-Za-z0-9_]*$/
const copy=doc=>structuredClone(doc)

// 図形の寸法。画面と、カードを並べる starter.mjs が同じ式を使う。
export const PITCH=24
export const dipHeight=pins=>pins/2*PITCH+12
export const unitHeight=({shape,pins})=>Math.max(PITCH*Math.max(...[-1,1].map(side=>pins.filter(q=>q.side===side).length)),shape ? 40 : 0)+8

export const empty=()=>({format:FORMAT,version:1,supply:5,delay:'typ',look:'dip',step:1000,inputs:[],parts:[],leds:{},pulls:{},groups:[],events:[{}],layout:{}})

// すべての結線を {id, net, set} で並べる。set(null) で外す。
function links(doc) {
  return [
    ...doc.inputs.map(n=>({id:n,net:n,input:true})),
    ...doc.parts.flatMap(p=>p.ic ?
      Object.keys(p.pins).map(pin=>({id:p.ref+'.'+pin,net:p.pins[pin],set:n=>{ if (n===null) delete p.pins[pin]; else p.pins[pin]=n }})) :
      [...p.in.map((net,i)=>({id:p.ref+'.in'+i,net,set:n=>{ p.in[i]=n }})),
        {id:p.ref+'.out',net:p.out,set:n=>{ p.out=n ?? fresh(doc) }}]),
    ...Object.keys(doc.leds).map(id=>({id,net:doc.leds[id],set:n=>{ doc.leds[id]=n }}))]
}
export const terminals=doc=>links(doc).filter(l=>l.net!==null).map(({id,net})=>({id,net}))
export const netOf=(doc,id)=>links(doc).find(l=>l.id===id)?.net ?? null

const taken=doc=>new Set([...links(doc).map(l=>l.net),...doc.parts.map(p=>p.ref),...doc.inputs,...Object.keys(doc.leds)])
function fresh(doc,prefix='N') {
  const used=taken(doc)
  let i=1
  while (used.has(prefix+i)) i++
  return prefix+i
}

function rename(doc,from,to,groups=doc.groups ?? []) {
  for (const l of links(doc)) if (l.net===from && l.set) l.set(to)
  for (const g of groups) g.nets=g.nets.map(n=>n===from ? to : n)
  if (Object.hasOwn(doc.pulls,from)) { doc.pulls[to]=doc.pulls[from]; delete doc.pulls[from] }
}

// 相手のいなくなった線を片付ける。プルが付いた線は 1 本でも意味があるので残す。
function tidy(doc) {
  const count=new Map()
  for (const l of links(doc)) if (l.net!==null) count.set(l.net,(count.get(l.net) ?? 0)+1)
  for (const l of links(doc)) if (l.set && l.net!==null && count.get(l.net)===1 && !Object.hasOwn(doc.pulls,l.net) && !l.id.endsWith('.out')) l.set(null)
  for (const n of Object.keys(doc.pulls)) if (!count.has(n)) delete doc.pulls[n]
  const left=new Set(links(doc).map(l=>l.net))
  if (doc.groups) doc.groups=doc.groups.filter(g=>g.nets.every(n=>left.has(n)))
  return doc
}

function assign(doc,id,net) {
  const [ref,pin]=id.split('.'), part=doc.parts.find(p=>p.ref===ref)
  if (part?.ic) part.pins[pin]=net
  else links(doc).find(l=>l.id===id).set(net)
}

export function connect(source,a,b) {
  const doc=copy(source)
  if (a===b) return doc
  const x=netOf(doc,a), y=netOf(doc,b)
  if (x!==null && x===y) return doc
  if (doc.inputs.includes(x) && doc.inputs.includes(y))
    throw Error('スイッチどうしは直接つなげません。間にゲートか三状態の出力を入れてください。')
  if (x!==null && y!==null) {
    if (Object.hasOwn(doc.pulls,x) && Object.hasOwn(doc.pulls,y) && doc.pulls[x]!==doc.pulls[y]) throw Error('プルアップの線とプルダウンの線はつなげません。先に片方を外してください。')
    const keep=doc.inputs.includes(y) || (!doc.inputs.includes(x) && /^N\d+$/.test(x)) ? y : x
    rename(doc,keep===x ? y : x,keep)
  } else {
    const net=x ?? y ?? fresh(doc)
    if (x===null) assign(doc,a,net)
    if (y===null) assign(doc,b,net)
  }
  return doc
}

export function disconnect(source,id) {
  const doc=copy(source), link=links(doc).find(l=>l.id===id)
  if (!link) return doc
  if (link.input) rename(doc,id,fresh(doc),[])   // スイッチの線は残るので、数として読む並びはそのまま
  else link.set(null)
  return tidy(doc)
}

export function pull(source,id,value) {
  const doc=copy(source)
  let net=netOf(doc,id)
  if (net===null) { net=fresh(doc); assign(doc,id,net) }
  if (value===null) delete doc.pulls[net]; else doc.pulls[net]=value
  return tidy(doc)
}

export function add(source,kind,[x,y]) {
  const doc=copy(source), used=taken(doc)
  let id
  if (kind==='switch') {
    id=[...'ABCDEFGHIJKLM'].find(n=>!used.has(n)) ?? fresh(doc,'S')
    doc.inputs.push(id)
    doc.events[0][id]=0
  } else if (kind==='led') {
    id=fresh(doc,'L')
    doc.leds[id]=null
  } else {
    id=fresh(doc,'U')
    doc.parts.push({ref:id,ic:kind.ic,...kind.family ? {family:kind.family} : {},pins:{}})
  }
  doc.layout[id]=[x,y]
  return {doc,id}
}

export function remove(source,id) {
  const doc=copy(source)
  if (doc.inputs.includes(id)) {
    rename(doc,id,fresh(doc))
    doc.inputs=doc.inputs.filter(n=>n!==id)
    for (const e of doc.events) delete e[id]
  } else if (Object.hasOwn(doc.leds,id)) delete doc.leds[id]
  else doc.parts=doc.parts.filter(p=>p.ref!==id)
  delete doc.layout[id]
  return tidy(doc)
}

export function renameNet(source,from,to) {
  const doc=copy(source)
  if (from===to) return doc
  if (!NAME.test(to)) throw Error('名前は英字で始め、英数字と _ だけにしてください。')
  if (taken(doc).has(to)) throw Error('その名前はもう使っています: '+to)
  rename(doc,from,to)
  if (doc.inputs.includes(from)) {
    doc.inputs=doc.inputs.map(n=>n===from ? to : n)
    for (const e of doc.events) if (Object.hasOwn(e,from)) { e[to]=e[from]; delete e[from] }
    doc.layout[to]=doc.layout[from]; delete doc.layout[from]
  }
  return doc
}

// 線のまとまりを、上の桁から並べた数として読む。
export function group(source,name,nets) {
  const doc=copy(source), known=new Set(links(doc).map(l=>l.net))
  const missing=nets.find(n=>!known.has(n))
  if (!nets.length || nets.length>32) throw Error('線の名前を 1〜32 本、空白で区切って入れてください。')
  if (missing) throw Error('その名前の線はありません: '+missing)
  doc.groups=[...(doc.groups ?? []).filter(g=>g.name!==name),{name,nets}]
  return doc
}

// 拡張前の JSON（inputs・parts・events だけ）も読む。置き場所が無ければ左から並べる。
export function normalize(raw) {
  if (!raw || typeof raw!=='object' || !Array.isArray(raw.inputs) || !Array.isArray(raw.parts)) throw Error('回路の JSON ではありません（inputs と parts が必要です）。')
  if (raw.format!==undefined && (raw.format!==FORMAT || raw.version!==1)) throw Error('この版では読めない形式です: '+raw.format+' '+raw.version)
  const doc={...empty(),...copy(raw),format:FORMAT,version:1}
  if (!Array.isArray(doc.groups) || doc.groups.some(g=>typeof g?.name!=='string' || !Array.isArray(g.nets))) throw Error('groups は {name, nets} の並びで書いてください。')
  if (!['dip','symbol'].includes(doc.look)) throw Error('look は dip か symbol で書いてください: '+doc.look)
  if (!Array.isArray(doc.events) || !doc.events.length) doc.events=[{}]
  for (const p of doc.parts) if (p.ic) p.pins ??= {}
  if (!raw.leds) {
    // 旧形式には LED が無い。ほかのどの部品も読んでいない出力に付ける。
    const read=new Set(doc.parts.flatMap(p=>p.in ?? []))
    for (const p of doc.parts) if (p.out && !read.has(p.out) && !Object.values(doc.leds).includes(p.out)) doc.leds[fresh(doc,'L')]=p.out
  }
  const place=(ids,x,y,dx,dy,rows)=>ids.forEach((id,i)=>{ doc.layout[id] ??= [x+dx*Math.floor(i/rows),y+dy*(i%rows)] })
  place(doc.inputs,40,60,0,60,Infinity)
  place(doc.parts.map(p=>p.ref),220,60,230,320,2)
  const right=Math.max(220,...doc.parts.map(p=>doc.layout[p.ref][0]))
  place(Object.keys(doc.leds),right+240,60,0,60,Infinity)
  return doc
}
