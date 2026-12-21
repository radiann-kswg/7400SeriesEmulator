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
