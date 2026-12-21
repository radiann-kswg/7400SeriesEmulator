import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../engine.mjs'
import { compile } from '../behavior.mjs'

test('a table rejects contradictions even when one input is a wildcard', () => {
  const nand = {id:'NAND', inputs:['A','B'], output:'Y', rows:[[0,'*',1],['*',0,1],[1,1,0]], otherwise:'X'}
  assert.doesNotThrow(() => compile([nand]))
  assert.throws(() => compile([nand,nand]), /Duplicate/)
  assert.throws(() => compile([{...nand,rows:[...nand.rows,['X',0,0]]}]), /NAND.*conflict/)
  assert.throws(() => compile([{...nand,rows:[[1,0,'*']]}]), /Invalid/)
  assert.throws(() => compile([{...nand,rows:[]}]), /Empty/)
})

test('four-state tables, in order 0, 1, X, Z for each input', () => {
  const levels = [0,1,'X','Z']
  for (const [model,expected] of Object.entries({
    NAND:'111110XX1XXX1XXX', XOR:'01XX10XXXXXXXXXX',
    AND:'000001XX0XXX0XXX', NOT:'10XX',
    TRI:'Z0XXZ1XXZXXXZXXX', OC:'0ZXX',
    NOR:'10XX0000X0XXX0XX', OR:'01XX1111X1XXX1XX'
  })) {
    const inputs = expected.length===4 ? ['A'] : ['A','B']
    const events = levels.flatMap(A=>inputs.length===1 ? [{A}] : levels.map(B=>({A,B})))
    const result = simulate({inputs,parts:[{ref:'U',model,in:inputs,out:'Y'}],events})
    assert.equal(result.status,'settled')
    assert.equal(result.frames.map(f=>f.values.Y).join(''),expected,model)
  }
})

test('only a known active edge changes DFF and TFF_FALL, unknown Q stays unknown on toggle',()=>{
  const parts=[
    {ref:'U1',model:'TFF_FALL',in:['C'],out:'T',initial:0},
    {ref:'U2',model:'TFF_FALL',in:['C'],out:'U'},
    {ref:'U3',model:'DFF',in:['D','C'],out:'Q'}
  ]
  const events=[{C:1,D:1},{C:'X'},{C:0},{C:1},{D:0},{C:0},{C:0},{C:1},{C:0},{D:'Z',C:1}]
  const result=simulate({inputs:['C','D'],parts,events})
  assert.deepEqual(result.frames.map(({values:{T,U,Q}})=>[T,U,Q].join('')),
    ['0XX','0XX','0XX','0X1','0X1','1X1','1X1','1X0','0X0','0XX'])
})

test('edge, inhibit and asynchronous clear take precedence over data', () => {
  const inputs=['D','CLK','G1','G2','CLR']
  const parts=[{ref:'U1',model:'DFF_EN',in:inputs,out:'Q'}]
  const events=[{D:1,CLK:0,G1:0,G2:0,CLR:0},{CLK:1},{D:0},{CLK:0,G1:1},{CLK:1},
    {CLK:0,G1:0,G2:1},{CLK:1},{CLR:1},{CLK:0,G2:0,D:1},{CLK:1},{CLR:0},
    {CLK:'Z'},{CLK:1},{CLK:0},{CLK:1},{CLR:'X'},{CLR:0}]
  assert.deepEqual(simulate({inputs,parts,events}).frames.map(f=>f.values.Q),
    ['X',1,1,1,1,1,1,0,0,0,0,0,0,0,1,'X','X'])
})
