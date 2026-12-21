import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../engine.mjs'
import { gatesFor } from '../pins.mjs'
import packages from '../packages.json' with {type:'json'}
import { behavior } from '../behavior.mjs'

test('each registered definition has a direct test',()=>{
  assert.deepEqual(Object.keys(packages).sort(),['4030','74x00','74x02','74x138','74x139','74x173','74x32','74x541','74x574'],'未検証の IC または定義の欠落')
  assert.deepEqual([...behavior.keys()].sort(),['AND','DFF','DFF_EN','NAND','NOR','NOT','OC','OR','TFF_FALL','TRI','XOR'],'未検証の動作または定義の欠落')
  assert.throws(()=>gatesFor('unknown','U1',{}),/Unsupported package/)
  assert.throws(()=>gatesFor('74x00','U1',{}),/U1 74x00 pin/)
})

function exercise(part,ins,outs,events) {
  const pins = Object.fromEntries([...ins,...outs].map(n=>[n,'P'+n]))
  const inputs = ins.map(n=>pins[n])
  const parts = gatesFor(part,'U1',pins)
  const result = simulate({inputs,parts,events:events.map(row=>Object.fromEntries(
    inputs.map((name,i)=>[name,Number(row[i])])
  ))})
  assert.equal(result.status,'settled')
  return result.frames.map(f=>outs.map(n=>f.values[pins[n]]).join(''))
}

test('all four channels of each combinational IC are independent', () => {
  const events = Array.from({length:256},(_,i)=>i.toString(2).padStart(8,'0'))
  for (const [part,inputs,outputs,truth] of [
    ['74x00',[1,2,4,5,9,10,12,13],[3,6,8,11],'1110'],
    ['4030',[1,2,6,5,8,9,13,12],[3,4,10,11],'0110'],
    ['74x02',[2,3,5,6,8,9,11,12],[1,4,10,13],'1000'],
    ['74x32',[1,2,4,5,9,10,12,13],[3,6,8,11],'0111']
  ]) {
    const expected = events.map(s=>s.match(/../g).map(pair=>truth[parseInt(pair,2)]).join(''))
    assert.deepEqual(exercise(part,inputs,outputs,events),expected,part)
  }
})

test('574 captures while disabled and 173 distinguishes load, hold, tri-state and clear', () => {
  assert.deepEqual(exercise('74x574',[1,11,2,3,4,5,6,7,8,9],[19,18,17,16,15,14,13,12],
    ['1000000000','1110100110','0100000000','0000000000','0101011001']),
    ['ZZZZZZZZ','ZZZZZZZZ','10100110','10100110','01011001'])
  assert.deepEqual(exercise('74x173',[1,2,7,9,10,15,14,13,12,11],[3,4,5,6],
    ['0000000000','0010001011','0001000000','0011000000','1000000000','0100000000','0000011111','0010011111']),
    ['XXXX','1011','1011','1011','ZZZZ','ZZZZ','0000','0000'])
})

test('show card decoders select one active-low output and the 541 releases both enables',()=>{
  const binary=n=>Array.from({length:2**n},(_,i)=>i.toString(2).padStart(n,'0'))
  const decode=(n,sel)=>Array.from({length:n},(_,i)=>Number(i!==sel)).join('')
  const rows=binary(6)
  assert.deepEqual(exercise('74x138',[6,4,5,3,2,1],[15,14,13,12,11,10,9,7],rows),
    rows.map(r=>decode(8,r.startsWith('100')?parseInt(r.slice(3),2):-1)))
  const half=s=>decode(4,s[0]==='1'?-1:parseInt(s.slice(1),2))
  assert.deepEqual(exercise('74x139',[1,3,2,15,13,14],[4,5,6,7,12,11,10,9],rows),
    rows.map(r=>half(r.slice(0,3))+half(r.slice(3))))
  const data=binary(10)
  assert.deepEqual(exercise('74x541',[1,19,2,3,4,5,6,7,8,9],[18,17,16,15,14,13,12,11],data),
    data.map(r=>r.startsWith('00')?r.slice(2):'ZZZZZZZZ'))
})
