import test from 'node:test'
import assert from 'node:assert/strict'
import { td4 } from '../trainers.mjs'
import { td4Definition } from '../cpu/td4/index.mjs'
import { runTD4, compareTD4 } from '../td4.mjs'

test('the browser circuit consumes only the six inputs and matches every independent TD4 sample',()=>{
  const {suite}=td4(), cpu=td4Definition()
  assert.deepEqual(cpu.inputs,suite.inputs)
  assert.equal(cpu.events.length,32)
  for (const row of cpu.events) assert.deepEqual(Object.keys(row),suite.inputs)
  const wave=runTD4(cpu)
  assert.equal(wave.status,'settled')
  assert.equal(wave.frames.length,32)
  assert.deepEqual(wave.frames.map(f=>f.values),suite.rows)
  assert.deepEqual(compareTD4(cpu,wave),{rows:32,columns:17})
  assert.throws(()=>compareTD4(cpu,{...wave,frames:[]}),/32/)
})

test('carry stuck low reports its first failing bit, and the next branch takes the wrong path',()=>{
  const cpu=td4Definition()
  const {net,drive}=cpu.tests.negative
  cpu.parts.find(p=>p.out===net).in[0]=drive
  const wave=runTD4(cpu)
  assert.throws(()=>compareTD4(cpu,wave),/行 6 CF0.*期待 1.*実際 0/)
  assert.equal(wave.frames[7].data.PC,15)
})

test('definition errors identify their source before changing a waveform',()=>{
  for (const [change,why] of [
    [c=>c.manifest.version=2,/manifest.json.*version/],
    [c=>c.manifest.tests.push('td4'),/manifest.json.*tests/],
    [c=>c.taps.PC2='missing',/taps.json.*PC2/],
    [c=>c.circuit.fields.B.pop(),/taps.json.*B/],
    [c=>c.tests.outputs.pop(),/tests.*outputs/],
    [c=>c.program.rom[0]=256,/program.*rom/],
    [c=>c.manifest.blocks.CF='未対応',/未対応.*CF/]
  ]){
    const cpu=structuredClone(td4Definition())
    change(cpu)
    assert.throws(()=>runTD4(cpu),why)
  }
})
