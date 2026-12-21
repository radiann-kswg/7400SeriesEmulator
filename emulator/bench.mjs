import {sampleCircuit} from './engine.mjs'

export const hex=(v,size=2)=>v.toString(16).toUpperCase().padStart(size,'0')+'h'
const bits=(name,width)=>Array.from({length:width},(_,i)=>name+i)

export function validateBench({isa,tests,ir,inputs,events,expected,taps}) {
  const fields=Object.entries(isa.fields??{}).map(([key,width])=>{
    if (!/^[A-Z][A-Za-z0-9_]*$/.test(key) || !Number.isInteger(width) || width<1 || width>16)
      throw Error('isa.json　fields '+key)
    return [key,bits(key,width)]
  })
  const names=fields.flatMap(([,ns])=>ns)
  if (!names.length || names.length!==tests.outputs.length || names.some((n,i)=>n!==tests.outputs[i] || !taps[n]) ||
      !Array.isArray(isa.panel) || !isa.panel.length || isa.panel.length>8 ||
      !isa.panel.every(k=>typeof k==='string' && Object.hasOwn(isa.fields,k)))
    throw Error('isa.json　観測名または幅')
  const phases=isa.fields.Q?[0,1,3,2]:[0]
  if (!Array.isArray(isa.phases) || isa.phases.length!==phases.length ||
      phases.some((q,i)=>isa.phases[i]!==q)) throw Error('isa.json　位相')
  const table=isa.instructions
  if (!Array.isArray(table) || table.length!==16 || table.some((name,i)=>
      isa.fields.FAULT && ![1,2,3,15].includes(i)?name!==null:
        typeof name!=='string' || !/^[A-Z]+$/.test(name) || table.indexOf(name)!==i))
    throw Error('isa.json　instructions')
  const f=tests.negative
  if (!f || !names.includes(f.signal) || !Number.isInteger(f.row) || f.row<1 || f.row>events.length ||
      ![0,1,'Z'].includes(f.expected) || ![0,1,'Z','X'].includes(f.actual) || f.expected===f.actual)
    throw Error('tests/demo.json　negative')
  const wide=isa.wordBits===24
  if (ir.length!==isa.wordBits || isa.instructionBytes*8!==ir.length || isa.opShift!==(wide?16:12) ||
      isa.addressUnit!==(wide?'byte':'word') || !isa.fields.PC ||
      !Array.isArray(isa.assumptions) || !isa.assumptions.length || !isa.source ||
      !events.length || events.length%2 || events.length!==tests.rows || expected.length!==tests.rows)
    throw Error('isa.json / tests/demo.json　命令幅・復号・行数')
  for (const [i,e] of events.entries()) {
    if (Object.keys(e).length!==inputs.length || e.CLK!==i%2 ||
        inputs.some(n=>![0,1].includes(e[n]) || (i%2 && n!=='CLK' && events[i-1][n]!==e[n])))
      throw Error('CPU 入力列　行 '+(i+1))
  }
  return fields
}

function number(values,nets) {
  if (nets.every(n=>values[n]==='Z')) return 'Z'
  return nets.reduce((v,n,i)=>{
    if (![0,1].includes(values[n])) throw Error('CPU 不明値 '+n)
    return v+(values[n]<<i)
  },0)
}

function observe(cpu,fields,parts) {
  const {events,inputs,tests,expected,ir,taps}=cpu
  const rows=events.map((e,i)=>i?e:{...e,GND:0,VCC:1})
  const frames=[]
  const probes=[...Object.values(taps),...ir]
  for (const nets of sampleCircuit({inputs:[...inputs,'GND','VCC'],events:rows,parts},probes)) {
    const time=frames.length,values={...events[time]}
    for (const signal of tests.outputs) {
      const want=expected[time][signal],actual=nets[taps[signal]]
      if (![0,1,'Z'].includes(want)) throw Error('tests/demo.json　expected '+signal)
      if (want!==actual) {
        const row=time+1
        const error=Error(tests.id+' 行 '+row+' '+signal+'　期待 '+want+'　実際 '+actual)
        error.mismatch={row,signal,expected:want,actual}
        throw error
      }
      values[signal]=actual
    }
    const data=Object.fromEntries(fields.map(([key,ns])=>[key,number(values,ns)]))
    if (inputs.includes('BANK0')) data.BANK=number(values,bits('BANK',4))
    data.word=number(nets,ir)
    frames.push({time,values,data})
  }
  return frames
}

function negative(cpu,fields) {
  const {fault,tests}=cpu
  const bad=cpu.parts.map(g=>g.ref===fault.ref?fault:g)
  try { observe(cpu,fields,bad) }
  catch(e) {
    if (!e.mismatch) throw e
    if (Object.entries(e.mismatch).some(([k,v])=>tests.negative?.[k]!==v))
      throw Error('負例の検出位置または値が不一致　'+e.message)
    return e.mismatch
  }
  throw Error(tests.id+' 負例を未検出')
}

export function decimal(v) {
  const digit=n=>(n&7)+5*(n>>3)
  return String(digit(v>>4))+digit(v&15)
}

function decode(isa,before,after) {
  const {word}=before
  const op=word>>>isa.opShift, name=isa.instructions[op]
  if (isa.fields.FAULT) {
    if (before.HALT) return before.FAULT?'FAULT 保持':'HLT 保持'
    if (after.FAULT) return 'FAULT'
    if (name) return op<=2?name+' '+decimal(word&255):name
  }
  if (!name) throw Error('isa.json　未定義命令 '+word)
  const v1=hex(word>>8&255),v2=hex(word&255)
  if (isa.fields.Q) {
    const fn=word>>8&15
    if (op===15 && fn>=8) return 'HLT'
    if (op===13 || op===14) return name+' '+fn
    if (op===12) return name+' '+(word&15)
    return name+' '+fn.toString(16).toUpperCase()+', '+v2
  }
  if ([0,3,4,5].includes(op)) return name+' '+v1+', '+v2
  if ([6,12].includes(op)) return name+' '+v2
  return op===15?name:name+' '+v1
}

function instructions({isa,rom},frames) {
  const stride=isa.addressUnit==='byte'?isa.instructionBytes:1
  let held=false
  for (let i=0;i<frames.length;) {
    const {values,data:before}=frames[i]
    const running=before.RUN!==0 && !values.RST
    const last=i+(running?isa.phases.length*2:2)
    if (last>frames.length) throw Error('CPU 命令境界に未到達')
    const after=frames[last-1].data
    for (let j=i;j<last;j++) {
      const {data}=frames[j]
      const word=data.BANK===undefined?rom[data.PC/stride]:rom[data.BANK]?.[data.PC]??0
      if (word!==data.word) throw Error('program/demo.json　PC '+data.PC)
      if (isa.fields.Q && data.Q!==isa.phases[Math.ceil((j-i)/2)%isa.phases.length] && running)
        throw Error('isa.json　位相　行 '+(j+1))
    }
    const execute=running && !held && !before.HALT
    const text=values.RST?'RESET':!running?(after.RUN?'RUN':'STOP'):held?'HLT 保持':decode(isa,before,after)
    const op={text,first:i+1,last,before,after,execute,word:running?before.word:null}
    for (;i<last;i++) frames[i].instruction=op
    held=!!(running && before.HLT && after.HLT)
  }
}

export function runBench(cpu,withFault=false) {
  const fields=validateBench(cpu)
  const frames=observe(cpu,fields,cpu.parts)
  instructions(cpu,frames)
  const {manifest,tests,events,inputs,taps,versions,isa}=cpu
  return {id:manifest.id,test:tests.id,revision:manifest.revision,versions,inputs,events,taps,isa,
    status:'settled',granularity:'phase',origin:manifest.blocks.PC,frames,
    comparison:{rows:frames.length,columns:tests.outputs.length},
    negative:withFault?negative(cpu,fields):undefined}
}
