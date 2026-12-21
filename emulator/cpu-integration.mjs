// Optional: requires the pinned processor checkouts. Run separately from offline npm test.
import assert from 'node:assert/strict'
import {cpuRegistry} from './cpu/registry.mjs'
import {programWave} from './ui/processor.mjs'
import {csv} from './engine.mjs'

const registry=cpuRegistry()
let total=0, faults=0
async function trace(id,test,rows,columns) {
  const cpu=await registry.open(id,test)
  const wave=programWave(JSON.parse(JSON.stringify(cpu)))
  assert.deepEqual(wave.comparison,{rows,columns})
  assert.equal(wave.frames.length,rows)
  assert.equal(csv(wave).split('\n').length,rows+1)
  assert.deepEqual(Object.keys(cpu.events[0]),cpu.inputs)
  assert.equal(wave.negative.signal,cpu.tests.negative.signal)
  total+=wave.frames.length
  faults++
  console.log(test,rows,columns,wave.negative)
  return wave.frames
}

await trace('td4','td4',32,17)
await trace('ttm8','ttm8',38,34)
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

const decimal=await trace('x5y2dp','x5y2dp',178,44)
const banks=new Set(decimal.map(f=>f.data.BANK))
assert.equal(banks.size,10)
const {OUT,OC,VALID,SHOW}=decimal[13].data
assert.deepEqual([OUT,OC,VALID,SHOW],[0,1,1,1])
const blank=decimal[20].data
assert.deepEqual([blank.OUT,blank.OC,blank.VALID,blank.LO,blank.HI,blank.PC],[0,1,0,'Z','Z',6])
assert.equal(decimal[21].data.PC,0)
const faultBanks=new Set()
for (const {values,data,instruction:op} of decimal) {
  if (!values.CLK || values.RST || !data.FAULT) continue
  faultBanks.add(data.BANK)
  assert.equal(data.HALT,1)
  for (const k of ['PC','A','C','OUT','OC','VALID']) assert.equal(data[k],op.before[k],k)
}
assert.deepEqual([...faultBanks],[2,3,4,5,6,7,8])
assert.ok(decimal.some(f=>f.data.BANK===1 && f.values.RST && f.data.OUT===0xbc && !f.data.VALID))
assert.ok(decimal.some(f=>f.data.BANK===9 && f.instruction.before.PC===15 && f.data.PC===0))
assert.equal(decimal.at(-1).data.PC,2)
assert.deepEqual([total,faults],[980,5])
console.log('Browser engine: 5 suites,',total,'rows,',faults,'negative tests')
