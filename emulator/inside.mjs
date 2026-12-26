// 型番の中。IC を組み立てている等価モデルのゲート列と、各ゲートに合う図を、両 Structure の索引から引く。
// 模擬には使わない（表示だけ）。図の選び方の決まりは structures/docs/R48.md の「表示の決まり」。
import {models} from '../structures/js/index.mjs'
import {definitions} from '../structures/js/catalog.generated.mjs'
import index74 from '../structures/families/r48.json' with {type:'json'}
import index4000 from '../structure4000/families/r48.json' with {type:'json'}

// 族と索引の見出し。ここにない族（AS・F・ACT・ABT・К155 など）と、一致する図のない演算子は「図なし」になる。
const FAMILY={TTL:'ttl_std',H:'ttl_h',S:'ttl_s',LS:'ttl_ls',ALS:'ttl_als',HC:'cmos_hc',HCU:'cmos_hcu',HCT:'cmos_hct','4000B':'cmos_4000b','4000UB':'cmos_4000ub'}
const SCHMITT=['74x14','74x132']   // 演算子名からはシュミット入力かどうかが分からない
const LOGIC=['AND','NAND','OR','NOR','XOR']
const ports=new Map(models.map(m=>[m.id,m.ports])), rows=new Map(definitions.map(d=>[d[0],d[3]]))

// 仮想 IC の結線を 1 つのゲート列にまとめ、外に出ている出力から届くゲートだけを残す。
function flatten({system,use}) {
  const label=new Map(), list=[], starts=[]   // label: 線 → 画面に出す名前
  let count=0
  use.forEach((text,i)=>{
    const [id,...links]=text.split(' '), key=new Map()
    for (const link of links) {
      const [from,to]=link.split('='), port=ports.get(id).find(p=>p.name===from) ?? ports.get(id).find(p=>p.pin===from)
      if (to==='-') continue
      key.set(port.pin,to)
      label.set(to,system==='74' ? port.name : {0:'L',1:'H'}[to] ?? to.replace(/^_/,''))
      if (port.direction!=='input') starts.push(to)
    }
    const net=n=>{
      if (key.has(n)) return key.get(n)
      const own=/^#/.test(n) ? n : i+'/'+n
      if (!label.has(own)) label.set(own,{'#0':'L','#1':'H','#X':'X','#Z':'Z'}[n] ?? 'n'+(++count))
      return own
    }
    for (const row of rows.get(id)) {
      const [op,outs,ins]=row.split('|').map((t,j)=>j ? t.split(' ').map(net) : t)
      list.push({op,outs,ins:LOGIC.includes(op) ? ins.filter(n=>!/^[01]$/.test(n)) : ins,schmitt:SCHMITT.includes(id)})
    }
  })
  const from=n=>list.filter(g=>g.outs.includes(n)), kept=new Set(starts.flatMap(from))
  for (const g of kept) for (const n of g.ins) for (const next of from(n)) kept.add(next)
  return {list:list.filter(g=>kept.has(g)),from,label}
}

// 返す level:
//   element 素子の図がある　elements 教材のゲートに分け、そのすべてに素子の図がある　gates 分けた先に図のない素子がある（missing）
//   two 3 入力以上なので 2 入力の図を例に出す　binary 2 値の説明例　stage 出力段だけの例　none 図なし
export function inside(part,family) {
  const [index,root]=part.system==='4000' ? [index4000,'/structure4000/'] : [index74,'/structures/']
  // CD4049UB・CD4069UB は 1 段の反転。4000B の図とは分ける。
  const set=index.families[FAMILY[part.system==='4000' && /cd\d+ub/.test(part.reference) ? '4000UB' : family]] ?? {}
  const {list,from,label}=flatten(part)
  const figure=(path,note)=>({src:root+path.replace(/(\w+)\.kicad_sch$/,'svg/$1.svg'),note})
  const element=(op,n,table=set.gates)=>{
    const g=table?.[op]
    return g?.inputs===n ? [figure(g.figure,g.example+' の例'),...g.general ? [figure(g.general,'一般形')] : []] : []
  }
  function stage(g) {
    const out=set.outputs?.[g.op]
    if (!out) return []
    const [data,enable]=g.ins.map(n=>from(n)[0])
    const fits=g.op==='OC' ? !out.logic || data?.op===out.logic && data.ins.length===2 :
      out.logic===(data?.op ?? 'BUF') && out.enable===(enable ? enable.op==='NOT' && 'L' : 'H')
    return fits ? [figure(out.figure,out.example ? out.example+' の例' : '出力段だけの図')] : []
  }
  function judge(g) {
    const n=g.ins.length, many=LOGIC.includes(g.op) && n>2
    if (['OC','TRI'].includes(g.op)) { const figures=stage(g); return {level:figures.length ? 'stage' : 'none',figures} }
    // PRE・CLR を H に固定した記憶は、その端子のない教材に合わせる。
    const inputs=many ? 2 : g.op==='RISE' && g.ins.slice(2).every(m=>m==='#1') ? 2 : n
    const pattern=Object.values(index.patterns).find(p=>p.operator===g.op && p.inputs===inputs)
    if (!pattern) {
      const figures=element(g.op,inputs,g.schmitt ? set.schmitt ?? {} : set.gates)
      return {level:!figures.length ? 'none' : many ? 'two' : 'element',figures}
    }
    const lower=Object.entries(pattern.components), top=figure(pattern.figure,lower.map(([op,k])=>op+' '+k+' 個').join(' と ')+'に分けた教材')
    if (!pattern.fourState) return {level:'binary',figures:[top]}
    const found=lower.map(([op])=>[op,element(op,op==='NOT' ? 1 : 2)]), missing=found.filter(([,f])=>!f.length).map(([op])=>op)
    return {level:many ? 'two' : missing.length ? 'gates' : 'elements',figures:[top,...found.flatMap(([op,f])=>f.map(x=>({...x,op})))],...missing.length ? {missing} : {}}
  }
  const groups=new Map()
  for (const g of list) {
    const found=judge(g), key=[g.op,g.ins.length,found.level,...found.figures.map(f=>f.src)].join()
    if (!groups.has(key)) groups.set(key,{op:g.op,inputs:g.ins.length,...found,gates:[]})
    groups.get(key).gates.push({outs:g.outs.map(n=>label.get(n)),ins:g.ins.map(n=>label.get(n))})
  }
  return [...groups.values()]
}
