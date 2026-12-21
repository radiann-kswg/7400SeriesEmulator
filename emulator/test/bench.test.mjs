import test from 'node:test'
import assert from 'node:assert/strict'
import {cpuRegistry,verifyCPU} from '../cpu/registry.mjs'
import {programWave} from '../ui/processor.mjs'

test('TTM8 samples every bit from gates and observes JNZ, CALL and RET at byte addresses',async()=>{
  const cpu=await cpuRegistry().open('ttm8')
  const wave=programWave(JSON.parse(JSON.stringify(cpu)))
  assert.deepEqual(wave.comparison,{rows:38,columns:34})
  assert.deepEqual(Object.keys(cpu.events[0]),['CLK','RST'])
  const ops=wave.frames.filter(f=>f.values.CLK).map(f=>f.instruction)
  assert.equal(ops[9].text,'JNZ 27h')
  assert.deepEqual([ops[9].before.CF,ops[9].before.ZF,ops[9].before.PC,ops[9].after.PC],[1,0,33,39])
  for(const [i,pc,sp,next] of [[13,48,254,60],[15,63,255,51]]) {
    assert.deepEqual([ops[i].before.PC,ops[i].after.SP,ops[i].after.PC],[pc,sp,next])
  }
  assert.equal(verifyCPU(cpu,true).negative.signal,'SP0')
  cpu.expected[0].PC0=1
  assert.throws(()=>programWave(cpu),/行 1 PC0.*期待 1.*実際 0/)
})

test('incomplete or malformed bench definitions cannot earn a full comparison',async()=>{
  const registry=cpuRegistry()
  await assert.rejects(registry.open('ttm8','sccp8_mul'),/tests.*cases/)
  const cpu=await registry.open('ttm8')
  for (const [change,why] of [
    [c=>c.tests.negative.signal='MISSING',/tests.*negative/],
    [c=>c.tests.negative.row=0,/tests.*negative/],
    [c=>c.tests.negative.row=24,/負例.*不一致.*行 22/],
    [c=>c.isa.fields.ZF=2,/isa.*幅/],
    [c=>c.isa.panel=[],/isa.*観測/],
    [c=>c.isa.phases=['0'],/isa.*位相/],
    [c=>c.isa.instructions[11]='JNC',/isa.*instructions/],
    [c=>c.events[2].PC0=1,/入力列/],
    [c=>c.tests.outputs.pop(),/観測名/],
    [c=>c.expected.length=0,/行数/],
    [c=>c.expected[0].PC0='-',/tests.*expected/],
    [c=>c.rom[0]=0,/program.*PC/],
    [c=>c.fault=c.parts.find(g=>g.ref===c.fault.ref),/未検出/]
  ]) {
    const invalid=structuredClone(cpu)
    change(invalid)
    assert.throws(()=>programWave(invalid),why)
  }
})
