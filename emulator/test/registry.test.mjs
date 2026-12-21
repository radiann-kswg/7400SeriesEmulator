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

test('two CPUs with different opcode assignments switch without sharing state or expected values',async()=>{
  const registry=cpuRegistry()
  const td=await registry.open('td4')
  const edited=programWave(td,programWave(td),{index:8,patch:{IN:5}})
  assert.equal(edited.frames.at(-1).data.OUT,5)
  const mini=await registry.open('mini4')
  const demo=programWave(mini)
  assert.equal(demo.id,'mini4')
  assert.equal(demo.origin,'命令モデル')
  assert.deepEqual(demo.comparison,{rows:16,columns:17})
  assert.deepEqual(demo.frames.filter(f=>f.values.CLK).map(f=>f.data.PC),[0,1,2,3,4,5,7,7])
  assert.equal(demo.frames[6].instruction.taken,false)
  assert.equal(demo.frames[12].instruction.taken,true)
  assert.equal(demo.frames.at(-1).data.OUT,6)
  assert.equal(programWave(mini,demo,{index:8,patch:{IN:4}}).frames.at(-1).data.OUT,4)
  assert.throws(()=>programWave(mini,edited,{extend:true}),/履歴/)
  const back=programWave(await registry.open('td4'))
  assert.equal(back.frames.at(-1).data.OUT,9)
  assert.equal(back.origin,'回路')
  assert.equal(back.comparison.rows,32)
  mini.expected[5].CF0=0
  assert.throws(()=>programWave(mini),/行 6 CF0.*期待 0.*実際 1/)
})
