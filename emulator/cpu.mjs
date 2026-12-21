import assert from 'node:assert/strict'
import {pins} from './compare.mjs'
import {digital} from './fixture.mjs'
import {td4,ttm8} from './trainers.mjs'

export const models={
  td4:()=>[td4()],
  ttm8:()=>[ttm8()],
  x5y2dp:async()=>[(await import('./x5y2dp.mjs')).x5y2dp()],
  '7400sccp8':async()=>(await import('./sccp8.mjs')).sccp8()
}

export function miswire(id,parts) {
  const bad=structuredClone(parts)
  if(id==='td4') bad.find(p=>p.y==='carry').a='GND'
  else if(id==='ttm8') bad.find(p=>p.y==='sp0').a='VCC'
  else if(id==='x5y2dp') bad.find(p=>p.ref==='OutU6').pins[2]='GND'
  else if(id==='sccp8_mul') bad.find(p=>p.ref==='Out0').pins[2]='GND'
  else if(id==='sccp8_ops') bad.find(p=>p.y==='acc1').a='GND'
  else throw Error('No negative test for '+id)
  assert.notDeepEqual(bad,parts)
  return bad
}

export async function cpu(profile,negative) {
  if (profile!==undefined && !Object.hasOwn(models,profile)) throw Error('Unknown CPU '+profile)
  const selected=profile?[profile]:Object.keys(models)
  const dependencies=[]
  if(selected.includes('x5y2dp')) dependencies.push('out')
  if(selected.includes('7400sccp8')) dependencies.push('reg8_574')
  try {console.log(pins(dependencies,true))} catch(e) {e.unavailable=true;throw e}
  const run=digital()
  let total=0, tests=0, faults=0
  for(const name of selected) {
    const boards=await models[name]()
    assert.ok(boards.length)
    for(const {suite,parts} of boards) {
      run(suite,parts)
      total+=suite.rows.length
      tests++
      console.log(suite.id,suite.rows.length,'rows Digital PASS  .temp/cpu/'+suite.id+'.dig')
      if(negative) {
        run(suite,miswire(suite.id,parts),true)
        faults++
        console.log('Detected wiring mutation:',suite.id)
      }
    }
  }
  console.log(tests+' suites, '+total+' rows, '+faults+' negative tests')
}
