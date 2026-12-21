// Optional: requires the pinned processor checkouts. Run separately from offline npm test.
import assert from 'node:assert/strict'
import {cpuRegistry} from './cpu/registry.mjs'
import {programWave} from './ui/processor.mjs'
import {csv} from './engine.mjs'

const registry=cpuRegistry()
async function trace(id,test,rows,columns) {
  const cpu=await registry.open(id,test)
  const wave=programWave(JSON.parse(JSON.stringify(cpu)))
  assert.deepEqual(wave.comparison,{rows,columns})
  assert.equal(wave.frames.length,rows)
  assert.equal(csv(wave).split('\n').length,rows+1)
  assert.deepEqual(Object.keys(cpu.events[0]),cpu.inputs)
  assert.equal(wave.negative.signal,cpu.tests.negative.signal)
  console.log(test,rows,columns,wave.negative)
  return wave.frames
}

const mul=await trace('7400sccp8','sccp8_mul',558,284)
const ops=await trace('7400sccp8','sccp8_ops',174,284)
const executed=frames=>frames.filter(f=>f.time+1===f.instruction.first && f.instruction.execute)
assert.equal(executed(mul).length,67)
assert.deepEqual([mul[521].data.OUT0_,mul[537].data.OUT1_,mul[549].data.PC],[0x43,1,34])
assert.deepEqual(ops.slice(8,16).map(f=>f.data.Q),[0,1,1,3,3,2,2,0])
assert.deepEqual([ops[14].data.AV,ops[15].data.AV],[0,1])
assert.deepEqual([ops[28].data.WRn,ops[28].data.RAM15_,ops[29].data.RAM15_,ops[29].data.PC,ops[31].data.PC],[0,0,3,2,3])
assert.deepEqual([ops[31].data.RUN,ops[35].data.RUN,ops[43].data.A],[0,1,0xfe])
assert.equal(new Set(executed(ops).map(f=>f.data.word>>12)).size,16)
assert.deepEqual([ops[163].data.HLT,ops[163].data.RUN,ops[171].data.RUN],[1,1,0])
assert.equal(ops[163].data.PC,ops[171].data.PC)
