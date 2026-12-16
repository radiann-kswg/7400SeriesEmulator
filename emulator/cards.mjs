import assert from 'node:assert/strict'
import { json, quadPins } from './pins.mjs'
import { Circuit, models, Logic } from '../structures/js/index.mjs'

const devices = new Map([
  ['74x00','SN74HC00N'], ['74x574','SN74ABT574A'],
  ['74x173','TC74HC173AP（東芝の資料で照合。実型番は未決で、上流の cell と同じ扱い）'],
  ['74x02','SN74HC02N'], ['74x32','SN74HC32N']
])

export function cardFor(id) {
  if (id==='74x00') return {card:id,components:[{ref:'U1',part:id,device:devices.get(id),pins:quadPins(id)}]}
  if (id==='reg8_574') return json('processor/hw/cards/reg8_574/card')
  if (id==='out') return json('decimalist/hw/cards/out/card')
  throw Error('Unsupported card '+id)
}

function connect(card, inputs) {
  const circuit = new Circuit(), drivers = new Map(), required = new Set()
  const parts = card.components.filter(c=>c.part)
  const expected = {out:['74x173','74x173','74x173','74x02','74x173','74x32'],reg8_574:['74x574'],'74x00':['74x00']}
  assert.deepEqual(parts.map(p=>p.part),expected[card.card])
  if (card.connector) {
    const expectedPins = card.card==='reg8_574' ?
      'VCC GND CLK OE_n D0 D1 D2 D3 D4 D5 D6 D7 Q0 Q1 Q2 Q3 Q4 Q5 Q6 Q7' :
      'VCC GND CLK OUTLD_n WINH CLR A0_Y A0_X2 A0_X1 A0_X0 A1_Y A1_X2 A1_X1 A1_X0 C O0_Y O0_X2 O0_X1 O0_X0 O1_Y O1_X2 O1_X1 O1_X0 O_C VALID SH0_n SH1_n GND GND VCC'
    assert.equal(card.connector.ref,'J1')
    assert.deepEqual(card.connector.signals,expectedPins.split(' '))
  } else assert.equal(card.card,'74x00')
  for (const [i,{ref,part,pins,device,nc}] of parts.entries()) {
    assert.equal(ref,'U'+(i+1))
    assert.equal(device,devices.get(part),'Unknown device at '+ref)
    const model = models.find(m=>m.id===part)
    const base = card.card==='out' ? 'decimalist/hw/pinspec/' : 'collection/pcb-demo/_carrier/pinspec/'
    const spec = json(base+part)
    assert.equal(spec.part,part)
    assert.ok(spec.source.confidence>=85)
    assert.equal(Object.keys(pins).length,model.ports.length)
    assert.equal(spec.package_pins,model.ports.length)
    const nets = {}
    for (const {pin,name,direction} of model.ports) {
      const net=pins[pin], source=spec.pins[pin]
      assert.match(net,/^[A-Za-z][A-Za-z0-9_]*$/)
      // The LS173 model calls CK "CLK" and declares its TRI gates as output.
      const is173=part==='74x173'
      const alias=is173 ? source.name.replace(/^~\{(.+)\}$/,'$1').replace(/^CK$/,'CLK') : source.name
      assert.equal(alias,name)
      assert.equal(source.dir,is173 && direction==='output'?'tri_state':direction)
      if (direction==='ground' || direction==='power') {
        assert.equal(net,direction==='ground'?'GND':'VCC')
        continue
      }
      if (direction==='input') {
        assert.notEqual(net,'NC')
        required.add(net)
      } else {
        if (net==='NC') {assert.ok(nc?.[pin]); continue}
        assert.ok(!drivers.has(net) && !inputs.includes(net) && !['VCC','GND'].includes(net),'Short on '+net)
        drivers.set(net,{pin:ref+'.'+pin,model:part})
      }
      nets[pin]=net
    }
    circuit.add(ref,part,nets)
  }
  for (const net of required) {
    if (net==='GND' || net==='VCC') circuit.drive(net,Number(net==='VCC'))
    else assert.ok(drivers.has(net) || inputs.includes(net),'Floating input '+net)
  }
  return {circuit,drivers,parts}
}

export function traceCard(suite,card,trace=false) {
  assert.equal(card.card,suite.id)
  const {circuit,drivers,parts}=connect(card,suite.inputs)
  const frames=[]
  let previous={}
  for (const [time,row] of suite.rows.entries()) {
    const values={}
    for (const n of suite.inputs) {
      circuit.drive(n,row[n])
      values[n]=row[n]
    }
    circuit.step()
    for (const [n] of drivers) {
      const raw=circuit.read(n)
      values[n]=raw===Logic.X?'X':raw===Logic.Z?'Z':raw
    }
    for (const n of suite.outputs)
      if (row[n]!=='-') assert.equal(values[n],row[n],suite.id+' row '+time+' '+n+' expected '+row[n]+' got '+values[n])
    if (trace) {
      const changes=Object.keys(values).sort().filter(n=>previous[n]!==values[n]).map(net=>({
        net,before:previous[net]??null,after:values[net],drivers:[drivers.get(net)?.pin??'input.'+net],
        model:drivers.get(net)?.model??'input'
      }))
      frames.push({time,values,changes})
      previous=values
    }
  }
  return {status:'settled', granularity:'pin', parts:parts.map(({ref,part,device,pins})=>({
    ref,part,device,pins,reference:models.find(m=>m.id===part).reference
  })),frames}
}
