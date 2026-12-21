import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {cpuRegistry,verifyCPU} from '../cpu/registry.mjs'
import {programWave} from '../ui/processor.mjs'

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'cpu-register-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return {root,write(dir,name,value) {
    const path=join(root,dir)
    mkdirSync(path,{recursive:true})
    writeFileSync(join(path,name),JSON.stringify(value))
  }}
}

test('registered CPUs have unique, versioned IDs and start with their own definitions',async t=>{
  const registry=cpuRegistry()
  const first=await registry.open('td4')
  assert.ok(registry.list.some(({id,name})=>id==='td4' && name==='TD4'))
  const {root,write}=fixture(t)
  write('td4','manifest.json',first.manifest)
  write('second','manifest.json',first.manifest)
  assert.throws(()=>cpuRegistry(root),/manifest.json.*重複.*td4/)
  write('second','manifest.json',{...first.manifest,id:'second',version:20})
  assert.throws(()=>cpuRegistry(root),/manifest.json.*version/)
  await assert.rejects(registry.open('../td4'),/未登録/)
  first.isa.instructions.length=0
  first.events[0].RST=0
  const clean=await registry.open('td4')
  assert.equal(programWave(clean).comparison.rows,32)
})

test('two CPUs with different opcode assignments switch without sharing state or expected values',async()=>{
  const registry=cpuRegistry()
  const td=await registry.open('td4')
  const edited=programWave(td,programWave(td),{index:8,patch:{IN:5}})
  assert.equal(edited.frames.at(-1).data.OUT,5)
  const mini=await registry.open('mini4')
  const demo=programWave(mini)
  assert.equal(demo.id,'mini4')
  assert.equal(demo.origin,'命令モデル')
  assert.deepEqual(demo.comparison,{rows:16,columns:17})
  assert.deepEqual(demo.frames.filter(f=>f.values.CLK).map(f=>f.data.PC),[0,1,2,3,4,5,7,7])
  assert.equal(demo.frames[6].instruction.taken,false)
  assert.equal(demo.frames[12].instruction.taken,true)
  assert.equal(demo.frames.at(-1).data.OUT,6)
  assert.equal(programWave(mini,demo,{index:8,patch:{IN:4}}).frames.at(-1).data.OUT,4)
  assert.throws(()=>programWave(mini,edited,{extend:true}),/履歴/)
  const back=programWave(await registry.open('td4'))
  assert.equal(back.frames.at(-1).data.OUT,9)
  assert.equal(back.origin,'回路')
  assert.equal(back.comparison.rows,32)
  mini.expected[5].CF0=0
  assert.throws(()=>programWave(mini),/行 6 CF0.*期待 0.*実際 1/)
})

test('registration rejects invalid observations, phases, decoding and widths without changing an open run',async t=>{
  const source=cpuRegistry()
  const active=programWave(await source.open('td4'))
  const before=structuredClone(active)
  const {root,write}=fixture(t)
  const sample=await source.open('mini4')
  function install({manifest,isa,program,tests}) {
    write('mini4','manifest.json',manifest)
    write('mini4','isa.json',isa)
    write('mini4/program','demo.json',program)
    write('mini4/tests','demo.json',tests)
  }
  for (const [change,why] of [
    [c=>c.isa.instructions.push({...c.isa.instructions[0]}),/isa.json.*重複/],
    [c=>c.isa.phases.reverse(),/isa.json.*phases/],
    [c=>c.isa.widths.PC=8,/isa.json.*信号幅/],
    [c=>c.isa.widths.EXTRA=1,/isa.json.*信号幅/],
    [c=>c.tests.outputs[0]='NONE',/tests.*outputs/],
    [c=>c.tests.negative.signal='ABSENT',/tests.*negative.signal/],
    [c=>c.tests.negative.row=17,/tests.*negative.row/],
    [c=>c.tests.negative.word=256,/tests.*negative.word/],
    [c=>c.tests.negative.actual=0,/tests.*negative.actual/],
    [c=>delete c.tests.negative,/tests.*negative/],
    [c=>c.tests.expected.pop(),/tests.*expected/],
    [c=>c.tests.expected[0][0]=16,/tests.*expected.*PC/],
    [c=>c.tests.sample='mystery',/tests.*sample/],
    [c=>c.program.stimulus[0].DATA=1,/program.*stimulus/],
    [c=>c.program.rom[1]=0,/isa.json.*未定義/],
    [c=>c.manifest.circuit='../arbitrary.mjs',/manifest.json.*回路/],
    [c=>c.manifest.blocks.OUT='未対応',/manifest.json.*OUT/]
  ]) {
    const invalid=structuredClone(sample)
    change(invalid)
    install(invalid)
    await assert.rejects(cpuRegistry(root).open('mini4'),why)
    assert.deepEqual(active,before)
  }
  const partial=structuredClone(sample)
  partial.tests.sample='rising edges only'
  partial.tests.rows=8
  partial.tests.expected=partial.tests.expected.filter((_,i)=>i%2)
  install(partial)
  const model=await cpuRegistry(root).open('mini4')
  assert.deepEqual(programWave(model).comparison,{rows:8,columns:17,partial:true})
  model.expected[2].CF0=0
  assert.throws(()=>programWave(model),/行 6 CF0/)
})

test('the registration check runs real faults and requires the declared first mismatch',async()=>{
  const registry=cpuRegistry()
  for (const {id} of registry.list.filter(c=>c.format==='add4')) {
    const cpu=await registry.open(id)
    const report=verifyCPU(cpu,true)
    assert.equal(report.id,id)
    assert.equal(report.revision,cpu.manifest.revision)
    assert.equal(report.comparison.rows,cpu.tests.rows)
    assert.equal(report.negative.row,cpu.tests.negative.row)
    assert.equal(report.negative.signal,cpu.tests.negative.signal)
    cpu.tests.negative.signal=cpu.tests.outputs.find(n=>n!==report.negative.signal)
    assert.throws(()=>verifyCPU(cpu,true),/負例.*不一致/)
  }
  const early=await registry.open('mini4')
  early.tests.negative={address:0,word:143,row:4,signal:'A0',expected:0,actual:1}
  assert.equal(verifyCPU(early,true).negative.row,4)
  early.tests.negative.row=6
  assert.throws(()=>verifyCPU(early,true),/負例.*不一致.*行 4/)
  const unchanged=await registry.open('mini4')
  unchanged.tests.negative.word=unchanged.program.rom[1]
  assert.throws(()=>verifyCPU(unchanged,true),/負例.*未検出/)
})

test('one independent table verifies both a JSON model and an optional gate netlist',async t=>{
  const {root,write}=fixture(t)
  const {manifest,isa,program,tests,circuit,parts,probes,expected}=await cpuRegistry().open('td4')
  const fields=['PC','A','B','OUT','CF']
  const words=expected.map(row=>fields.map(key=>key==='CF'?row.CF0:
    row[key+3]*8+row[key+2]*4+row[key+1]*2+row[key+0]))
  const stimulus=Array.from({length:16},(_,i)=>({RST:Number(i===0),IN:9}))
  write('example','isa.json',isa)
  write('example/program','demo.json',{id:program.id,rom:program.rom,stimulus})
  write('example/tests','demo.json',{...tests,fields,expected:words,negative:{address:1,word:0,row:6,signal:'A0',expected:0,actual:1}})
  const m={...manifest,id:'example',name:'Example',circuit:undefined}
  const blocks=Object.fromEntries(Object.entries(m.blocks).map(([k,v])=>[k,v==='回路'?'命令モデル':v]))
  write('example','manifest.json',{...m,blocks})
  const model=programWave(await cpuRegistry(root).open('example'))
  assert.equal(model.origin,'命令モデル')
  write('example','manifest.json',{...m,circuit:'logic'})
  write('example/tests','demo.json',{...tests,fields,expected:words})
  write('example/circuit','logic.json',{parts,probes})
  write('example/circuit','taps.json',{fields:circuit.fields,bitOrder:'lsb-first'})
  const wired=await cpuRegistry(root).open('example')
  const gates=programWave(wired)
  assert.equal(gates.origin,'回路')
  assert.deepEqual(gates.frames,model.frames)
  const wrong=structuredClone(isa)
  Object.assign(wrong.instructions.find(i=>i.op===14),{when:'always',text:'JMP {imm}'})
  write('example','isa.json',wrong)
  const mismatch=await cpuRegistry(root).open('example')
  assert.throws(()=>programWave(mismatch),/isa.json.*PC/)
  write('example/circuit','taps.json',{fields:{...circuit.fields,CF:['absent']},bitOrder:'lsb-first'})
  await assert.rejects(cpuRegistry(root).open('example'),/taps.json.*CF0/)
  write('example/circuit','taps.json',{fields:circuit.fields,bitOrder:'lsb-first'})
  probes.source[0]='absent'
  write('example/circuit','logic.json',{parts,probes})
  await assert.rejects(cpuRegistry(root).open('example'),/logic.json.*probes.source/)
})

test('a matching output table cannot certify an incorrect register destination',async()=>{
  const cpu=await cpuRegistry().open('td4')
  Object.assign(cpu.isa.instructions.find(i=>i.op===3),{to:'B',text:'MOV B, {imm}'})
  assert.throws(()=>programWave(cpu),/isa.json.*A.*行 4/)
  assert.throws(()=>verifyCPU(cpu,true),/isa.json.*A.*行 4/)
})

test('a fault that prevents settling is reported separately from an undetected fault',async()=>{
  const cpu=await cpuRegistry().open('td4')
  cpu.tests.negative.net='absent'
  assert.throws(()=>programWave(cpu),/tests.*negative.net/)
  cpu.parts.push({ref:'EN',model:'NOR',in:['VCC','RST'],out:'enable'},
    {ref:'OSC',model:'NAND',in:['loop','enable'],out:'loop'})
  cpu.tests.negative.net='enable'
  assert.throws(()=>verifyCPU(cpu,true),/負例.*未整定.*行 3/)
})
