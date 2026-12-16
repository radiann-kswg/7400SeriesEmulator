import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
export const json = path => JSON.parse(readFileSync(new URL('../'+path+'.json',import.meta.url),'utf8'))

export function quadPins(id) {
  const xor = id==='4030'
  const spec = json((xor ? 'series4000':'collection')+'/pcb-demo/_carrier/pinspec/'+id)
  assert.equal(spec.part,id)
  assert.equal(spec.package_pins,14)
  assert.ok(spec.source.confidence>=85)
  const names = xor ? 'A1 B1 X1 X2 B2 A2 VSS A3 B3 X3 X4 B4 A4 VDD' :
    '1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC'
  const pins = {}
  for (const [i,n] of names.split(' ').entries()) {
    const {name,dir} = spec.pins[i+1]
    assert.equal(name,n,id+' pin '+(i+1))
    const ch = Number(name.match(/[1-4]/)?.[0])-1
    const kind = i===6?'ground':i===13?'power':/[YX]/.test(name)?'output':'input'
    assert.equal(dir,kind)
    pins[i+1] = kind==='ground'?'GND':kind==='power'?'VCC':kind==='output'?'Y'+ch:'I'+(2*ch+Number(name.includes('B')))
  }
  return pins
}
