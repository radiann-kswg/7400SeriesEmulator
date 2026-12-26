import {behavior,bit} from './behavior.mjs'

// ns と Δ 段で進むイベント駆動の模擬。IC の論理と遅延は library.open が返す部品に任せる。
// 部品: {pins:[{pin,name,direction}], float, evaluate(Map pin→値, 変化した pin, {time,delta}) → Map pin→値,
//        delay(変化した pin[], 出力 pin, 前, 後) → {ns, from, source, borrowed}（出典のない遅延は ns:null、別の電圧の値での代用は borrowed）,
//        reach(出力 pin) → その出力に届く入力 pin の集合（省くと全部）}
// 出典のない遅延は 0 と数えない。時刻は分かっている分だけ進め、その変化と、そこから先の変化に unknown を付ける。
// 電圧を照合していない接続を通った先と、プルアップだけで H に上がる変化も、時刻は分からないものとして unknown を付ける。
const LIMIT={delta:512, changes:20000}
const levels=v=>v===0||v===1
// 反転の印を外した端子名。
export const plain=name=>name.replace(/~\{(.*?)\}/g,'$1')
// 線をつなげる端子か。電源・GND・空き・外付け部品・拡張端子はつなげない。
export const wirable=direction=>!['power','ground','nc','analog','expander'].includes(direction)
const named=id=>{
  if (typeof id!=='string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(id)) throw Error('Invalid identifier: '+id)
  return id
}

// 真理値表の単体部品。遅延 0 の理想素子として扱う。
function ideal(p) {
  const model=behavior.get(p.model)
  if (!model || !Array.isArray(p.in) || p.in.length!==model.arity) throw Error('Unsupported model or invalid inputs: '+p.model)
  if ('initial' in p && (model.initial===undefined || bit(p.initial)==='Z')) throw Error('Invalid initial: '+p.ref)
  const state=model.initial===undefined ? undefined : {q:p.initial??model.initial}
  const ins=p.in.map((_,i)=>'in'+i)
  return {
    title:p.model, float:'X',
    pins:[...ins.map(pin=>({pin,name:pin,direction:'input'})),{pin:'out',name:'out',direction:'output'}],
    nets:Object.fromEntries([...p.in.map((n,i)=>['in'+i,n]),['out',p.out]].filter(([,n])=>n!==null)),   // null は未接続
    evaluate:v=>new Map([['out',model.evaluate(ins.map(i=>v.get(i)),state)]]),
    delay:changed=>({ns:0,from:changed[0],source:'ideal'})
  }
}

export function open(doc, library) {
  const {inputs,parts,pulls={},supply=5,delay='typ',step=1000}=doc
  if (!Array.isArray(inputs) || !Array.isArray(parts)) throw Error('inputs と parts が必要です')
  if (!['typ','max','zero'].includes(delay)) throw Error('Invalid delay: '+delay)
  if (!(supply>0 && supply<=20) || !(step>0)) throw Error('Invalid supply or step')
  if (new Set(inputs.map(named)).size!==inputs.length) throw Error('Duplicate input')

  const nets=new Map()   // 名前 → {value, drivers:Map, sinks:[{device,pin}]}
  const net=n=>nets.get(named(n)) ?? nets.set(n,{value:'Z',drivers:new Map(),sinks:[]}).get(n)
  inputs.forEach(net)
  const devices=new Map()
  for (const p of parts) {
    if (devices.has(named(p.ref))) throw Error('Duplicate part '+p.ref)
    if (p.ic && !library) throw Error('IC の一覧がありません: '+p.ic)
    const d=p.ic ? library.open(p,{supply,delay}) : ideal(p)
    if (delay==='zero') d.delay=changed=>({ns:0,from:changed[0],source:'zero'})   // 論理段（Δ）だけを数える
    d.ref=p.ref
    d.nets ??= p.pins ?? {}
    const by=new Map(d.pins.map(x=>[x.pin,x]))
    for (const pin of Object.keys(d.nets))
      if (!by.has(pin) || !wirable(by.get(pin).direction))
        throw Error('結線できない端子: '+p.ref+'.'+pin)
    d.ins=d.pins.filter(x=>['input','inout'].includes(x.direction)).map(x=>x.pin)
    d.outs=d.pins.filter(x=>x.direction!=='input' && wirable(x.direction)).map(x=>x.pin)
    d.seen=new Map(d.ins.map(pin=>[pin,'Z']))
    d.pending=new Map(d.outs.map(pin=>[pin,[]]))
    d.out=new Map(d.outs.map(pin=>[pin,'Z']))
    devices.set(p.ref,d)
    if (!p.ic) net(p.out)
  }
  // 手書きの JSON では、どこにも出どころのない名前を書き間違いとして止める。画面で編集中の回路は、浮きとして知らせる。
  if (!doc.format) for (const p of parts) if (!p.ic) for (const n of p.in)
    if (n!==null && !nets.has(n) && !(n in pulls) && !parts.some(q=>q.ic && Object.values(q.pins ?? {}).includes(n))) throw Error('Unknown net: '+n)
  for (const d of devices.values()) for (const [pin,n] of Object.entries(d.nets)) {
    if (d.ins.includes(pin)) net(n).sinks.push({device:d,pin}); else net(n)
  }
  for (const [n,v] of Object.entries(pulls)) if (!nets.has(n) || !levels(v)) throw Error('Invalid pull: '+n)

  const resolve=(n,except)=>{
    const active=new Set()
    for (const [id,v] of nets.get(n).drivers) if (id!==except && v!=='Z') active.add(v)
    return active.size>1 ? 'X' : active.size ? [...active][0] : Object.hasOwn(pulls,n) ? pulls[n] : 'Z'
  }
  // 入出力端子は、自分の駆動を除いた「外からの値」を受け取る。
  const seen=(d,pin)=>{
    const n=d.nets[pin]
    const v=n===undefined ? 'Z' : d.out.has(pin) ? resolve(n,d.ref+'.'+pin) : nets.get(n).value
    return doubtful(d.ref+'.'+pin,n,v) ? 'X' : v
  }
  // 電圧を保証できない組（駆動端子 → 受け側の端子と値）。その値を出しているのがその組だけなら、受け側は X と読む。
  const issues=library ? library.check({devices:[...devices.values()]},{supply,pulls}) : []
  const weak=new Map()
  for (const {kind,from,to,level} of issues) if (kind==='level') weak.set(to,new Set(weak.get(to)).add(from+(level==='H' ? 1 : 0)))
  // 電圧を照合していない組（受け側の端子 → 駆動端子）と、プルアップの付いた線（線 → H を保証できない駆動端子）。
  const unread=new Map(), pulled=new Map()
  if (delay!=='zero') for (const i of issues) {
    if (i.kind==='unknown-level') unread.set(i.to,new Set(unread.get(i.to)).add(i.from))
    if (i.kind==='pull') pulled.set(i.net,new Set(i.weak))
  }
  const doubtful=(id,n,v)=>{
    const pairs=weak.get(id)
    if (!pairs || !levels(v)) return false
    const by=[...nets.get(n).drivers].filter(([from,x])=>x===v && from!==id)
    return by.length>0 && by.every(([from])=>pairs.has(from+v))
  }

  // ponytail: 予約は整列済み配列への挿入。数千件を超える回路で遅くなったらヒープに替える。
  const agenda=[]
  const after=(a,b)=>a.time-b.time || a.delta-b.delta
  function schedule(item) {
    let i=agenda.length
    while (i && after(agenda[i-1],item)>0) i--
    agenda.splice(i,0,item)
  }
  const cause=new WeakMap()      // 変化 → {hop, previous}
  const latest=new Map()         // ネット → 直近の変化（値は同じで、駆動する端子だけが替わった場合も含む）
  const conflicts=new Map()      // 続いている競合
  const misreads=new Map()       // 電圧を保証できず X と読んでいる端子
  const vague=new Set()          // 整定するまでの間に、いつ変わったか分からない変化があった線（電圧を照合していない接続では、受け側の端子）
  let now=0, started=false, halted=false

  function react(d,changed,time,delta) {
    for (const [pin,value] of d.evaluate(d.seen,changed,{time,delta})) {
      const id=d.ref+'.'+pin
      const queue=d.pending.get(pin).filter(t=>!t.dropped && !t.done)
      const before=queue.at(-1)?.value ?? d.out.get(pin)
      if (value!==before) {
        const reach=d.reach?.(pin), near=reach ? changed.filter(p=>reach.has(p)) : changed
        const hop=d.delay(near.length ? near : changed,pin,before,value)
        // 届く入力のどれかの時刻が分からなければ、この出力がいつ変わるかも分からない。
        const unknown=hop.ns===null || Boolean(hop.borrowed) || d.ins.some(p=>(vague.has(d.nets[p]) || vague.has(d.ref+'.'+p)) && (!reach || reach.has(p)))
        const item={unknown, time:time+hop.ns, delta:hop.ns ? 0 : delta+1, id, device:d, pin, value,
          hop:{ref:d.ref,from:hop.from,to:pin,ns:hop.ns,source:hop.source,...hop.borrowed ? {borrowed:true} : {}}, previous:latest.get(d.nets[hop.from])}
        // 伝搬遅延（transport）: 後から決まった早い変化が、それ以後の予約を取り消す。
        for (const t of queue) if (after(t,item)>=0) t.dropped=true
        const rest=queue.filter(t=>!t.dropped)
        if ((rest.at(-1)?.value ?? d.out.get(pin))!==value) { rest.push(item); schedule(item) }
        d.pending.set(pin,rest)
      } else d.pending.set(pin,queue)
    }
  }

  function advance(event={}, duration=step) {
    if (halted) throw Error('未整定で停止しています')
    if (!event || typeof event!=='object' || Array.isArray(event)) throw Error('Invalid event')
    if (!agenda.some(t=>!t.dropped)) vague.clear()
    const start=now, end=now+duration, changes=[], diagnostics=[...conflicts.values(),...misreads.values()], missing=new Map()
    for (const [n,v] of Object.entries(event)) {
      if (!inputs.includes(n)) throw Error('Not an input: '+n)
      schedule({time:start,delta:0,id:'input.'+n,net:n,value:bit(v)})
    }
    if (!started) schedule({time:start,delta:0})
    let status='settled'
    while (agenda.length && agenda[0].time<end) {
      const {time,delta}=agenda[0], touched=new Set()
      if (delta>LIMIT.delta || changes.length>=LIMIT.changes) { status='unsettled'; halted=true; break }
      const why=new Map(), unsure=new Set()
      while (agenda.length && agenda[0].time===time && agenda[0].delta===delta) {
        const t=agenda.shift()
        if (t.dropped || !t.id) continue
        t.done=true
        if (t.device) t.device.out.set(t.pin,t.value)
        const n=t.net ?? t.device.nets[t.pin]
        if (n===undefined) continue
        nets.get(n).drivers.set(t.id,t.value)
        touched.add(n); why.set(n,t)
        // 線の値が変わらなくても、駆動する端子が替われば受け側の読みは変わりうる。
        if (t.unknown) { unsure.add(n); vague.add(n) }
        for (const {device,pin} of nets.get(n).sinks) if (unread.get(device.ref+'.'+pin)?.has(t.id)) vague.add(device.ref+'.'+pin)
        if (t.hop?.source==='missing') missing.set(t.hop.ref+'.'+t.hop.from+'>'+t.hop.to,t.hop)
      }
      // どこからも駆動されない線も、プルの値で始める。
      if (!started) for (const n of Object.keys(pulls)) if (!touched.has(n)) { touched.add(n); why.set(n,{id:'pull'}) }
      for (const n of [...touched].sort()) {
        const x=nets.get(n), before=x.value
        x.value=resolve(n)
        if (why.get(n).device && x.value===1 && before!==1 && pulled.has(n) && [...x.drivers].every(([id,v])=>v!==1 || pulled.get(n).has(id))) { unsure.add(n); vague.add(n) }
        const active=[...x.drivers].filter(([,v])=>levels(v))
        const drivers=new Set(active.map(([,v])=>v)).size>1 ? active.map(([id])=>id).sort() : null
        const ongoing=conflicts.get(n)
        if (ongoing && ongoing.drivers.join()!==drivers?.join()) { ongoing.to={time,delta}; conflicts.delete(n) }
        if (drivers && !conflicts.has(n)) {
          const c={kind:'conflict',net:n,drivers,from:{time,delta},to:null}
          conflicts.set(n,c); diagnostics.push(c)
        }
        const t=why.get(n), change={time,delta,net:n,before,after:x.value,by:t.id,...unsure.has(n) ? {unknown:true} : {}}
        cause.set(change,{hop:t.hop,previous:t.previous})
        latest.set(n,change)
        if (x.value!==before) changes.push(change)
      }
      const affected=new Map()
      if (!started) { started=true; for (const d of devices.values()) affected.set(d,[...d.ins]) }
      for (const n of touched) for (const {device,pin} of nets.get(n).sinks)
        if (seen(device,pin)!==device.seen.get(pin)) {
          if (!affected.has(device)) affected.set(device,[])
          if (!affected.get(device).includes(pin)) affected.get(device).push(pin)
        }
      for (const [d,pins] of affected) for (const pin of pins) d.seen.set(pin,seen(d,pin))
      // 読みが X のまま変わらなくても、線の値が変われば、電圧を保証できない状態かどうかは変わる。
      for (const n of touched) for (const {device:d,pin} of nets.get(n).sinks) {
        const id=d.ref+'.'+pin
        if (!weak.has(id)) continue
        const value=nets.get(n).value, ongoing=misreads.get(id), now=d.seen.get(pin)==='X' && levels(value)
        if (ongoing && !(now && ongoing.value===value)) { ongoing.to={time,delta}; misreads.delete(id) }
        if (now && !misreads.has(id)) {
          const m={kind:'misread',net:n,ref:d.ref,pin,value,from:{time,delta},to:null}
          misreads.set(id,m); diagnostics.push(m)
        }
      }
      for (const [d,pins] of affected) react(d,pins,time,delta)
    }
    if (status==='settled' && agenda.some(t=>!t.dropped)) status='moving'
    if (status!=='unsettled') for (const d of devices.values()) {
      const open=[]
      for (const pin of d.ins) {
        if (d.nets[pin]===undefined) open.push(pin)
        else if (d.seen.get(pin)==='Z' && nets.get(d.nets[pin]).value==='Z')
          diagnostics.push({kind:'floating',net:d.nets[pin],ref:d.ref,pin,reads:d.float})
      }
      if (open.length) diagnostics.push({kind:'open',ref:d.ref,pins:open,reads:d.float})
    }
    now=end
    return {time:start,end,status,values:Object.fromEntries([...nets].sort().map(([n,x])=>[n,x.value])),
      changes,diagnostics,path:trace(changes.findLast(c=>cause.get(c).hop)),missing:[...missing.values()],
      unknown:changes.some(c=>c.unknown)}
  }

  // 最後の変化から原因をさかのぼる。known は経路の始点（入力の変化）から数えた、分かっている分の ns。
  // 分からない分を含む経路は、合計（ns）を出さずに null とする。
  function trace(last) {
    if (!last) return null
    const hops=[]
    let c=last, first=last
    while (c) {
      const {hop,previous}=cause.get(c)
      first=c
      if (!hop) break
      hops.unshift({...hop,net:c.net,time:c.time})
      c=previous
    }
    const from=cause.get(first).hop ? null : first.net
    const known=last.time-(from===null ? first.time-cause.get(first).hop.ns : first.time)
    return {ns:last.unknown ? null : known,known,from,to:last.net,hops}
  }

  return {advance, issues, get now(){return now}, nets:[...nets.keys()].sort(), devices:[...devices.values()]}
}

export function run(doc, library) {
  if (!Array.isArray(doc.events) || !doc.events.length) throw Error('Empty events')
  const sim=open(doc,library), frames=[]
  for (const event of doc.events) {
    frames.push(sim.advance(event))
    if (frames.at(-1).status==='unsettled') break
  }
  return {status:frames.at(-1).status,frames,devices:sim.devices,issues:sim.issues}
}
