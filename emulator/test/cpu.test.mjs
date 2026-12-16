import test from 'node:test'
import assert from 'node:assert/strict'
import {td4,ttm8} from '../trainers.mjs'
import {verifyRows} from '../cases.mjs'
import {miswire} from '../cpu.mjs'
import {circuitFile} from '../fixture.mjs'

function read(row,name,width) {
  return Array.from({length:width},(_,i)=>row[name+i]<<i).reduce((a,b)=>a+b)
}

for (const model of [td4,ttm8]) test(model.name+' clock, ROM and checkpoints',()=>{
  const {suite,parts}=model()
  verifyRows(suite)
  const xml=circuitFile(suite,parts)
  assert.match(xml,/<elementName>D_FF<\/elementName>/)
  assert.match(xml,/<elementName>Testcase<\/elementName>/)
  assert.match(xml,/<dataString>CLK RST /)
  assert.notEqual(circuitFile(suite,miswire(suite.id,parts)),xml)
  assert.equal(circuitFile(suite,parts),xml)
  const w=model===td4?4:8
  const states=suite.rows.filter(r=>r.CLK && !r.RST)
  const pc=states.map(r=>read(r,'PC',w))
  assert.deepEqual(pc,model===td4?[1,2,3,4,5,6,7,8,9,10,11,12,14,15,15]:
    [3,6,9,15,21,24,30,33,39,42,45,48,60,63,51,54,69,69])
  if(model===td4) {
    assert.equal(states[1].CF0,1)
    assert.equal(read(states.at(-1),'OUT',4),9)
  } else {
    assert.equal(read(states[12],'SP',8),254)
    assert.equal(read(states[14],'SP',8),255)
    assert.equal(read(states.at(-1),'C',8),0)
  }
})

test('interleaving output chips with clock gates cannot overlap 574 pins',()=>{
  const {suite,parts}=td4()
  const pins=Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,'wire'+i]))
  for(let i=0;i<17;i++) {
    parts.push({gate:'Not',a:'CLK',y:'tick'+i})
    parts.push({ref:'U'+i,part:'74x574',pins})
  }
  const xml=circuitFile(suite,parts)
  const positions=Array.from(xml.matchAll(/<pos x="(\d+)" y="(\d+)"/g),m=>m[1]+','+m[2])
  assert.equal(positions.length,new Set(positions).size)
  assert.equal(xml.match(/74574\.dig/g).length,17)
})
