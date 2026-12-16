import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simulate } from '../engine.mjs'

const example = id => JSON.parse(readFileSync(new URL('../examples/' + id + '.json', import.meta.url)))
test('Z, conflicting drivers, unknown data and pull-up', () => {
  const bus = example('bus')
  const result = simulate(bus)
  assert.deepEqual(result.frames.map(f => f.values.BUS), ['Z', 0, 'X', 1, 'X'])
  assert.deepEqual(result.frames[2].diagnostics, [{ kind: 'conflict', delta: 1, net: 'BUS', drivers: ['U1.out', 'U2.out'] }])
  assert.deepEqual(result, simulate({ ...bus, parts: bus.parts.reverse() }))
  const oc = { inputs: ['D'], parts: [{ref:'U',model:'OC',in:['D'],out:'Y'}], events: [{D:1},{D:0}] }
  assert.equal(simulate(oc).frames[0].values.Y, 'Z')
  assert.deepEqual(simulate({...oc, pulls:{Y:1}}).frames.map(f=>f.values.Y), [1,0])
})
test('ripple advances a single stage per delta, idle clock holds', () => {
  const {frames} = simulate(example('ripple'))
  assert.deepEqual(frames.map(f => [f.values.Q2, f.values.Q1, f.values.Q0].join('')), ['011','100','100'])
  assert.deepEqual(frames[1].changes.map(c => [c.delta,c.net,c.after]),
    [[0,'CLK',0],[1,'Q0',0],[2,'Q1',0],[3,'Q2',1]])
  assert.equal(frames[2].changes.length, 0)
})
test('oscillation stops without a settled value', () => {
  const r = simulate({inputs:['EN'],parts:[{ref:'U',model:'NAND',in:['EN','Y'],out:'Y'}], events:[{EN:0},{EN:1}]})
  assert.equal(r.status, 'unsettled')
  assert.equal(r.frames.length, 1)
  assert.equal(r.frames[0].values.Y, 1)
})
test('same-edge update samples previous Q, never assumes zero on startup', () => {
  const r = simulate({inputs:['D','C'],parts:[
    {ref:'U1',model:'DFF',in:['D','C'],out:'Q'},
    {ref:'U2',model:'DFF',in:['Q','C'],out:'R'}
  ],events:[{D:1,C:0},{C:1},{C:0,D:0},{C:1}]})
  assert.deepEqual(r.frames.map(f=>[f.values.Q,f.values.R]), [['X','X'],[1,'X'],[1,'X'],[0,1]])
})
test('invalid and floating inputs', () => {
  const c = example('nand')
  assert.throws(() => simulate({...c, events:[]}))
  assert.throws(() => simulate({...c, events:[{A:2}]}))
  assert.throws(() => simulate({...c, events:[{Y:1}]}))
  assert.equal(simulate({...c,events:[{A:1}]}).frames[0].diagnostics[0].net, 'B')
})
test('a brief conflict remains visible even after the bus settles', () => {
  const {frames} = simulate({inputs:['D','E','H'],parts:[
    {ref:'U1',model:'NAND',in:['E','E'],out:'NE'},
    {ref:'U2',model:'TRI',in:['D','E'],out:'BUS'},
    {ref:'U3',model:'TRI',in:['H','NE'],out:'BUS'}
  ],events:[{D:0,E:0,H:1},{E:1}]})
  assert.deepEqual(frames[1].changes.filter(c=>c.net==='BUS').map(c=>c.after), ['X',0])
  assert.deepEqual(frames[1].diagnostics,[{kind:'conflict',delta:1,net:'BUS',drivers:['U2.out','U3.out']}])
})
test('XOR never treats an open pin as zero', () => {
  const r = simulate({inputs:['A','B'],parts:[{ref:'U1',model:'XOR',in:['A','B'],out:'Y'}],
    events:[{A:1},{B:0},{B:1},{A:'X'}]})
  assert.deepEqual(r.frames.map(f=>f.values.Y), ['X',1,0,'X'])
})
