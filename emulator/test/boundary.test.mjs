import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simulate, csv } from '../engine.mjs'
import cases from '../boundary.json' with {type:'json'}

assert.ok(cases.length)
assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
for (const c of cases) test('boundary: '+c.id,()=>{
  const source=c.example ? JSON.parse(readFileSync(new URL('../examples/'+c.example+'.json',import.meta.url))) : {}
  const circuit={...source,...c}
  const result=simulate(circuit)
  assert.deepEqual(result,simulate({...circuit,parts:circuit.parts.toReversed()}))
  assert.equal(result.status,c.status)
  const read=values=>c.observe.map(n=>values[n]).join('')
  assert.deepEqual(result.frames.map(f=>read(f.values)),c.settled)
  const all=result.status==='settled'?result.frames:[...result.frames,result]
  assert.deepEqual(all.flatMap(f=>f.diagnostics.map(d=>[f.time,d.delta??null,d.kind,d.net,...d.drivers??[]])),c.diagnostics)
  if (c.steps) {
    const state={...result.frames[c.at-1].values}
    const changes=all[c.at].changes
    for (const [delta,value] of c.steps.entries()) {
      for (const x of changes) if (x.delta===delta) state[x.net]=x.after
      assert.equal(read(state),value,'Δ'+delta)
    }
  }
  if (c.lastDelta) {
    assert.equal(result.time,c.at)
    assert.equal(result.changes.at(-1).delta,c.lastDelta)
    assert.throws(()=>csv(result),/unsettled/)
  }
})
