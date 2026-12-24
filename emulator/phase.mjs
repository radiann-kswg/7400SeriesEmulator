import {simulate} from './engine.mjs'

export const registers=['PC','A','B','OUT','CF']
export const phaseInputs=['CLK','RST','IN0','IN1','IN2','IN3']
const outputNames=registers.flatMap(key=>Array.from({length:key==='CF'?1:4},(_,i)=>key+i))
const sameList=(a,b)=>Array.isArray(a) && a.length===b.length && b.every((n,i)=>a[i]===n)

export function inputCycle(IN,RST) {
  if (!Number.isInteger(IN) || IN<0 || IN>15 || ![0,1].includes(RST)) throw Error('program/demo.json　IN は 0〜15、RST は 0 または 1')
  return [0,1].map(CLK=>({CLK,RST,IN0:IN&1,IN1:IN>>1&1,IN2:IN>>2&1,IN3:IN>>3&1}))
}
const probeWidths={word:8,source:4,sum:4,carry:1}

function mnemonic({to,from,when}) {
  if (to==='PC') return when==='CF=0'?'JNC {imm}':'JMP {imm}'
  if (to==='OUT') return from==='0'?'OUT {imm}':'OUT '+from
  if (from==='IN') return 'IN '+to
  if (from===to) return 'ADD '+to+', {imm}'
  return 'MOV '+to+', '+(from==='0'?'{imm}':from)
}

export function validateManifest(m) {
  if (m?.version!==1 || !['add4','bench'].includes(m.format) || typeof m.id!=='string' ||
      !/^[a-z0-9][a-z0-9_-]{0,31}$/.test(m.id) || (m.format==='add4' && !/^[a-z]/.test(m.id)))
    throw Error('manifest.json　version / format / id')
  for (const key of ['name','source','revision'])
    if (typeof m[key]!=='string' || !m[key].trim()) throw Error('manifest.json　'+key)
  if (m.stop!=='end-of-input' || m.verification!=='compare-on-load')
    throw Error('manifest.json　stop / verification')
}

function probePath(manifest,key) {
  const file=manifest.circuit==='logic'?'circuit/logic.json':'circuit/taps.json'
  return file+'　probes.'+key
}

function validateWiring({manifest,circuit,parts,taps,inputs,probes}) {
  if (circuit.bitOrder!=='lsb-first') throw Error('circuit/taps.json　bitOrder')
  if (!circuit.fields || !probes) throw Error('circuit/taps.json　fields / probes')
  const nets=new Set(['VCC','GND',...inputs,...parts.map(p=>p.out)])
  for (const n of Object.keys(circuit.fields))
    if (!registers.includes(n)) throw Error('circuit/taps.json　fields '+n)
  for (const n of Object.keys(probes))
    if (!Object.hasOwn(probeWidths,n)) throw Error(probePath(manifest,n))
  if (Object.keys(taps).length!==outputNames.length) throw Error('circuit/taps.json　taps')
  for (const field of registers) {
    const wires=circuit.fields[field]
    if (!Array.isArray(wires) || wires.length!==(field==='CF'?1:4)) throw Error('circuit/taps.json　幅 '+field)
    for (const [i,net] of wires.entries()) {
      const name=field+i
      if (!nets.has(net) || taps[name]!==net) throw Error('circuit/taps.json　回路未定義 '+name)
    }
  }
  for (const [key,width] of Object.entries(probeWidths))
    if (!Array.isArray(probes[key]) || probes[key].length!==width || probes[key].some(n=>!nets.has(n)))
      throw Error(probePath(manifest,key))
}

function validateFault({tests,events,program,circuit,parts}) {
  const f=tests.negative
  const invalid=key=>{throw Error('tests/demo.json　negative.'+key)}
  if (!f || !tests.outputs.includes(f.signal)) invalid('signal')
  if (!Number.isInteger(f.row) || f.row<1 || f.row>events.length ||
      (tests.sample==='rising edges only' && f.row%2)) invalid('row')
  if (![0,1].includes(f.expected)) invalid('expected')
  if (![0,1,'X','Z'].includes(f.actual) || f.actual===f.expected) invalid('actual')
  if (circuit) {
    if (!parts.some(p=>p.out===f.net && p.in.length)) invalid('net')
    if (!['GND','VCC'].includes(f.drive)) invalid('drive')
  } else {
    if (!Number.isInteger(f.address) || f.address<0 || f.address>=program.rom.length) invalid('address')
    if (!Number.isInteger(f.word) || f.word<0 || f.word>255) invalid('word')
  }
}

export function validateCPU(cpu) {
  const {manifest:m,isa,program,tests,inputs,events,circuit}=cpu
  validateManifest(m)
  if (!Array.isArray(m.tests) || m.tests.length!==1 || m.tests[0]!==tests.id || program.id!==tests.program ||
      typeof tests.id!=='string' || !tests.id || typeof program.id!=='string' || !program.id)
    throw Error('manifest.json　tests')
  if (m.edge!=='rise' || m.clock!=='CLK' || m.reset!=='RST' || m.initial!==0 ||
      !Number.isInteger(m.maxCycles) || m.maxCycles<1 || m.maxCycles>128)
    throw Error('manifest.json　初期値・クロック・上限')
  if (m.blocks?.instruction!=='命令モデル' || m.blocks.physicalPins!=='未対応')
    throw Error('manifest.json　blocks.instruction / physicalPins')
  if (!!m.circuit!==!!circuit) throw Error('manifest.json　circuit')
  for (const field of [...registers,'ROM','ALU'])
    if (m.blocks[field]!== (circuit?'回路':'命令モデル')) throw Error('manifest.json　未対応の回路 '+field)
  if (circuit) validateWiring(cpu)
  if (!Array.isArray(program.rom) || program.rom.length!==16 || !program.rom.every(v=>Number.isInteger(v)&&v>=0&&v<256))
    throw Error('program/demo.json　rom')
  if (!sameList(inputs,phaseInputs) || !events.length || events.length%2 || events.length>m.maxCycles*2)
    throw Error('program/demo.json　stimulus / 実行上限')
  if (!['rising edges only','both clock levels after settling'].includes(tests.sample))
    throw Error('tests/demo.json　sample')
  if (tests.rows!==(tests.sample==='rising edges only'?events.length/2:events.length) || !sameList(tests.outputs,outputNames))
    throw Error('tests/demo.json　rows / outputs')
  validateFault(cpu)
  if (!Array.isArray(cpu.expected) || tests.rows!==cpu.expected.length ||
      cpu.expected.some(row=>!row || Object.keys(row).length!==outputNames.length || outputNames.some(n=>![0,1].includes(row[n]))))
    throw Error('tests/demo.json　expected')
  if (!sameList(isa.phases,['CLK=0 before','CLK=1 after']) || isa.undefined!=='stop' ||
      isa.flags?.CF!=='carry from source + imm on each rising edge')
    throw Error('isa.json　phases / flags / undefined')
  if (!Array.isArray(isa.sources) || !isa.sources.length || isa.sources.some(s=>!s?.title) || !Array.isArray(isa.assumptions))
    throw Error('isa.json　sources / assumptions')
  if (isa.wordBits!==8 || isa.addressBits!==4 || isa.addressUnit!=='byte' || isa.instructionBytes!==1 ||
      Object.keys(isa.widths??{}).length!==6 ||
      ['PC','A','B','OUT','IN','CF'].some(n=>isa.widths?.[n]!== (n==='CF'?1:4)))
    throw Error('isa.json　信号幅')
  const decoder=new Map()
  if (!Array.isArray(isa.instructions) || !isa.instructions.length) throw Error('isa.json　instructions')
  for (const entry of isa.instructions) {
    if (!entry) throw Error('isa.json　instructions')
    if (decoder.has(entry.op)) throw Error('isa.json　復号条件の重複 '+entry.op)
    const branch=entry.to==='PC'
    const immediate=entry.from==='0' || entry.from===entry.to
    if (!Number.isInteger(entry.op) || entry.op<0 || entry.op>15 ||
        !['0','A','B','IN'].includes(entry.from) || !['A','B','OUT','PC'].includes(entry.to) ||
        entry.text!==mnemonic(entry) || entry.imm!==(immediate?undefined:0) ||
        (branch ? entry.from!=='0' || !['CF=0','always'].includes(entry.when) : entry.when!==undefined))
      throw Error('isa.json　instructions '+entry.op)
    decoder.set(entry.op,entry)
  }
  for (const [pc,word] of program.rom.entries()) {
    const entry=decoder.get(word>>4)
    if (!entry || (entry.imm!==undefined && entry.imm!==(word&15)))
      throw Error('isa.json　未定義命令 '+word+'　PC '+pc)
  }
  return decoder
}

function read(values,nets) {
  let word=0
  for (const [i,n] of nets.entries()) {
    if (![0,1].includes(values[n])) throw Error('CPU 回路未定義または値が不明です　'+n)
    word+=values[n]<<i
  }
  return word
}

const reset={PC:0,A:0,B:0,OUT:0,CF:0}
function nextState({PC,A,B,OUT,CF,sum,carry},entry) {
  const next={PC:(PC+1)&15,A,B,OUT,CF:carry}
  if (entry.when!=='CF=0' || CF===0) next[entry.to]=sum
  return next
}

// Decode the word actually present before the edge. Only the circuit writes state.
function instruction(decoder,low,high,verify) {
  const before=low.data, after=high.data
  const span={first:low.time+1,last:high.time+1,before,after}
  const word=before.word, imm=word&15, entry=decoder.get(word>>4)
  if (!entry || (entry.imm!==undefined && imm!==entry.imm))
    throw Error('isa.json　未定義命令 '+word+'　PC '+before.PC)
  const expected=low.values.RST?reset:nextState(before,entry)
  for (const key of registers) {
    // Raw fault traces retain the observed carry so callers can inspect the next branch.
    if (!verify && key==='CF') continue
    if (after[key]!==expected[key])
      throw Error('isa.json　'+key+' が不一致　行 '+span.last+'　期待 '+expected[key]+'　実際 '+after[key])
  }
  if (low.values.RST) return {...span,text:'RESET',word:null}
  const taken=entry.to==='PC' ? entry.when==='always'||before.CF===0 : null
  return {...span,word,text:entry.text.replace('{imm}',imm),taken,when:entry.when??null,from:entry.from,to:entry.to}
}

// ROM の全番地の命令文。実行しなかった番地も一覧に出すため。
export function listing(cpu) {
  const decoder=validateCPU(cpu)
  return cpu.program.rom.map((word,PC)=>({PC,text:decoder.get(word>>4).text.replace('{imm}',word&15)}))
}

function modelFrames(cpu,events,decoder) {
  let state=reset
  function observe(row) {
    const word=cpu.program.rom[state.PC], entry=decoder.get(word>>4)
    const IN=read(row,phaseInputs.slice(2))
    const source=entry.from==='0'?0:entry.from==='IN'?IN:state[entry.from]
    const sum=source+(word&15)
    return {...state,IN,word,source,sum:sum&15,carry:sum>>4}
  }
  const frames=[]
  for (const [time,row] of events.entries()) {
    if (row.CLK) {
      const before=frames.at(-1).data, entry=decoder.get(before.word>>4)
      state=row.RST?reset:nextState(before,entry)
    }
    const values={...row}
    for (const name of outputNames) values[name]=(state[name.slice(0,-1)]>>Number(name.at(-1)))&1
    frames.push({time,values,data:observe(row)})
  }
  return {status:'settled',granularity:'phase',inputs:cpu.inputs,events,frames}
}

function circuitFrames(cpu,events,decoder,verify) {
  const {parts,inputs,taps,probes}=cpu
  const rows=events.map((e,i)=>i===0?{...e,VCC:1,GND:0}:e)
  const wave=simulate({parts,inputs:[...inputs,'VCC','GND'],events:rows})
  if (wave.status==='unsettled')
    return {...wave,granularity:'logic',inputs,events:events.slice(0,wave.time+1)}
  const frames=wave.frames.map(({time,values:v})=>{
    const values={...events[time]}
    for (const [key,n] of Object.entries(taps)) values[key]=v[n]
    return {time,values,data:{}}
  })
  // Compare bits first, so X and Z retain their row and output names.
  const result={status:wave.status,granularity:'phase',inputs,events,frames}
  if (verify) result.comparison=compareCPU(cpu,result)
  for (const {time,data} of frames) {
    const v=wave.frames[time].values
    for (const [name,nets] of Object.entries({...cpu.circuit.fields,...probes})) data[name]=read(v,nets)
    data.IN=read(v,['IN0','IN1','IN2','IN3'])
    const entry=decoder.get(data.word>>4)
    if (data.word!==cpu.program.rom[data.PC]) throw Error('program/demo.json　rom['+data.PC+']')
    if (entry && data.source!==(entry.from==='0'?0:data[entry.from])) throw Error(probePath(cpu.manifest,'source'))
    const sum=data.source+(data.word&15)
    if (data.sum!==(sum&15)) throw Error(probePath(cpu.manifest,'sum'))
    if (data.carry!==(sum>>4)) throw Error(probePath(cpu.manifest,'carry'))
  }
  return result
}

export function runCPU(cpu,events=cpu.events,verify=false) {
  const decoder=validateCPU(cpu)
  const {inputs}=cpu
  if (!events.length || events.length%2) throw Error('CPU 命令境界に未到達')
  if (events.length>cpu.manifest.maxCycles*2) throw Error('CPU 実行上限')
  for (const [i,row] of events.entries()) {
    if (row.CLK!==i%2 || Object.keys(row).length!==inputs.length ||
        inputs.some(n=>![0,1].includes(row[n]) || (i%2 && n!=='CLK' && events[i-1][n]!==row[n])))
      throw Error('CPU 入力列　行 '+(i+1))
  }
  const result=cpu.circuit ? circuitFrames(cpu,events,decoder,verify) : modelFrames(cpu,events,decoder)
  if (result.status!=='settled') return result
  if (verify && !result.comparison) result.comparison=compareCPU(cpu,result)
  const {frames}=result
  for (let i=0;i<frames.length;i+=2) {
    const op=instruction(decoder,frames[i],frames[i+1],verify)
    frames[i].instruction=frames[i+1].instruction=op
  }
  return result
}

export function compareCPU({tests,expected},wave) {
  const partial=tests.sample==='rising edges only'
  const rows=partial?wave.frames.filter((_,i)=>i%2):wave.frames
  if (wave.status!=='settled' || !tests.rows || !sameList(tests.outputs,outputNames) ||
      wave.frames.length!==tests.rows*(partial?2:1) || expected.length!==tests.rows)
    throw Error('CPU 試験行数　期待 '+tests.rows+'　実際 '+wave.frames.length)
  for (const [i,f] of rows.entries()) for (const name of tests.outputs) {
    const want=expected[i][name], got=f.values[name]
    if (![0,1].includes(want) || want!==got) {
      const row=partial?2*i+2:i+1
      const error=Error('CPU 行 '+row+' '+name+'　期待 '+want+'　実際 '+got)
      error.mismatch={row,signal:name,expected:want,actual:got}
      throw error
    }
  }
  return {rows:tests.rows,columns:tests.outputs.length,...(partial?{partial:true}:{})}
}

// Keep only the prefix before the edit. RST is a one-cycle pulse, IN stays latched.
export function editCPU(cpu,wave,index,{IN=wave.frames[index].data.IN,RST=wave.events[index].RST}) {
  if (wave.events[index].CLK!==0) throw Error('CLK が 0 の列を選んでください')
  const events=wave.events.slice(0,index)
  for (let i=index;i<wave.events.length;i+=2) events.push(...inputCycle(IN,i===index?RST:0))
  return runCPU(cpu,events)
}

export function extendCPU(cpu,wave) {
  const low={...wave.events.at(-1),CLK:0,RST:0}
  return runCPU(cpu,[...wave.events,low,{...low,CLK:1}])
}

export function verifyAdd4Fault(cpu) {
  const {manifest:{id},tests}=cpu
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
    return e.mismatch
  }
  throw Error(id+' 負例を未検出')
}
