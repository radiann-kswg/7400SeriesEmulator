import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {validateManifest,validateCPU,registers,phaseInputs,inputCycle,runCPU} from '../phase.mjs'
import {runBench} from '../bench.mjs'

function json(dir,file) {
  try {
    const value=JSON.parse(readFileSync(join(dir,file),'utf8'))
    if (value && typeof value==='object' && !Array.isArray(value)) return value
  } catch (e) {
    if (e.code==='ENOENT') throw Error(file+'　ファイルがありません')
  }
  throw Error(file+'　JSON オブジェクトを確認してください')
}

function jsonDefinition(definition) {
  const {program,tests}=definition
  if (!Array.isArray(program.stimulus) || program.stimulus.length>128)
    throw Error('program/demo.json　stimulus')
  const events=program.stimulus.flatMap((row,i)=>{
    if (!row || Object.keys(row).length!==2 || !Object.hasOwn(row,'IN') || !Object.hasOwn(row,'RST'))
      throw Error('program/demo.json　stimulus '+i)
    return inputCycle(row.IN,row.RST)
  })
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
  for (const {folder,manifest:{id,name,tests,format}} of entries.values()) {
    if (id!==folder) throw Error('manifest.json　ディレクトリ名と id が不一致 '+id)
    list.push({id,name,tests,format})
  }
  async function open(id,test) {
    if (!entries.has(id)) throw Error('未登録の CPU '+id)
    const {dir,manifest}=entries.get(id)
    const definition={manifest:structuredClone(manifest),isa:json(dir,'isa.json'),
      program:json(dir,'program/demo.json'),tests:json(dir,'tests/demo.json')}
    if (manifest.format==='bench') {
      const {benchDefinition}=await import('./boards.mjs')
      return benchDefinition(definition,test??manifest.tests[0])
    }
    if (test!==undefined && test!==definition.tests.id) throw Error('未登録の試験 '+test)
    let cpu
    if (manifest.circuit==='trainers.mjs#td4') {
      const {td4Definition}=await import('./td4/index.mjs')
      cpu=td4Definition({...definition,circuit:json(dir,'circuit/taps.json')})
    } else if (manifest.circuit===undefined) cpu=jsonDefinition(definition)
    else if (manifest.circuit==='logic') {
      const circuit=json(dir,'circuit/taps.json')
      const {parts,probes}=json(dir,'circuit/logic.json')
      if (!Array.isArray(parts) || !parts.length || parts.some(p=>!p?.out || !Array.isArray(p.in)) || !probes)
        throw Error('circuit/logic.json　parts / probes')
      const taps={}
      for (const field of registers) {
        const nets=circuit.fields?.[field]
        if (!Array.isArray(nets)) throw Error('circuit/taps.json　fields '+field)
        nets.forEach((net,i)=>{taps[field+i]=net})
      }
      cpu={...jsonDefinition(definition),circuit,parts,probes,taps}
    } else throw Error('manifest.json　未対応の回路')
    validateCPU(cpu)
    return cpu
  }
  return {list,open}
}

export function verifyCPU(cpu,negative=false) {
  const {manifest:{id,revision,source},tests}=cpu
  const wave=cpu.manifest.format==='bench'?runBench(cpu,negative):runCPU(cpu,cpu.events,true)
  if (!wave.comparison) throw Error(id+' 未整定　行 '+(wave.time+1))
  const report={id,revision,source,test:tests.id,comparison:wave.comparison}
  if (wave.negative) return {...report,negative:wave.negative}
  if (!negative) return report
  const copy=structuredClone(cpu), fault=tests.negative
  if (copy.circuit) {
    const part=copy.parts.find(p=>p.out===fault.net)
    part.in[0]=fault.drive
  } else {
    copy.program.rom[fault.address]=fault.word
  }
  try {
    const trace=runCPU(copy,copy.events,true)
    if (!trace.comparison) throw Error(id+' 負例が未整定　行 '+(trace.time+1))
  } catch (e) {
    if (!e.mismatch) throw e
    if (Object.entries(e.mismatch).some(([k,v])=>fault[k]!==v)) throw Error('負例の検出位置または値が不一致　'+e.message)
    return {...report,negative:e.mismatch}
  }
  throw Error(id+' 負例を未検出')
}
