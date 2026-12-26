import test from 'node:test'
import assert from 'node:assert/strict'
import { checkSheet, connect } from '../wiring.mjs'

const sample={card:'probe',components:[
  {ref:'U1',device:'fixture',pins:{1:'X',2:'NC'},nc:{2:'開放'}},
  {ref:'C1',kind:'C',value:'fixture',pins:{1:'VCC',2:'GND'}}
]}
const sheet=`## U1 — fixture
| 1 | A | input | \`X\` |
| 2 | B | output | （未接続: 開放） |
## 受動部品
| C1 | C | fixture | \`VCC\` | \`GND\` | 試験 |
## J1 — カードコネクタ
| 1 | \`X\` |`

test('配線表を部品・端子ごとに照合し、誤配線・重複・欠落を拒否する',()=>{
  const read=text=>checkSheet(sample,{J1:['X']},text)
  assert.equal(read(sheet).length,5)
  assert.throws(()=>read(sheet.replace('input | `X`','input | `Y`')),/probe.U1.1/)
  assert.throws(()=>read(sheet.replace('`GND`','`VCC`')),/probe.C1.2/)
  assert.throws(()=>read(sheet+'\n| 1 | `X` |'),/J1.1/)
  assert.throws(()=>read(sheet.replace('（未接続: 開放）','`X`')),/U1.2/)
  assert.throws(()=>read(sheet.split('## J1')[0]),/J1.1/)
})

test('端子列を介する別名だけを結び、同名の他基板と NC を分離する',()=>{
  const jack=(ref,...nets)=>({pins:nets.map((net,i)=>({net,ref,num:i+1}))})
  const cards={a:jack('J1','X','NC','NC'),b:jack('J2','Y','NC','NC'),c:jack('J1','X')}
  const pairs=[['a','J1','b','J2']]
  connect(cards,pairs)
  assert.equal(cards.a.pins[0].mate,'b.J2.1')
  assert.equal(cards.a.pins[0].group,cards.b.pins[0].group)
  assert.notEqual(cards.a.pins[0].group,cards.c.pins[0].group)
  assert.ok(cards.a.pins.slice(1).every(p=>!p.mate))
  assert.equal(new Set([...cards.a.pins,...cards.b.pins].map(p=>p.group)).size,5)
  assert.throws(()=>connect({...cards,b:jack('J2','Y')},pairs),/J2/)
})
