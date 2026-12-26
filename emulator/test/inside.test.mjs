import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'

const root=new URL('../../',import.meta.url)
const ready=['structures/js/index.mjs','structures/families/r48.json','structure4000/families/r48.json','series4000/docs/design/pinouts.json',
  'collection/seriesK1/overview','collection/seriesVariousDIP/overview'].every(p=>existsSync(new URL(p,root)))
const parts=ready ? new Map((await import('../catalog.mjs')).list().filter(p=>p.use).map(p=>[p.id,p])) : null
const {inside}=ready ? await import('../inside.mjs') : {}
const icTest=(name,f)=>test(name,{skip:ready ? false : 'サブモジュールが未取得'},f)

const open=(id,family=parts.get(id).family)=>inside(parts.get(id),family)
const only=(id,family)=>{ const all=open(id,family); assert.equal(all.length,1,id); return all[0] }
const names=g=>g.figures.map(f=>f.src.replace(/^.*\/(\w+)\/svg\/(\w+)\.svg$/,'$1/$2'))

icTest('a part opens into the gate rows of its equivalent model, named by its pins',()=>{
  const g=only('74x00','HC')
  assert.deepEqual([g.op,g.inputs,g.gates.length],['NAND',2,4])
  assert.deepEqual(g.gates[0],{outs:['1Y'],ins:['1A','1B']})
  // 4000 系は、使っていない入力とゲートを出さない。
  const nor=only('4002')
  assert.deepEqual([nor.op,nor.inputs,nor.gates.length],['NOR',4,2])
  assert.deepEqual(nor.gates[1],{outs:['K'],ins:['E','F','G','H']})
})

icTest('74HC NAND shows the three-stage product figure and keeps the general one',()=>{
  const g=only('74x00','HC')
  assert.equal(g.level,'element')
  assert.deepEqual(names(g),['cmos_hc/nand_gate_buffered','cmos_hc/nand_gate'])
})

icTest('a family without a figure is not given the figure of another family',()=>{
  for (const f of ['HCT','AS','F']) assert.deepEqual([only('74x00',f).level,names(only('74x00',f))],['none',[]],f)
  assert.equal(only('74x02','ALS').level,'none')
  assert.equal(only('74x04','HCU').level,'element')
  assert.equal(only('К155ЛА2').level,'none')
  // シュミット入力に、通常の反転の図を当てない。
  assert.deepEqual(names(only('74x14','LS')),['ttl_ls/schmitt_inverter'])
  assert.equal(only('74x14','HC').level,'none')
})

icTest('AND, OR, XOR and LATCH go down to the element layer only when every step has a figure',()=>{
  const and=only('74x08','LS')
  assert.equal(and.level,'elements')
  assert.deepEqual(names(and),['02_nand_and_gates/and_from_nand','ttl_ls/nand_gate','ttl_ls/inverter'])
  assert.equal(only('74x32','HC').level,'elements')
  assert.equal(only('74x86','S').level,'elements')
  assert.equal(open('74x373','LS').find(g=>g.op==='LATCH').level,'elements')
  const s=only('74x08','S')   // 74S には反転の図がない
  assert.deepEqual([s.level,s.missing],['gates',['NOT']])
})

icTest('MUX, RISE and FALL are two-valued examples without element figures',()=>{
  assert.deepEqual([only('74x74','HC').level,names(only('74x74','HC'))],['binary',['05_flipflops_latches/d_flipflop_preset_clear']])
  assert.deepEqual(names(open('74x374','LS').find(g=>g.op==='RISE')),['05_flipflops_latches/d_flipflop_edge'])
  assert.deepEqual(names(open('74x112','LS').find(g=>g.op==='FALL')),['05_flipflops_latches/d_flipflop_falling_edge'])
  assert.equal(open('74x157','LS').find(g=>g.op==='MUX').level,'binary')
})

icTest('gates with three or more inputs show the two-input figure as an example',()=>{
  const g=only('74x10','TTL')
  assert.deepEqual([g.inputs,g.level,names(g)],[3,'two',['ttl_std/nand_gate']])
  assert.equal(only('74x11','LS').level,'two')
  assert.equal(only('74x10','F').level,'none')
})

icTest('4000 series parts use the 4000 index only',()=>{
  assert.deepEqual(names(only('4011')),['cmos_4000b/nand_gate'])
  assert.equal(only('4002').level,'two')
  assert.deepEqual(names(only('4069')),['cmos_4000ub/inverter'])
  for (const id of ['4081','4093','40106']) assert.equal(only(id).level,'none',id)
  assert.ok(only('4011').figures[0].src.startsWith('/structure4000/'))
})

icTest('output stages are shown only where logic and enable polarity match',()=>{
  const stage=(id,f,op)=>{ const g=open(id,f).find(g=>g.op===op); return [g.level,...names(g)] }
  assert.deepEqual(stage('74x03','HC','OC'),['stage','cmos_hc/output_open_drain'])
  assert.deepEqual(stage('74x06','HC','OC'),['none'])       // この図は NAND を含む
  assert.deepEqual(stage('74x06','TTL','OC'),['stage','ttl_std/output_open_collector'])
  assert.deepEqual(stage('74x244','HC','TRI'),['stage','cmos_hc/output_three_state'])
  assert.deepEqual(stage('74x240','HC','TRI'),['none'])
  assert.deepEqual(stage('74x126','HC','TRI'),['none'])     // 許可が H で有効
  assert.deepEqual(stage('74x240','TTL','TRI'),['none'])    // 標準 TTL の図は H で許可
  // 74x620 は B 側が H で許可、A 側が L で許可。B 側の 8 出力にだけ図が当たる。
  assert.deepEqual(open('74x620','TTL').filter(g=>g.op==='TRI').map(g=>[g.gates[0].outs[0],g.gates.length,g.level]),[['A1',8,'none'],['B1',8,'stage']])
})

icTest('every part opens in every family, and every figure exists',()=>{
  let seen=0
  for (const p of parts.values()) for (const f of p.families) {
    const all=inside(p,f)
    assert.ok(all.length,p.id)
    for (const g of all) for (const {src} of g.figures) { seen++; assert.ok(existsSync(new URL('.'+src,root)),src) }
  }
  assert.ok(seen>100)
})
