// 部品の一覧と IC の中身。論理は 7400SeriesStructures の仮想 IC をそのまま動かし、ここには写しを持たない。
// 4000 系・К155・汎用 DIP は、その仮想 IC を parts.json の結線で組み合わせて表す。
import {models,Circuit} from '../structures/js/index.mjs'
import table from './parts.json' with {type:'json'}
import timing from './timing.json' with {type:'json'}
import pins4000 from '../series4000/docs/design/pinouts.json' with {type:'json'}
import names74 from '../collection/overview/7400_series_ic_overview.json' with {type:'json'}
import names4000 from '../series4000/overview/4000_series_ic_overview.json' with {type:'json'}
import namesK155 from '../collection/seriesK1/overview/categories/_unverified.json' with {type:'json'}
import namesDIP from '../collection/seriesVariousDIP/overview/various_dip_series_ic_overview.json' with {type:'json'}

export const families=table.families
export {timing}
const virtual=new Map(models.map(m=>[m.id,m]))
const LEVEL=[0,1,'X','Z'], code=v=>LEVEL.indexOf(v)
// 単安定・発振は外付け部品で時間が決まるので扱わない。
const ANALOG=['74x123','74x124','74x221','74x423']
const wirable=d=>!['power','ground','nc','analog','expander'].includes(d)
const plain=name=>name.replace(/~\{(.*?)\}/g,'$1')
const parsePins=text=>text.split(' ').map(s=>{ const [pin,name,direction]=s.split(':'); return {pin,name,direction} })

function describe(id) {
  const extra=table.parts[id], model=virtual.get(id)
  if (model && !id.startsWith('pattern/') && !ANALOG.includes(id)) {
    const variant=model.reference.match(/\b\w*74(HCT|HC|ALS|AS|LS|S|F)?\d/)
    return {id,system:'74',family:variant?.[1] ?? 'TTL',pins:model.ports,reference:model.reference,
      use:[id+' '+model.ports.filter(p=>wirable(p.direction)).map(p=>p.pin+'='+p.pin).join(' ')]}
  }
  if (!extra) return null
  const sheet=pins4000.find(p=>p.part===id)
  if (!extra.pins && !sheet) throw Error('端子表がありません: '+id)
  return {id,system:sheet ? '4000' : id.startsWith('К') ? 'К155' : 'DIP',family:extra.family ?? '4000B',pins:parsePins(extra.pins ?? sheet.pins),
    reference:extra.url ?? 'https://www.ti.com/lit/gpn/cd'+id+(['4049','4069'].includes(id) ? 'ub' : 'b')+'#page='+sheet.page,
    title:extra.title,note:extra.note,use:extra.use}
}

const described=new Map([...virtual.keys(),...Object.keys(table.parts)].map(id=>[id,describe(id)]).filter(([,d])=>d))

// 一覧。模擬できない型番も、理由をつけて返す。
export function list() {
  const title=new Map([...names74,...names4000].map(x=>[x.PartNumber,x.Description_JP || x.Description]))
  const known=[...described.values()].map(d=>({...d,title:d.title ?? title.get(d.id) ?? '',
    families:Object.keys(families).filter(f=>d.system==='74' ? !['4000B','DARL'].includes(f) : f===d.family),
    timing:timing[d.id] ?? {}}))
  const aliases=new Set(namesK155.filter(x=>[x.PartNumber,...x.Aliases ?? []].some(n=>described.has(n))).map(x=>x.PartNumber))
  const rest=(rows,system,reason)=>rows.filter(x=>!described.has(x.PartNumber) && !aliases.has(x.PartNumber))
    .map(x=>({id:x.PartNumber,system,title:x.Description_JP || x.ReferenceFunction || x.Description || '',excluded:reason(x)}))
  return [...known,
    ...rest(names74,'74',x=>ANALOG.includes(x.PartNumber) ? '外付け部品で時間が決まるため対象外です。' : '7400SeriesStructures に仮想 IC がありません。'),
    ...rest(names4000,'4000',()=>'論理の組み立てをまだ用意していません。'),
    ...rest(namesK155,'К155',()=>'端子と論理の一次資料を目視で照合できていません。'),
    ...rest(namesDIP,'DIP',()=>'アナログ・メモリ・通信などの機能は対象外です。')]
}

// 電源電圧以下でいちばん近い条件の値を使う。補間はしない。
const atSupply=(row,supply)=>{
  const key=Object.keys(row).map(Number).filter(v=>v<=supply).sort((a,b)=>b-a)[0]
  return key===undefined ? undefined : row[key]
}

function build(use) {
  const circuit=new Circuit()
  const constants=new Set()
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
  })
  return {circuit,constants}
}

export function open(part,{supply,delay}) {
  const d=described.get(part.ic)
  if (!d) throw Error('模擬できない型番です: '+part.ic)
  const family=part.family ?? d.family, rule=families[family]
  if (!rule || (d.system==='74' ? ['4000B','DARL'].includes(family) : family!==d.family)) throw Error('族が合いません: '+part.ic+' '+family)
  const {circuit,constants}=build(d.use)
  // 74 系は端子番号、合成した部品は端子名でネットを引く。
  const net=new Map(d.pins.map(p=>[p.pin,'n'+(d.system==='74' ? p.pin : p.name)]))
  for (const c of constants) circuit.drive('n'+c,Number(c))
  const name=new Map(d.pins.map(p=>[p.pin,plain(p.name)]))
  const ins=d.pins.filter(p=>['input','inout'].includes(p.direction))
  const outs=d.pins.filter(p=>wirable(p.direction) && p.direction!=='input')
  const rows=(timing[d.id]?.[family]?.rows ?? []).map(r=>({...r,test:RegExp('^(?:'+r.path+')$')}))
  const drive=(pin,v,direction)=>circuit.drive(net.get(pin),code(v==='Z' && rule.float===1 && direction==='input' ? 1 : v))

  function evaluate(seen) {
    for (const {pin,direction} of ins) drive(pin,seen.get(pin),direction)
    circuit.step()
    const result=new Map()
    // 外から駆動された入出力端子は、その端子だけを離して自分の駆動を読む。
    for (const {pin,direction} of outs) {
      const held=direction==='inout' && seen.get(pin)!=='Z'
      if (held) { circuit.drive(net.get(pin),3); circuit.step() }
      result.set(pin,LEVEL[circuit.read(net.get(pin))])
      if (held) { drive(pin,seen.get(pin)); circuit.step() }
    }
    return result
  }

  function delayOf(changed,pin,before,after) {
    const kinds=[...after==='Z' ? ['dis','lh'] : after===1 ? ['lh'] : after===0 ? ['hl'] : ['lh','hl','en','dis'],
      ...before==='Z' ? ['en'] : []]
    const hits=changed.flatMap(from=>rows.filter(r=>r.test.test(name.get(from)+'>'+name.get(pin))).map(r=>({from,when:r.when,ns:atSupply(r.ns,supply)})))
      .filter(h=>h.ns)
    const fit=hits.filter(h=>!h.when || kinds.includes(h.when))
    // 同時に変わった入力が複数あれば、いちばん遅い行を採る。
    const best=(fit.length ? fit : hits).map(h=>({...h,ns:h.ns[delay==='max' ? 1 : 0] ?? h.ns[1]})).sort((a,b)=>b.ns-a.ns)[0]
    return best ? {ns:best.ns,from:best.from,source:'sheet'} : {ns:0,from:changed[0],source:'missing'}
  }

  return {title:d.id,family,float:rule.float,pins:d.pins,evaluate,delay:delayOf}
}

// 族どうしの電圧の突き合わせ。論理の結果は変えず、注意だけを返す。
export function check(sim,{supply,pulls={}}) {
  const found=[], ics=sim.devices.filter(d=>d.family)
  for (const d of ics) {
    const range=families[d.family].supply
    if (range && (supply<range[0] || supply>range[1])) found.push({kind:'supply',ref:d.ref,family:d.family,supply,range})
  }
  const level=d=>families[d.family].levels && atSupply(families[d.family].levels,supply)
  for (const a of ics) for (const b of ics) if (a.family!==b.family) {
    const low=level(a), high=level(b)
    for (const out of a.outs) for (const pin of b.ins) {
      const net=a.nets[out]
      if (!net || net!==b.nets[pin]) continue
      if (!low || !high) found.push({kind:'unknown-level',net,from:a.ref+'.'+out,to:b.ref+'.'+pin})
      else {
        if (low[2]<high[0] && pulls[net]!==1) found.push({kind:'level',net,from:a.ref+'.'+out,to:b.ref+'.'+pin,level:'H',out:low[2],need:high[0]})
        if (low[3]>high[1]) found.push({kind:'level',net,from:a.ref+'.'+out,to:b.ref+'.'+pin,level:'L',out:low[3],need:high[1]})
      }
    }
  }
  return found
}
