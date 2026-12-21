import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import packages from './packages.json' with {type:'json'}
import { behavior } from './behavior.mjs'

export const json = path => JSON.parse(readFileSync(new URL('../'+path+'.json',import.meta.url),'utf8'))

function definition(id) {
  assert.ok(Object.hasOwn(packages,id),'Unsupported package '+id)
  return packages[id]
}

// Numbers are physical pins. Strings are local wires, scoped to one IC.
export function gatesFor(id,ref,pins) {
  const {gates,ports}=definition(id)
  const size=ports.split(' ').length
  const net=n=>{
    if (typeof n==='string' && /^[A-Z][A-Z0-9]*$/.test(n)) return ref+'_internal_'+n
    assert.ok(Number.isInteger(n) && n>0 && n<=size && Object.hasOwn(pins,n),ref+' '+id+' pin '+n)
    return pins[n]==='NC' ? ref+'_NC_'+n : pins[n]
  }
  return gates.map(([model,...wires],i)=>{
    assert.equal(behavior.get(model)?.arity,wires.length-1,ref+' '+id+' gate '+i)
    const out=net(wires.pop())
    return {ref:ref+'G'+i,model,in:wires.map(net),out}
  })
}

export function verifyPins(id,spec,crosscheck=false) {
  const model=definition(id), names=model.ports.split(' ')
  const path=crosscheck?model.crosscheck:model.pinspec
  const aliases=crosscheck?model.aliases:{}
  assert.equal(spec.part,id,path+' part')
  assert.equal(spec.source?.doc_id,crosscheck?model.crosscheckDoc:model.doc,path+' doc_id')
  if (!crosscheck) {
    assert.equal(spec.source.revision,model.revision,path+' revision')
    if (model.deviceSource==='file')
      assert.equal(spec.source.file?.split('/').at(-1),model.device+'.pdf',path+' device')
    if (model.deviceSource==='device' || spec.source.device!==undefined)
      assert.equal(spec.source.device,model.device,path+' device')
  }
  assert.ok(spec.source.confidence>=85,path+' confidence < 85%')
  assert.equal(spec.package_pins,names.length,path+' package')
  assert.equal(Object.keys(spec.pins).length,names.length,path+' pin count')
  const directions=new Map()
  function use(n,dir) {
    if (typeof n!=='number') return
    assert.ok(Number.isInteger(n) && n>0 && n<=names.length,id+' pin '+n)
    if (dir==='input' && directions.get(n)==='input') return
    assert.ok(!directions.has(n),id+' conflicting pin '+n)
    directions.set(n,dir)
  }
  for (const [op,...wires] of model.gates) {
    use(wires.pop(),op==='TRI'?'tri_state':'output')
    for (const pin of wires) use(pin,'input')
  }
  for (const [i,name] of names.entries()) {
    const pin=i+1, msg=path+' pin '+pin
    const dir=['GND','VSS'].includes(name)?'ground':['VCC','VDD'].includes(name)?'power':directions.get(pin)
    if (dir==='ground' || dir==='power') assert.ok(!directions.has(pin),msg+' supply used as signal')
    assert.ok(dir,msg+' unassigned')
    assert.equal(spec.pins[pin]?.name,aliases[name]??name,msg+' name')
    assert.equal(spec.pins[pin].dir,dir,msg+' direction')
    assert.deepEqual(spec.pins[pin].attr??[],model.attributes?.[pin]??[],msg+' attributes')
  }
}

export function checkedPackage(id) {
  const model=definition(id), spec=json(model.pinspec)
  verifyPins(id,spec)
  if (model.crosscheck) verifyPins(id,json(model.crosscheck),true)
  return {...model,spec}
}

export function quadPins(id) {
  const {spec}=checkedPackage(id)
  const pins={}
  for (const [pin,{name,dir}] of Object.entries(spec.pins)) {
    const ch=Number(name.match(/[1-4]/)?.[0])-1
    pins[pin]=dir==='ground'?'GND':dir==='power'?'VCC':dir==='output'?'Y'+ch:'I'+(2*ch+Number(name.includes('B')))
  }
  return pins
}
