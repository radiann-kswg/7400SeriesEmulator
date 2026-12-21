import assert from 'node:assert/strict'
import { Circuit, models, Logic } from '../structures/js/index.mjs'
import { checkedPackage } from './pins.mjs'

// Comparison only. The simulator and UI do not call the Structures evaluator.
export function comparePins(suite,{frames,parts}) {
  assert.ok(suite.rows.length && suite.inputs.length && suite.outputs.length && parts.length,'Empty pin comparison')
  const observed=new Set([...suite.inputs,...suite.outputs])
  const circuit=new Circuit(), constants=new Set()
  for (const {ref,part,pins} of parts) {
    const {spec,aliases}=checkedPackage(part)
    const model=models.find(m=>m.id===part)
    assert.equal(model?.ports.length,spec.package_pins,part+' Structures ports')
    const nets={}
    for (const {pin,name,direction} of model.ports) {
      const source=spec.pins[pin], net=pins[pin]
      assert.equal(aliases?.[source.name]??source.name,name,ref+'.'+pin+' name')
      // Structures labels the LS173 tri-state ports as outputs.
      assert.equal(source.dir,part==='74x173' && direction==='output'?'tri_state':direction,ref+'.'+pin+' direction')
      if (direction==='ground' || direction==='power' || net==='NC') continue
      if (net==='GND' || net==='VCC') constants.add(net)
      else observed.add(net)
      nets[pin]=net
    }
    circuit.add(ref,part,nets)
  }
  for (const n of constants) circuit.drive(n,Number(n==='VCC'))
  assert.equal(frames.length,suite.rows.length)
  for (const [i,row] of suite.rows.entries()) {
    for (const n of suite.inputs) circuit.drive(n,row[n])
    circuit.step()
    for (const net of observed) {
      assert.ok(Object.hasOwn(frames[i].values,net),suite.id+' Structures row '+i+' '+net+' missing')
      const actual=frames[i].values[net]
      const v=circuit.read(net), expected=v===Logic.X?'X':v===Logic.Z?'Z':v
      assert.equal(actual,expected,suite.id+' Structures row '+i+' '+net+' expected '+expected+' got '+actual)
    }
  }
}
