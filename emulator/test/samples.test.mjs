import test from 'node:test'
import assert from 'node:assert/strict'
import {simulate,sampleCircuit} from '../engine.mjs'

test('single-driver sampling keeps simultaneous edges, Z and the last settled input',()=>{
  const net={inputs:['D','CLK','EN'],parts:[
    {ref:'a',model:'DFF',in:['D','CLK'],out:'A',initial:0},
    {ref:'b',model:'DFF',in:['A','CLK'],out:'B',initial:0},
    {ref:'c',model:'TRI',in:['B','EN'],out:'Y'}
  ],events:[{D:1,CLK:0,EN:0},{CLK:1},{CLK:0,EN:1},{CLK:1},{D:0}]}
  const sample=spec=>[...sampleCircuit(spec,['A','B','Y'])]
  const rows=sample(net)
  assert.deepEqual(rows,simulate(net).frames.map(({values:{A,B,Y}})=>({A,B,Y})))
  assert.deepEqual(rows.map(r=>r.Y),['Z','Z',0,1,1])
  net.parts.push({ref:'loop',model:'NAND',in:['loop','EN'],out:'loop'})
  assert.throws(()=>sample(net),/未整定.*行 3/)
  net.parts.push({ref:'other',model:'NOT',in:['D'],out:'A'})
  assert.throws(()=>sample(net),/多重駆動/)
})
