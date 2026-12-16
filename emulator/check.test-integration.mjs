import { patterns,checkQuad } from './patterns.mjs'
import assert from 'node:assert/strict'
import { vectors } from './cases.mjs'
import { cardFor, traceCard } from './cards.mjs'

const suite = vectors('out'), card = cardFor('out')
const wave = traceCard(suite,card,true)
assert.equal(wave.frames[2].values.O_C,1)
assert.equal(wave.frames[2].values.VALID,0)
assert.ok(wave.frames[2].changes.find(c=>c.net==='VALID').drivers.includes('U5.3'))
const bad = structuredClone(card)
bad.components.find(p=>p.ref==='U6').pins[2]='GND'
assert.throws(()=>traceCard(suite,bad),/OUT_INH/)
for (const pin of [9,10]) {
  const mutant=structuredClone(card)
  mutant.components.find(p=>p.ref==='U5').pins[pin]='GND'
  assert.throws(()=>traceCard(suite,mutant),/VALID/)
}
const [[xor,gates]]=patterns('4030')
checkQuad(xor,gates)
;[gates[0].y,gates[1].y]=[gates[1].y,gates[0].y]
assert.throws(()=>checkQuad(xor,gates),/Y0/)
const reg = cardFor('reg8_574'), cases = vectors('reg8_574')
traceCard(cases,reg)
const pins=reg.components[0].pins
;[pins[2],pins[3]]=[pins[3],pins[2]]
assert.throws(()=>traceCard(cases,reg),/Q0/)
reg.components[0].device='unverified'
assert.throws(()=>traceCard(cases,reg),/device/)
console.log('Card integration and wiring mutations passed')
