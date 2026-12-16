// Only read the proposed wiring. The executable reference remains the pinned processor.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {digital} from './fixture.mjs'
import {bus} from './logic.mjs'
import {pins} from './compare.mjs'
import {sccp8} from './sccp8.mjs'

if(process.argv.length!==3) throw Error('Usage: node emulator/pc-check.mjs <pc/card.json>')
const card=JSON.parse(readFileSync(process.argv[2],'utf8'))
assert.equal(card.card,'pc')
const parts=card.components.filter(p=>p.part)
assert.deepEqual(parts.map(p=>p.part).sort(),['74x161','74x161','74x573'])
for(const p of parts) {
  const n=p.part==='74x161'?16:20
  assert.equal(Object.keys(p.pins).length,n)
  assert.equal(p.pins[n],'VCC')
  assert.equal(p.pins[n/2],'GND')
}

const outputs=bus('PC',8), ir=bus('IR',8), rows=[]
const inputs=['PCK','PC_EN','PC_LD_n','RST_n',...ir]
assert.deepEqual(card.connector.signals.filter(n=>!['VCC','GND'].includes(n)).sort(),[...inputs,...outputs].sort())
function sample(PCK,PC_EN,PC_LD_n,RST_n,data,expected) {
  const row={PCK,PC_EN,PC_LD_n,RST_n}
  for(let i=0;i<8;i++) {
    row[ir[i]]=data>>i&1
    row[outputs[i]]=expected>>i&1
  }
  rows.push(row)
}
sample(0,0,1,0,0,0)
for(let i=0;i<256;i++) {
  sample(0,1,1,1,0,i)
  sample(1,1,1,1,0,(i+1)&255)
}
for(let i=0;i<256;i++) {
  sample(0,0,0,1,i,i?i-1:0)
  sample(1,0,0,1,i,i)
  sample(1,1,0,1,255-i,i)
  sample(0,0,1,1,0,i)
  sample(1,0,1,1,0,i)
}
sample(1,1,0,0,255,0)
sample(1,1,1,1,0,0)
sample(0,1,0,1,165,0)
sample(1,1,0,1,165,165)
sample(0,1,1,1,0,165)
sample(0,1,1,0,0,0)
sample(1,1,0,0,255,0)
const suite={id:'pc_card',inputs,outputs,rows,cpu:true}
console.log(pins(['reg8_574'],true))
const boards=sccp8(parts)
assert.deepEqual(boards.map(b=>b.suite.id).sort(),['pc_mul','pc_ops'])
const run=digital()
for(const {suite:trial,parts:board} of [{suite,parts},...boards]) {
  run(trial,board)
  console.log(trial.id,trial.rows.length,'rows Digital PASS')
  const broken=structuredClone(board)
  const high=broken.find(p=>p.ref==='U2')
  assert.equal(high.pins[10],'CARRY')
  high.pins[10]='GND'
  run(trial,broken,true)
  console.log(trial.id,'detected missing carry at U2.10')
}
