import { patterns,checkQuad } from './patterns.mjs'
import assert from 'node:assert/strict'
import { vectors } from './cases.mjs'
import { cardFor, traceCard } from './cards.mjs'
import { checkedPackage, verifyPins } from './pins.mjs'
import { comparePins } from './reference-cards.mjs'
import packages from './packages.json' with {type:'json'}

const nand=packages['74x00'], verified=nand.device
try {
  nand.device='unverified'
  assert.throws(()=>cardFor('74x00'),/74x00 device/)
} finally { nand.device=verified }
const source4030=checkedPackage('4030').spec
for (const bad of [{revision:'other'},{device:undefined}])
  assert.throws(()=>verifyPins('4030',{...source4030,source:{...source4030.source,...bad}}),/4030/)
for (const id of ['74x173','74x574']) {
  const source=checkedPackage(id).spec
  delete source.pins[1].attr
  assert.throws(()=>verifyPins(id,source),/pin 1 attributes/)
}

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
const unplugged=structuredClone(reg)
unplugged.components[0].pins[19]='TYPO'
assert.throws(()=>traceCard({...cases,rows:cases.rows.slice(0,1),outputs:[]},unplugged,true),/J1.*Q0/)
traceCard(cases,reg)
const pins=reg.components[0].pins
;[pins[2],pins[3]]=[pins[3],pins[2]]
assert.throws(()=>traceCard(cases,reg),/Q0/)
reg.components[0].device='unverified'
assert.throws(()=>traceCard(cases,reg),/device/)

const noReason=cardFor('out')
delete noReason.components.find(c=>c.ref==='U3').nc[4]
assert.throws(()=>traceCard(suite,noReason),/U3\.4.*NC/)
const noClock=cardFor('out')
noClock.components.find(c=>c.ref==='U1').pins[7]='VCC'
assert.throws(()=>traceCard(suite,noClock),/U1\.7.*CLK/)
// The connector row sets WINH at the same time as the active edge.
const start=Object.fromEntries(suite.inputs.map(n=>[n,0]))
const active={...start,CLK:1,C:1,WINH:1}
const seq=traceCard({...suite,outputs:[],rows:[start,active,start,{...active,WINH:0}]},card,true)
assert.deepEqual(seq.frames.map(f=>f.values.O_C),['X','X','X',1])
assert.equal(seq.frames.length,4)
assert.ok(seq.parts[0].reference.includes('TC74HC173AP'))
const {spec}=checkedPackage('4030')
for (const [field,value] of [['device','TC4030BF'],['confidence',84],['doc_id','other']])
  assert.throws(()=>verifyPins('4030',{...spec,source:{...spec.source,[field]:value}}),/4030/)
spec.pins[1].dir='output'
assert.throws(()=>verifyPins('4030',spec),/4030 pin 1/)
const sample={...suite,rows:suite.rows.slice(0,3)}
const mismatch=traceCard(sample,card,true)
assert.throws(()=>comparePins({...sample,rows:[]},{...mismatch,frames:[]}),/Empty/)
const missing=structuredClone(mismatch)
delete missing.frames[1].values.O_C
assert.throws(()=>comparePins(sample,missing),/row 1 O_C/)
missing.frames[0].values={}
assert.throws(()=>comparePins(sample,missing),/row 0/)
mismatch.frames[0].values.O_C=0
assert.throws(()=>comparePins(sample,mismatch),/Structures row 0 O_C/)
console.log('Card integration and wiring mutations passed')
