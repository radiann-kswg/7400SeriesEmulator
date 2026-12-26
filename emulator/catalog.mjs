// 部品の一覧と IC の中身。論理は 7400SeriesStructures の仮想 IC をそのまま動かし、ここには写しを持たない。
// 4000 系・К155・汎用 DIP は、その仮想 IC を parts.json の結線で組み合わせて表す。
import {models,Circuit} from '../structures/js/index.mjs'
import {definitions} from '../structures/js/catalog.generated.mjs'
import {plain,wirable} from './timed.mjs'
import table from './parts.json' with {type:'json'}
import timing from './timing.json' with {type:'json'}
import palette from './palette.json' with {type:'json'}
import pins4000 from '../series4000/docs/design/pinouts.json' with {type:'json'}
import names74 from '../collection/overview/7400_series_ic_overview.json' with {type:'json'}
import names4000 from '../series4000/overview/4000_series_ic_overview.json' with {type:'json'}
import namesK155 from '../collection/seriesK1/overview/categories/_unverified.json' with {type:'json'}
import namesDIP from '../collection/seriesVariousDIP/overview/various_dip_series_ic_overview.json' with {type:'json'}

export const families=table.families
export {timing}
export const {categories,tags}=palette   // 一覧の分類の見出しと、CPU の構成要素
const virtual=new Map(models.map(m=>[m.id,m]))
const LEVEL=[0,1,'X','Z'], code=v=>LEVEL.indexOf(v)
// 単安定・発振は外付け部品で時間が決まるので扱わない。
const ANALOG=['74x123','74x124','74x221','74x423']
const parsePins=text=>text.split(' ').map(s=>{ const [pin,name,direction]=s.split(':'); return {pin,name,direction} })

function describe(id) {
  const extra=table.parts[id], model=virtual.get(id)
  if (model && !id.startsWith('pattern/') && !ANALOG.includes(id)) {
    const variant=model.reference.match(/\b\w*74(HCU|HCT|HC|ALS|AS|LS|S|F|H)?\d/)
    if (!variant) return null   // 族を読み取れない品は、標準 TTL とみなさずに止める
    return {id,system:'74',family:variant[1] ?? 'TTL',pins:model.ports,reference:model.reference,
      use:[id+' '+model.ports.filter(p=>wirable(p.direction)).map(p=>p.pin+'=p'+p.pin).join(' ')]}
  }
  if (!extra) return null
  const sheet=pins4000.find(p=>p.part===id)
  if (!extra.pins && !sheet) throw Error('端子表がありません: '+id)
  return {id,system:sheet ? '4000' : id.startsWith('К') ? 'К155' : 'DIP',family:extra.family ?? '4000B',pins:parsePins(extra.pins ?? sheet.pins),
    reference:extra.url ?? 'https://www.ti.com/lit/gpn/cd'+id+(['4049','4069'].includes(id) ? 'ub' : 'b')+'#page='+sheet.page,
    title:extra.title,note:extra.note,use:extra.use}
}

const described=new Map([...virtual.keys(),...Object.keys(table.parts)].map(id=>[id,describe(id)]).filter(([,d])=>d))

// 74 系は族を選べる。ほかの系統は、その型番の族だけ。
const fits=(d,f)=>Object.hasOwn(families,f) && (d.system==='74' ? families[f].system==='74' && (families[f].only ?? d.id)===d.id : f===d.family)

// 一覧。模擬できない型番も、理由をつけて返す。
export function list() {
  const names=new Map([...names74,...names4000,...namesDIP].map(x=>[x.PartNumber,x]))
  const title=id=>names.get(id)?.Description_JP || names.get(id)?.Description
  // 汎用の分類は図鑑のもの。К155 には分類の欄がないので、対応する 74 系の分類を使う。
  const category=(id,equivalent=[])=>[id,...equivalent].map(n=>names.get(n)?.Category).find(Boolean) ?? '99_other'
  const known=[...described.values()].map(d=>{
    const equivalent=namesK155.find(x=>[x.PartNumber,...x.Aliases ?? []].includes(d.id))?.CompatiblePartNumbers ?? []
    return {...d,title:d.title ?? title(d.id) ?? '',families:Object.keys(families).filter(f=>fits(d,f)),timing:timing[d.id] ?? {},equivalent,
      category:category(d.id,equivalent),
      roles:Object.values(palette.cards).filter(c=>c.parts[d.id]).map(c=>({card:c.name,tags:c.parts[d.id]}))}
  })
  const aliases=new Set(namesK155.filter(x=>[x.PartNumber,...x.Aliases ?? []].some(n=>described.has(n))).map(x=>x.PartNumber))
  const rest=(rows,system,reason)=>rows.filter(x=>!described.has(x.PartNumber) && !aliases.has(x.PartNumber))
    .map(x=>({id:x.PartNumber,system,title:x.Description_JP || x.ReferenceFunction || x.Description || '',category:category(x.PartNumber,x.CompatiblePartNumbers),excluded:reason(x)}))
  return [...known,
    ...rest(names74,'74',x=>ANALOG.includes(x.PartNumber) ? '外付け部品で時間が決まるため対象外です。' : virtual.has(x.PartNumber) ? '出典から族を読み取れません。' : '7400SeriesStructures に仮想 IC がありません。'),
    ...rest(names4000,'4000',()=>'論理の組み立てをまだ用意していません。'),
    ...rest(namesK155,'К155',()=>'端子と論理の一次資料を目視で照合できていません。'),
    ...rest(namesDIP,'DIP',()=>'アナログ・メモリ・通信などの機能は対象外です。')]
}

// 表のどの電圧の列を使うか。動作範囲の中で、電源電圧以下のいちばん近い列にする。補間はしない。
// 範囲の外は値なし。範囲を照合していない族は、資料と同じ電圧のときだけ使う。0 は電圧の条件がない表。
function column(row,family,supply) {
  const keys=Object.keys(row).map(Number), range=families[family].supply
  if (!range) return keys.find(v=>v===supply || v===0)
  return supply<range[0] || supply>range[1] ? undefined : keys.filter(v=>v<=supply).sort((a,b)=>b-a)[0]
}

// 資料の 1 つの列を、その値のまま使ってよい電源電圧の範囲。74HC の 4.5 V の条件は、5 V±10 % で使うときの下限の値として読む。
// この表を空にすると、5 V の 74HC も「低い側の列での代用」とみなし、未照合として扱う。
const COVER={HC:[4.5,5.5],HCU:[4.5,5.5]}
// その列の値を、電源電圧での保証値とみなせるか。みなせない列は代用で、値は使うが未照合として扱う。
// 条件の列が 1 つだけの族（TTL 系・HCT・ACT）は、その 1 つが動作範囲の下限での保証なので、範囲の中ならどこでも使える。
function covers(v,family,supply) {
  const {levels}=families[family], [low,high]=COVER[family] ?? []
  return v===supply || v===0 || Boolean(levels) && Object.keys(levels).length===1 || v>=low && supply<=high
}

// 画面で値の出どころを示すための条件。列がなければ undefined。borrowed は、遅延に別の電圧の列を代用していること。
export function conditions(id,family,supply) {
  const rows=timing[id]?.[family]?.rows ?? [], rule=families[family]
  const used=rows.map(r=>column(r.ns,family,supply))
  const delay=used.find(v=>v!==undefined), levels=rule.levels && column(rule.levels,family,supply)
  return {delay,borrowed:delay!==undefined && !covers(delay,family,supply),levels:levels!==undefined && covers(levels,family,supply) ? levels : undefined,
    maxOnly:rows.some((r,i)=>used[i]!==undefined && r.ns[used[i]][0]===null)}
}

const gates=new Map(definitions.map(([id,,,rows])=>[id,rows.map(row=>row.split('|').map((t,i)=>i ? t.split(' ') : t))]))   // [素子, 出力, 入力]
function build(use) {
  const circuit=new Circuit()
  const constants=new Set(), feeds=new Map()   // feeds: ネット → それを直接決める素子 [{op, ins}]
  use.forEach((text,i)=>{
    const [id,...links]=text.split(' '), ports=virtual.get(id).ports, nets={}, open=new Set()
    for (const link of links) {
      const [from,to]=link.split('=')
      const port=ports.find(p=>p.name===from) ?? ports.find(p=>p.pin===from)
      if (!port) throw Error('端子がありません: '+id+' '+from)
      if (to==='-') open.add(port.pin)
      else { nets[port.pin]='n'+to; if (/^[01]$/.test(to)) constants.add(to) }
    }
    const left=ports.filter(p=>p.direction==='input' && !(p.pin in nets) && !open.has(p.pin))
    if (left.length) throw Error('結線していない入力: '+id+' '+left.map(p=>p.name))
    circuit.add('U'+i,id,nets)
    const net=k=>nets[k] ?? 'U'+i+'/'+k
    for (const [op,outs,sources] of gates.get(id)) for (const o of outs) feeds.set(net(o),[...feeds.get(net(o)) ?? [],{op,ins:sources.map(net)}])
  })
  return {circuit,constants,feeds}
}

// 出力のネットから結線だけをさかのぼり、届く入力端子を集める。同じ IC の中の別の回路を分けるために使う。
function cone(feeds,output,inputs) {
  const seen=new Set([output]), hits=new Set()
  for (const n of seen) { if (inputs.has(n)) hits.add(inputs.get(n)); for (const g of feeds.get(n) ?? []) g.ins.forEach(m=>seen.add(m)) }
  return hits
}

const netsOf=d=>new Map(d.pins.map(p=>[p.pin,'n'+(d.system==='74' ? 'p'+p.pin : p.name)]))   // 74 系は p と端子番号（定数の 0・1 と分ける）、合成した部品は端子名

// 論理シンボルの元になる区分け。入力を共有しない回路どうしを別の枠に分ける。
// 1 段の門だけは shape（BUF・AND・OR・XOR）と反転・開放形を返し、ほかは枠（shape: null）で表す。
const PRIME={BUF:['BUF'],NOT:['BUF',1],AND:['AND'],NAND:['AND',1],OR:['OR'],NOR:['OR',1],XOR:['XOR']}
export function symbol(id) {
  const d=described.get(id), {feeds}=build(d.use), net=netsOf(d), usable=d.pins.filter(p=>wirable(p.direction))
  const ins=new Map(usable.filter(p=>p.direction!=='output').map(p=>[net.get(p.pin),p.pin]))
  let units=usable.filter(p=>p.direction!=='input').map(p=>new Set([p.pin,...cone(feeds,net.get(p.pin),ins)]))
  for (const p of usable) if (!units.some(u=>u.has(p.pin))) units.push(new Set([p.pin]))
  for (let i=0;i<units.length;i++) for (let j=i+1;j<units.length;j++)
    if (!units[i].isDisjointFrom(units[j])) { units[i]=units[i].union(units[j]); units.splice(j,1); j=i }
  const clocks=new Set([...feeds.values()].flat().filter(g=>['RISE','FALL'].includes(g.op)).map(g=>ins.get(g.ins[1])).filter(Boolean))
  return units.map(u=>{
    const pins=usable.filter(p=>u.has(p.pin)), outs=pins.filter(p=>p.direction!=='input')
    let n=net.get(outs[0]?.pin), shape=null, invert=false, open=false
    if (outs.length===1 && outs[0].direction!=='inout') for (;;) {
      const [g,...more]=feeds.get(n) ?? []
      if (!g || more.length) break
      const used=[...new Set(g.ins.filter(m=>!/^n[01]$/.test(m) && !m.includes('#')))]   // 定数につないだ余りの入力は除く
      if (g.op==='OC') open=true
      else if (PRIME[g.op] && used.every(m=>ins.has(m)) && used.length===pins.length-1) { shape=PRIME[g.op][0]; invert=invert!==Boolean(PRIME[g.op][1]); break }
      else if (['NOT','BUF'].includes(g.op)) invert=invert!==(g.op==='NOT')
      else break
      n=g.ins[0]
    }
    const listed=pins.map(p=>({pin:p.pin,name:p.name,side:p.direction==='input' || p.direction==='inout' && Number(p.pin)<=d.pins.length/2 ? -1 : 1,clock:clocks.has(p.pin)}))
    return {shape,invert:shape!==null && invert,open:shape!==null && open,pins:listed}
  }).sort((a,b)=>Math.min(...a.pins.map(p=>+p.pin))-Math.min(...b.pins.map(p=>+p.pin)))
}

export function open(part,{supply,delay}) {
  const d=described.get(part.ic)
  if (!d) throw Error('模擬できない型番です: '+part.ic)
  const family=part.family ?? d.family, rule=families[family]
  if (!fits(d,family)) throw Error('族が合いません: '+part.ic+' '+family)
  const {circuit,constants,feeds}=build(d.use)
  const net=netsOf(d)
  for (const c of constants) circuit.drive('n'+c,Number(c))
  const name=new Map(d.pins.map(p=>[p.pin,plain(p.name)]))
  const ins=d.pins.filter(p=>['input','inout'].includes(p.direction))
  const outs=d.pins.filter(p=>wirable(p.direction) && p.direction!=='input')
  const rows=(timing[d.id]?.[family]?.rows ?? []).map(r=>({...r,test:RegExp('^(?:'+r.path+')$')}))
  const idle=new Set()   // 自分では駆動していない入出力端子
  function evaluate(seen) {
    // 浮いた端子は族の読み方に直す。入出力端子は、自分が離している間だけ浮いた入力になる。
    const outside=({pin,direction})=>{
      const v=seen.get(pin)
      return v==='Z' && rule.float!=='X' && (direction==='input' || idle.has(pin)) ? rule.float : v
    }
    const drive=p=>circuit.drive(net.get(p.pin),code(outside(p)))
    ins.forEach(drive)
    circuit.step()
    const result=new Map()
    // 向きが変わった端子があれば、読み方を直してもう一度だけ読む。
    for (let pass=0, turned=true; turned && pass<2; pass++) {
      turned=false
      for (const p of outs) {
        // 外から駆動された入出力端子は、その端子だけを離して自分の駆動を読む。
        const both=p.direction==='inout'
        if (both && outside(p)!=='Z') { circuit.drive(net.get(p.pin),3); circuit.step() }
        const own=LEVEL[circuit.read(net.get(p.pin))]
        result.set(p.pin,own)
        if (!both) continue
        if (idle.has(p.pin)!==(own==='Z')) { turned=true; own==='Z' ? idle.add(p.pin) : idle.delete(p.pin) }
        if (outside(p)!=='Z') { drive(p); circuit.step() }
      }
    }
    return result
  }

  function delayOf(changed,pin,before,after) {
    const kinds=[...after==='Z' ? ['dis','lh'] : after===1 ? ['lh'] : after===0 ? ['hl'] : ['lh','hl','en','dis'],
      ...before==='Z' ? ['en'] : []]
    const hits=changed.flatMap(from=>rows.filter(r=>r.test.test(name.get(from)+'>'+name.get(pin))).map(r=>{ const v=column(r.ns,family,supply); return {from,when:r.when,ns:r.ns[v],borrowed:v!==undefined && !covers(v,family,supply)} }))
      .filter(h=>h.ns)
    const fit=hits.filter(h=>!h.when || kinds.includes(h.when))
    // 同時に変わった入力が複数あれば、いちばん遅い行を採る。
    const best=(fit.length ? fit : hits).map(h=>({from:h.from,borrowed:h.borrowed,ns:h.ns[delay==='max' ? 1 : 0] ?? h.ns[1],
      source:delay==='typ' && h.ns[0]===null ? 'maxOnly' : 'sheet'})).sort((a,b)=>b.ns-a.ns)[0]
    return best ?? {ns:null,from:changed[0],source:'missing'}
  }

  const cones=new Map()
  const reach=pin=>cones.get(pin) ?? cones.set(pin,cone(feeds,net.get(pin),new Map(ins.map(p=>[net.get(p.pin),p.pin])))).get(pin)

  return {title:d.id,family,float:rule.float,pins:d.pins,evaluate,reach,delay:delayOf,read:net=>LEVEL[circuit.read(net)]}
}

// 出す側の保証値（VOH 最小・VOL 最大）と受ける側の保証値（VIH 最小・VIL 最大）を比べる。
// level は保証できない組。timed.mjs は、その組だけで駆動された受け側の端子を X と読む。
// 族か、その電源電圧での値を照合していない部品が関わる組は unknown-level とし（refs はその部品）、読み方は変えない。
// 別の電圧の列での代用も、保証の判定には使わず、照合していないものとして扱う。
// pull はプルアップの付いた線。値は H で通すが、抵抗値・電流・立ち上がりの時間は確かめていない（weak は、自分では H を保証できない出力）。
export function check(sim,{supply,pulls={}}) {
  const found=[], ics=sim.devices.filter(d=>d.family)
  const outside=d=>{ const range=families[d.family].supply; return range && (supply<range[0] || supply>range[1]) }
  for (const d of ics) {
    const range=families[d.family].supply
    if (outside(d)) found.push({kind:'supply',ref:d.ref,family:d.family,supply,range})
  }
  const level=({family})=>{ const row=families[family].levels, v=row && column(row,family,supply); return v!==undefined && covers(v,family,supply) ? row[v] : undefined }
  const pulled=new Map(Object.keys(pulls).filter(n=>pulls[n]===1 && n!=='VCC' && ics.some(d=>Object.values(d.nets).includes(n))).map(n=>[n,new Set()]))   // 線 VCC は抵抗ではなく電源への直結
  for (const a of ics) for (const b of ics) {
    if (outside(a) || outside(b)) continue   // supply で知らせている
    const sender=level(a), receiver=level(b), refs=[...new Set([a,b])].filter(d=>!level(d)).map(d=>d.ref)
    for (const out of a.outs) for (const pin of b.ins) {
      const net=a.nets[out]
      if (!net || net!==b.nets[pin] || a===b && out===pin) continue
      if (refs.length) found.push({kind:'unknown-level',refs,net,from:a.ref+'.'+out,to:b.ref+'.'+pin})
      else {
        // 開放形の出力は H を出さない。
        if (sender[2]<receiver[0] && a.pins.find(p=>p.pin===out).direction!=='open_collector') {
          if (pulls[net]===1) pulled.get(net)?.add(a.ref+'.'+out)
          else found.push({kind:'level',net,from:a.ref+'.'+out,to:b.ref+'.'+pin,level:'H',out:sender[2],need:receiver[0]})
        }
        if (sender[3]>receiver[1]) found.push({kind:'level',net,from:a.ref+'.'+out,to:b.ref+'.'+pin,level:'L',out:sender[3],need:receiver[1]})
      }
    }
  }
  for (const [net,weak] of pulled) found.push({kind:'pull',net,weak:[...weak]})
  return found
}
