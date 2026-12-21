import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { quadPins, gatesFor } from './pins.mjs'
import { simulate } from './engine.mjs'
import { vectors, verifyRows } from './cases.mjs'

export function reference(id) {
  const python = process.env.PYTHON || (process.platform==='win32'?'py':'python3')
  const run = spawnSync(python,['-B','-X','utf8',fileURLToPath(new URL('reference.py',import.meta.url)),id],
    {encoding:'utf8',windowsHide:true,timeout:60000})
  if (run.error) throw run.error
  if (run.status!==0) {
    const e=Error(run.stderr || 'Python exit '+run.status)
    if (/kicad-cli not found|ModuleNotFoundError/.test(run.stderr)) e.unavailable=true
    throw e
  }
  return JSON.parse(run.stdout)
}

export function checkQuad(suite,gates) {
  checkLogic(suite,gates.map(({gate,a,b,y},i)=>{
    assert.equal(gate,'XOr')
    return {ref:'G'+i,model:'XOR',in:[a,b],out:y}
  }))
}

function checkLogic({id,inputs,outputs,rows},parts) {
  const events=rows.map(r=>Object.fromEntries(inputs.map(n=>[n,r[n]])))
  const result=simulate({inputs,parts,events})
  assert.equal(result.status,'settled')
  for (const [i,{values}] of result.frames.entries()) {
    for (const n of outputs) assert.equal(values[n],rows[i][n],id+' row '+i+' '+n)
  }
}

export function patterns(id) {
  if (id==='4030') {
    const parts=gatesFor(id,'U1',quadPins(id)).map(({model,in:[a,b],out:y})=>{
      assert.equal(model,'XOR')
      return {gate:'XOr',a,b,y}
    })
    const s=vectors(id)
    checkQuad(s,parts)
    return [[s,parts]]
  }
  const {parts,rows}=reference(id)
  if (id==='xor_from_nand') {
    const pins=quadPins('74x00')
    const signals={}
    assert.equal(parts.length,4)
    for (const [i,p] of parts.entries()) {
      assert.equal(p.kind,'NAND2')
      assert.equal(p.ref,'G'+(i+1))
      signals['I'+(i*2)]=p.pins.A
      signals['I'+(i*2+1)]=p.pins.B
      signals['Y'+i]=p.pins.Y
    }
    for (const [k,n] of Object.entries(pins)) pins[k]=signals[n]??n
    assert.equal(rows.length,4)
    const suite={id,inputs:['A','B'],outputs:['Y'],rows}
    checkLogic(suite,gatesFor('74x00','U1',pins))
    return [[suite,[{ref:'U1',part:'74x00',pins}]]]
  }
  const gates=parts.map(({kind,pins:p})=>{
    if (kind==='NOT') return {gate:'Not',a:p.I,y:p.O}
    assert.ok(['TG','TG_N'].includes(kind))
    const inv=p.EN+'_n'
    return {gate:'TransGate',a:p.A,b:p.B,en:kind==='TG'?p.EN:inv, inv:kind==='TG'?inv:p.EN}
  })
  function suite(id,ctl,ins,outputs,samples) {
    const s={id,inputs:[ctl,...ins],outputs,rows:samples}
    verifyRows(s)
    return [s,[...gates,{gate:'Not',a:ctl,y:ctl+'_n'}]]
  }
  if (id==='tg_mux') {
    assert.equal(rows.length,12)
    return [suite('mux_forward','S',['A','B'],['X'],rows.slice(0,8)),
      suite('mux_reverse','S',['X'],['A','B'],rows.slice(8))]
  }
  assert.equal(id,'tg_latch')
  assert.equal(rows.length,21)
  assert.equal(rows[0].Q,'Z')
  rows[0].Q='-' // KiCad model has no stored value. Ignore Digital's startup value.
  return [suite(id,'EN',['D'],['Q'],rows)]
}
