import assert from 'node:assert/strict'
import { json, quadPins, checkedPackage, gatesFor } from './pins.mjs'
import { simulate } from './engine.mjs'

export function cardFor(id) {
  if (id==='74x00') return {card:id,components:[{ref:'U1',part:id,device:checkedPackage(id).device,pins:quadPins(id)}]}
  if (id==='reg8_574') return json('processor/hw/cards/reg8_574/card')
  if (id==='out') return json('decimalist/hw/cards/out/card')
  throw Error('Unsupported card '+id)
}

function connect(card, inputs) {
  const gates = [], drivers = new Map(), required = new Set(), packages=[]
  const parts = card.components.filter(c=>c.part)
  const expected = {out:['74x173','74x173','74x173','74x02','74x173','74x32'],reg8_574:['74x574'],'74x00':['74x00']}
  assert.deepEqual(parts.map(p=>p.part),expected[card.card],card.card+' unexpected IC list')
  if (card.connector) {
    const expectedPins = card.card==='reg8_574' ?
      'VCC GND CLK OE_n D0 D1 D2 D3 D4 D5 D6 D7 Q0 Q1 Q2 Q3 Q4 Q5 Q6 Q7' :
      'VCC GND CLK OUTLD_n WINH CLR A0_Y A0_X2 A0_X1 A0_X0 A1_Y A1_X2 A1_X1 A1_X0 C O0_Y O0_X2 O0_X1 O0_X0 O1_Y O1_X2 O1_X1 O1_X0 O_C VALID SH0_n SH1_n GND GND VCC'
    assert.equal(card.connector.ref,'J1')
    assert.deepEqual(card.connector.signals,expectedPins.split(' '),card.card+' J1 pin mismatch')
  } else assert.equal(card.card,'74x00')
  for (const [i,{ref,part,pins,device,nc}] of parts.entries()) {
    assert.equal(ref,'U'+(i+1))
    const model=checkedPackage(part)
    assert.equal(device,model.device,'Unknown device at '+ref+' '+part)
    assert.equal(Object.keys(pins).length,model.spec.package_pins,ref+' pin count')
    for (const [pin,{name,dir}] of Object.entries(model.spec.pins)) {
      const net=pins[pin], key=ref+'.'+pin
      assert.match(net,/^[A-Za-z][A-Za-z0-9_]*$/,key+' invalid net')
      assert.doesNotMatch(net,/^U\d+_(internal|NC)_/,key+' reserved net')
      if (dir==='ground' || dir==='power') {
        assert.equal(net,dir==='ground'?'GND':'VCC',key+' '+dir)
      } else if (dir==='input') {
        assert.notEqual(net,'NC',key+' input NC')
        if ((model.aliases?.[name]??name)==='CLK') assert.equal(net,'CLK',key+' expected CLK')
        required.add(net)
      } else {
        if (net==='NC') {assert.ok(nc?.[pin]?.trim(),key+' missing NC reason'); continue}
        assert.ok(!drivers.has(net) && !inputs.includes(net) && !['VCC','GND'].includes(net),key+' short on '+net)
        drivers.set(net,{pin:key,model:part})
      }
    }
    gates.push(...gatesFor(part,ref,pins))
    packages.push({ref,part,device,pins,reference:model.reference})
  }
  for (const net of required)
    assert.ok(['GND','VCC'].includes(net) || drivers.has(net) || inputs.includes(net),'Floating input '+net)
  for (const [i,net] of (card.connector?.signals??[]).entries())
    assert.ok(['GND','VCC'].includes(net) || inputs.includes(net) || drivers.has(net),'J1.'+(i+1)+' undriven '+net)
  return {gates,drivers,packages}
}

export function traceCard(suite,card,trace=false) {
  assert.equal(card.card,suite.id)
  const {gates,drivers,packages}=connect(card,suite.inputs)
  const events=[], samples=[]
  for (const row of suite.rows) {
    const input=Object.fromEntries(suite.inputs.map(n=>[n,row[n]]))
    // A PIN sample applies data and settles combinational enables before the clock.
    const last=events.at(-1)
    if (last && last.CLK!==input.CLK) events.push({...input,CLK:last.CLK})
    samples.push(events.length)
    events.push(input)
  }
  assert.ok(events.length,'Empty card input')
  Object.assign(events[0],{GND:0,VCC:1})
  const wave=simulate({inputs:[...suite.inputs,'VCC','GND'],parts:gates,events})
  assert.equal(wave.status,'settled',suite.id+' unsettled at input '+wave.time)
  const frames=[], names=[...suite.inputs,...drivers.keys()]
  let previous={}
  for (const [time,row] of suite.rows.entries()) {
    const sample=wave.frames[samples[time]].values
    for (const n of suite.outputs)
      if (row[n]!=='-') assert.equal(sample[n],row[n],suite.id+' row '+time+' '+n+' expected '+row[n]+' got '+sample[n])
    if (trace) {
      const values=Object.fromEntries(names.map(n=>[n,sample[n]]))
      const changes=Object.keys(values).sort().filter(n=>previous[n]!==values[n]).map(net=>({
        net,before:previous[net]??null,after:values[net],drivers:[drivers.get(net)?.pin??'input.'+net],
        model:drivers.get(net)?.model??'input'
      }))
      frames.push({time,values,changes})
      previous=values
    }
  }
  return {status:'settled', granularity:'pin', parts:packages, frames}
}
