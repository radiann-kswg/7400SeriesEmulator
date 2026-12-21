import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {validateManifest,validateCPU,registers,phaseInputs,inputCycle} from '../phase.mjs'

function json(dir,file) {
  try {
    const value=JSON.parse(readFileSync(join(dir,file),'utf8'))
    if (value && typeof value==='object' && !Array.isArray(value)) return value
  } catch (e) {
    if (e.code==='ENOENT') throw Error(file+'　ファイルがありません')
  }
  throw Error(file+'　JSON オブジェクトを確認してください')
}

function modelDefinition(definition) {
  const {program,tests}=definition
  if (!Array.isArray(program.stimulus) || program.stimulus.length>128)
    throw Error('program/demo.json　stimulus')
  const events=program.stimulus.flatMap(row=>inputCycle(row?.IN,row?.RST))
  if (!Array.isArray(tests.fields) || tests.fields.length!==registers.length ||
      registers.some((key,i)=>key!==tests.fields[i]) || !Array.isArray(tests.expected))
    throw Error('tests/demo.json　fields / expected')
  const expected=tests.expected.map((tuple,i)=>{
    if (!Array.isArray(tuple) || tuple.length!==registers.length) throw Error('tests/demo.json　expected 行 '+(i+1))
    const row={}
    registers.forEach((key,j)=>{
      const width=key==='CF'?1:4, value=tuple[j]
      if (!Number.isInteger(value) || value<0 || value>=2**width)
        throw Error('tests/demo.json　expected 行 '+(i+1)+' '+key)
      for (let bit=0;bit<width;bit++) row[key+bit]=value>>bit&1
    })
    return row
  })
  return {...definition,inputs:[...phaseInputs],events,expected}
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
    let cpu
    if (manifest.circuit==='trainers.mjs#td4') {
      const {td4Definition}=await import('./td4/index.mjs')
      cpu=td4Definition({...definition,circuit:json(dir,'circuit/taps.json')})
    } else if (manifest.circuit===undefined) cpu=modelDefinition(definition)
    else throw Error('manifest.json　未対応の回路')
    validateCPU(cpu)
    return cpu
  }
  return {list,open}
}
