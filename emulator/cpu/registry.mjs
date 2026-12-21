import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {validateManifest,validateCPU} from '../td4.mjs'

function json(dir,file) {
  try {
    const value=JSON.parse(readFileSync(join(dir,file),'utf8'))
    if (value && typeof value==='object' && !Array.isArray(value)) return value
  } catch (e) {
    if (e.code==='ENOENT') throw Error(file+'　ファイルがありません')
  }
  throw Error(file+'　JSON オブジェクトを確認してください')
}

// Only fixed JSON paths are read from a registration. Never import a module named by a manifest.
export function cpuRegistry(root=fileURLToPath(new URL('.',import.meta.url))) {
  const entries=new Map()
  for (const d of readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory())) {
    const dir=join(root,d.name)
    const manifest=json(dir,'manifest.json')
    validateManifest(manifest)
    if (entries.has(manifest.id)) throw Error('manifest.json　重複 ID '+manifest.id)
    entries.set(manifest.id,{dir,folder:d.name,manifest})
  }
  const list=[]
  for (const {folder,manifest:{id,name}} of entries.values()) {
    if (id!==folder) throw Error('manifest.json　ディレクトリ名と id が不一致 '+id)
    list.push({id,name})
  }
  async function open(id) {
    if (!entries.has(id)) throw Error('未登録の CPU '+id)
    const {dir,manifest}=entries.get(id)
    const definition={manifest:structuredClone(manifest),isa:json(dir,'isa.json'),
      program:json(dir,'program/demo.json'),tests:json(dir,'tests/demo.json')}
    if (manifest.circuit!=='trainers.mjs#td4') throw Error('manifest.json　未対応の回路')
    const {td4Definition}=await import('./td4/index.mjs')
    const cpu=td4Definition({...definition,circuit:json(dir,'circuit/taps.json')})
    validateCPU(cpu)
    return cpu
  }
  return {list,open}
}
