import {simulate} from './engine.mjs'

const registers=['PC','A','B','OUT','CF']
const probeWidths={word:8,source:4,sum:4,carry:1}

function mnemonic({to,from,when}) {
  if (to==='PC') return when==='CF=0'?'JNC {imm}':'JMP {imm}'
  if (to==='OUT') return from==='0'?'OUT {imm}':'OUT '+from
  if (from==='IN') return 'IN '+to
  if (from===to) return 'ADD '+to+', {imm}'
  return 'MOV '+to+', '+(from==='0'?'{imm}':from)
}

export function validateManifest(m) {
  if (m?.version!==1 || m.format!=='add4' || typeof m.id!=='string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(m.id))
    throw Error('manifest.json　version / format / id')
  for (const key of ['name','source','revision'])
    if (typeof m[key]!=='string' || !m[key].trim()) throw Error('manifest.json　'+key)
  if (m.stop!=='end-of-input' || m.verification!=='compare-on-load')
    throw Error('manifest.json　stop / verification')
}

export function validateCPU({manifest:m,isa,program,tests,circuit,parts,taps,inputs,probes}) {
  validateManifest(m)
  if (!Array.isArray(m.tests) || m.tests.length!==1 || m.tests[0]!==tests.id || program.id!==tests.program)
    throw Error('manifest.json　tests')
  if (m.edge!=='rise' || m.clock!=='CLK' || m.reset!=='RST' || m.initial!==0 ||
      !Number.isInteger(m.maxCycles) || m.maxCycles<16 || m.maxCycles>128)
    throw Error('manifest.json　初期値・クロック・上限')
  if (m.blocks?.instruction!=='命令モデル' || m.blocks.physicalPins!=='未対応')
    throw Error('manifest.json　blocks.instruction / physicalPins')
  if (circuit.bitOrder!=='lsb-first') throw Error('circuit/taps.json　bitOrder')
  if (!circuit.fields || !probes) throw Error('circuit/taps.json　fields / probes')
  if (!Array.isArray(program.rom) || program.rom.length!==16 || !program.rom.every(v=>Number.isInteger(v)&&v>=0&&v<256))
    throw Error('program/demo.json　rom')
  const nets=new Set(['VCC','GND',...inputs,...parts.map(p=>p.out)])
  for (const n of Object.keys(circuit.fields))
    if (!registers.includes(n)) throw Error('circuit/taps.json　fields '+n)
  for (const n of Object.keys(probes))
    if (!Object.hasOwn(probeWidths,n)) throw Error('circuit/taps.json　probes '+n)
  const names=[]
  for (const field of [...registers,'ROM','ALU']) {
    if (m.blocks[field]!=='回路') throw Error('manifest.json　未対応の回路 '+field)
    if (field==='ROM' || field==='ALU') continue
    const wires=circuit.fields[field]
    if (wires?.length!==(field==='CF'?1:4)) throw Error('circuit/taps.json　幅 '+field)
    for (const [i,net] of wires.entries()) {
      const name=field+i
      if (!nets.has(net) || taps[name]!==net) throw Error('circuit/taps.json　回路未定義 '+name)
      names.push(name)
    }
  }
  for (const [key,width] of Object.entries(probeWidths))
    if (probes[key]?.length!==width || probes[key].some(n=>!nets.has(n))) throw Error('circuit/taps.json　'+key)
  if (tests.rows!==32 || !Array.isArray(tests.outputs) || names.length!==Object.keys(taps).length || names.length!==tests.outputs.length ||
      names.some((n,i)=>n!==tests.outputs[i]))
    throw Error('tests/demo.json　rows / outputs')
  if (isa.wordBits!==8 || isa.addressBits!==4 || isa.addressUnit!=='byte' || isa.instructionBytes!==1 ||
      ['PC','A','B','OUT','IN','CF'].some(n=>isa.widths?.[n]!== (n==='CF'?1:4)))
    throw Error('isa.json　信号幅')
  const decoder=new Map()
  if (!Array.isArray(isa.instructions)) throw Error('isa.json　instructions')
  for (const entry of isa.instructions) {
    if (!entry) throw Error('isa.json　instructions')
    if (decoder.has(entry.op)) throw Error('isa.json　復号条件の重複 '+entry.op)
    const branch=entry.op===14?'CF=0':entry.op===15?'always':undefined
    if (!Number.isInteger(entry.op) || entry.op<0 || entry.op>15 || [8,10,12,13].includes(entry.op) ||
        !['0','A','B','IN'].includes(entry.from) || !['A','B','OUT','PC'].includes(entry.to) ||
        entry.text!==mnemonic(entry) || entry.when!==branch || (entry.to==='PC')!==Boolean(branch))
      throw Error('isa.json　instructions '+entry.op)
    decoder.set(entry.op,entry)
  }
  if (decoder.size!==12) throw Error('isa.json　instructions 不足')
  return decoder
}

function read(values,nets) {
  let word=0
  for (const [i,n] of nets.entries()) {
    if (![0,1].includes(values[n])) throw Error('TD4 回路未定義または値が不明です　'+n)
    word+=values[n]<<i
  }
  return word
}

// Decode the word actually present before the edge. Only the circuit writes state.
function instruction(decoder,low,high) {
  const before=low.data, after=high.data
  const span={first:low.time+1,last:high.time+1,before,after}
  if (low.values.RST) return {...span,text:'RESET',word:null}
  const word=before.word, imm=word&15, entry=decoder.get(word>>4)
  if (!entry || (entry.imm!==undefined && imm!==entry.imm))
    throw Error('isa.json　未定義命令 '+word+'　PC '+before.PC)
  const taken=entry.to==='PC' ? entry.when==='always'||before.CF===0 : null
  return {...span,word,text:entry.text.replace('{imm}',imm),taken,when:entry.when??null,from:entry.from,to:entry.to}
}

export function runTD4(cpu,events=cpu.events,verify=false) {
  const decoder=validateCPU(cpu)
  const {parts,inputs,taps,probes}=cpu
  if (!events.length || events.length%2) throw Error('TD4 命令境界に未到達')
  if (events.length>cpu.manifest.maxCycles*2) throw Error('TD4 実行上限')
  for (const [i,row] of events.entries()) {
    if (row.CLK!==i%2 || Object.keys(row).length!==inputs.length ||
        inputs.some(n=>![0,1].includes(row[n]) || (i%2 && n!=='CLK' && events[i-1][n]!==row[n])))
      throw Error('TD4 入力列　行 '+(i+1))
  }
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
  if (verify) result.comparison=compareTD4(cpu,result)
  for (const {time,data} of frames) {
    const v=wave.frames[time].values
    for (const [name,nets] of Object.entries({...cpu.circuit.fields,...probes})) data[name]=read(v,nets)
    data.IN=read(v,['IN0','IN1','IN2','IN3'])
    const entry=decoder.get(data.word>>4)
    if (data.word!==cpu.program.rom[data.PC]) throw Error('program/demo.json　rom['+data.PC+']')
    if (entry && data.source!==(entry.from==='0'?0:data[entry.from])) throw Error('circuit/taps.json　source')
    const sum=data.source+(data.word&15)
    if (data.sum!==(sum&15)) throw Error('circuit/taps.json　sum')
    if (data.carry!==(sum>>4)) throw Error('circuit/taps.json　carry')
  }
  for (let i=0;i<frames.length;i+=2) {
    const op=instruction(decoder,frames[i],frames[i+1])
    frames[i].instruction=frames[i+1].instruction=op
  }
  return result
}

export function compareTD4({tests,expected},wave) {
  if (!tests.rows || !tests.outputs.length || wave.frames.length!==tests.rows || expected.length!==tests.rows)
    throw Error('TD4 試験行数　期待 '+tests.rows+'　実際 '+wave.frames.length)
  for (const [i,f] of wave.frames.entries()) for (const name of tests.outputs) {
    const want=expected[i][name], got=f.values[name]
    if (![0,1].includes(want) || want!==got)
      throw Error('TD4 行 '+(i+1)+' '+name+'　期待 '+want+'　実際 '+got)
  }
  return {rows:tests.rows,columns:tests.outputs.length}
}

// Keep only the prefix before the edit. RST is a one-cycle pulse, IN stays latched.
export function editTD4(cpu,wave,index,{IN=wave.frames[index].data.IN,RST=wave.events[index].RST}) {
  if (wave.events[index].CLK!==0) throw Error('CLK が 0 の列を選んでください')
  if (!Number.isInteger(IN) || IN<0 || IN>15 || ![0,1].includes(RST)) throw Error('IN は 0〜15、RST は 0 または 1')
  const events=wave.events.slice(0,index)
  for (let i=index;i<wave.events.length;i++) {
    events.push({CLK:i%2,RST:i<index+2?RST:0,IN0:IN&1,IN1:IN>>1&1,IN2:IN>>2&1,IN3:IN>>3&1})
  }
  return runTD4(cpu,events)
}

export function extendTD4(cpu,wave) {
  const low={...wave.events.at(-1),CLK:0,RST:0}
  return runTD4(cpu,[...wave.events,low,{...low,CLK:1}])
}
