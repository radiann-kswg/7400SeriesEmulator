import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {cpuRegistry} from '../cpu/registry.mjs'
import {programWave} from '../ui/processor.mjs'

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'cpu-register-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return {root,write(dir,name,value) {
    const path=join(root,dir)
    mkdirSync(path,{recursive:true})
    writeFileSync(join(path,name),JSON.stringify(value))
  }}
}

test('registered CPUs have unique, versioned IDs and start with their own definitions',async t=>{
  const registry=cpuRegistry()
  const first=await registry.open('td4')
  assert.ok(registry.list.some(({id,name})=>id==='td4' && name==='TD4'))
  const {root,write}=fixture(t)
  write('td4','manifest.json',first.manifest)
  write('second','manifest.json',first.manifest)
  assert.throws(()=>cpuRegistry(root),/manifest.json.*重複.*td4/)
  write('second','manifest.json',{...first.manifest,id:'second',version:20})
  assert.throws(()=>cpuRegistry(root),/manifest.json.*version/)
  await assert.rejects(registry.open('../td4'),/未登録/)
  first.isa.instructions.length=0
  first.events[0].RST=0
  const clean=await registry.open('td4')
  assert.equal(programWave(clean).comparison.rows,32)
})
