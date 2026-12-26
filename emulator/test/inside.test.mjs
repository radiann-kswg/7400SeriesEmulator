import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'

const root=new URL('../../',import.meta.url)
const ready=['structures/js/index.mjs','structures/families/r48.json','structure4000/families/r48.json','series4000/docs/design/pinouts.json',
  'collection/seriesK1/overview','collection/seriesVariousDIP/overview'].every(p=>existsSync(new URL(p,root)))
const parts=ready ? new Map((await import('../catalog.mjs')).list().filter(p=>p.use).map(p=>[p.id,p])) : null
const {inside,watch,overlay,places}=ready ? await import('../inside.mjs') : {}
const library=ready ? await import('../catalog.mjs') : null
const icTest=(name,f)=>test(name,{skip:ready ? false : 'サブモジュールが未取得'},f)

const open=(id,family=parts.get(id).family)=>inside(parts.get(id),family)
const only=(id,family)=>{ const all=open(id,family); assert.equal(all.length,1,id); return all[0] }
const names=g=>g.figures.map(f=>f.src.replace(/^.*\/(\w+)\/svg\/(\w+)\.svg$/,'$1/$2'))

icTest('a part opens into the gate rows of its equivalent model, named by its pins',()=>{
  const g=only('74x00','HC')
  assert.deepEqual([g.op,g.inputs,g.gates.length],['NAND',2,4])
  assert.deepEqual([g.gates[0].outs,g.gates[0].ins],[['1Y'],['1A','1B']])
  // 4000 系は、使っていない入力とゲートを出さない。
  const nor=only('4002')
  assert.deepEqual([nor.op,nor.inputs,nor.gates.length],['NOR',4,2])
  assert.deepEqual([nor.gates[1].outs,nor.gates[1].ins],[['K'],['E','F','G','H']])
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

// 1 個の IC の端子にスイッチと同じ名前の線をつなぎ、op のゲートのうち out を出すものの値を求める。
function look(id,pins,events,op,out,{family=parts.get(id).family,moment=Infinity,delay='typ',at=events.length-1}={}) {
  const doc={inputs:[...new Set(events.flatMap(Object.keys))],delay,parts:[{ref:'U1',ic:id,family,pins}],events}
  const groups=inside(parts.get(id),family), group=groups.find(g=>g.op===op && g.gates.some(x=>x.outs[0]===out)), gate=group.gates.find(x=>x.outs[0]===out)
  const log=watch(doc,library,'U1',groups,at,moment)
  return {shown:overlay(group,gate,log),out:log.at(-1)[gate.nets.outs[0]],group}
}

icTest('a gate figure carries the values of the chosen gate',()=>{
  const pins={1:'A',2:'B',3:'Y'}
  assert.deepEqual(look('74x00',pins,[{A:1,B:0}],'NAND','1Y',{family:'LS'}).shown,{marks:{A:1,B:0,Y:1},parts:[]})
  assert.deepEqual(look('74x00',pins,[{A:1,B:1}],'NAND','1Y',{family:'LS'}).shown.marks,{A:1,B:1,Y:0})
  assert.deepEqual(look('74x00',pins,[{A:1,B:'X'}],'NAND','1Y',{family:'LS'}).shown.marks,{A:1,B:'X',Y:'X'})
  // 未接続の入力は、部品が読んでいる値（TTL は H）になる。
  assert.deepEqual(look('74x00',pins,[{A:1,B:1}],'NAND','2Y',{family:'LS'}).shown.marks,{A:1,B:1,Y:0})
})

icTest('AND, OR and XOR show the values between their teaching gates',()=>{
  const pins={1:'A',2:'B',3:'Y'}
  assert.deepEqual(look('74x86',pins,[{A:1,B:1}],'XOR','1Y',{family:'LS'}).shown,{marks:{A:1,B:1,Y:0,G1:0,G2:1,G3:1},parts:[
    {ref:'G1',op:'NAND',marks:{A:1,B:1,Y:0}},{ref:'G2',op:'NAND',marks:{A:1,B:0,Y:1}},
    {ref:'G3',op:'NAND',marks:{A:0,B:1,Y:1}},{ref:'G4',op:'NAND',marks:{A:1,B:1,Y:0}}]})
  assert.deepEqual(look('74x08',pins,[{A:1,B:1}],'AND','1Y').shown.marks,{A:1,B:1,Y:1,G1:0})
  assert.deepEqual(look('74x32',pins,[{A:0,B:1}],'OR','1Y').shown.marks,{A:0,B:1,Y:1,U1:1,U2:0})
})

icTest('a latch keeps its history, and is left blank when the teaching figure does not settle',()=>{
  const pins={2:'D',13:'EN',16:'Q'}, latch=events=>look('74x75',pins,events,'LATCH','1Q0',{family:'HC'})
  assert.deepEqual(latch([{D:1,EN:1},{EN:0},{D:0}]).shown.marks,{D:0,EN:0,Q:1,'~{Q}':0,G1:1,G2:1,U1:1})
  // structures/docs/R48.md の例。型番は 1 を保つが、教材は収束しない。
  for (const v of ['X','Z']) {
    const odd=latch([{D:1,EN:1},{D:0,EN:0},{D:1,EN:v}])
    assert.deepEqual([odd.out,odd.shown],[1,null],String(v))
  }
  // 決まった入力に戻れば、また重ねる。
  assert.equal(latch([{D:1,EN:1},{D:0,EN:0},{D:1,EN:'X'},{D:0,EN:1}]).shown.marks.Q,0)
})

icTest('figures that must not carry signals never do',()=>{
  const none=(id,op,out,events,pins,family)=>{ const {shown,group}=look(id,pins,events,op,out,{family}); assert.equal(shown,null,id); return group.level }
  assert.equal(none('74x74','RISE','1Q',[{D:1,CK:0},{CK:1}],{2:'D',3:'CK'},'LS'),'binary')
  assert.equal(none('74x10','NAND','1Y',[{A:1}],{1:'A'},'TTL'),'two')
  assert.equal(none('74x11','AND','1Y',[{A:1}],{1:'A'},'LS'),'two')
  assert.equal(none('74x03','OC','1Y',[{A:1}],{1:'A'},'HC'),'stage')
  assert.equal(none('74x00','NAND','1Y',[{A:1}],{1:'A'},'HCT'),'none')
})

icTest('values follow the moment on screen',()=>{
  // 74LS04 を 2 段。初めの変化の時点では、2 段目はまだ元の値を読んでいる。
  const pins={1:'A',2:'M',3:'M',4:'Y'}, events=[{A:0},{A:1}]
  const second=(at,moment)=>look('74x04',pins,events,'NOT','2Y',{family:'LS',at,moment}).shown.marks
  assert.deepEqual(second(0,Infinity),{A:1,Y:0})
  assert.deepEqual(second(1,0),{A:1,Y:0})
  assert.deepEqual(second(1,Infinity),{A:0,Y:1})
  // 1 段目は、端子の M がまだ変わらないうちに新しい出力を求め終えている（遅延を除いた値）。
  assert.deepEqual(look('74x04',pins,events,'NOT','1Y',{family:'LS',at:1,moment:0}).shown.marks,{A:1,Y:0})
})

icTest('every value has a place in its figure, and teaching gates carry the numbers drawn there',()=>{
  const files=new Map(), text=src=>files.get(src) ?? files.set(src,readFileSync(new URL('.'+src,root),'utf8')).get(src)
  const done=new Set()
  let seen=0
  for (const p of parts.values()) for (const f of p.families) for (const g of inside(p,f)) {
    const key=g.op+g.figures.map(f=>f.src)
    if (g.level!=='element' && !g.pattern || done.has(key)) continue
    const zero=Object.fromEntries([...g.gates[0].nets.ins,...g.gates[0].nets.outs].map(n=>[n,0]))
    // 出力はどちらかで必ず合う。
    const shown=[0,1].map(v=>overlay(g,g.gates[0],[{...zero,[g.gates[0].nets.outs[0]]:v}])).find(Boolean)
    if (!shown) { assert.equal(g.op,'LATCH'); continue }   // 初めから閉じたラッチは X
    done.add(key)
    for (const fig of g.figures) {
      const names=new Set(places(text(fig.src)).map(m=>m.name))
      const marks=fig.op ? shown.parts.find(q=>q.op===fig.op).marks : shown.marks
      for (const n of Object.keys(marks)) { seen++; assert.ok(names.has(n),fig.src+' '+n) }
    }
    if (g.pattern) {
      const sheet=text(g.figures[0].src.replace(/svg\/(\w+)\.svg$/,'$1.kicad_sch'))
      const drawn=[...sheet.matchAll(/\(lib_id "structures:(NAND|NOT)2?"\)[\s\S]*?\(property "Reference" "(\w+)"/g)].map(m=>m[2]+' '+m[1]).sort()
      assert.deepEqual(shown.parts.map(q=>q.ref+' '+q.op).sort(),drawn)
    }
  }
  assert.ok(seen>60,String(seen))
})

icTest('every net in the gate rows can be read from the running part',()=>{
  for (const p of parts.values()) {
    const device=library.open({ic:p.id},{supply:5,delay:'typ'})
    for (const g of inside(p,p.family)) for (const {nets} of g.gates) for (const n of [...nets.outs,...nets.ins]) assert.doesNotThrow(()=>device.read(n),p.id+' '+n)
  }
})
