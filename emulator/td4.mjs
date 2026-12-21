import {simulate} from './engine.mjs'

function validate({manifest:m,program,tests,circuit,parts,taps,inputs,probes}) {
  if (m.version!==1 || m.id!=='td4') throw Error('manifest.json　version / id')
  if (m.tests.length!==1 || m.tests[0]!==tests.id || program.id!==tests.program)
    throw Error('manifest.json　tests')
  if (m.edge!=='rise' || m.clock!=='CLK' || m.reset!=='RST' || m.initial!==0 ||
      !Number.isInteger(m.maxCycles) || m.maxCycles<16) throw Error('manifest.json　初期値・クロック・上限')
  if (program.rom.length!==16 || !program.rom.every(v=>Number.isInteger(v)&&v>=0&&v<256))
    throw Error('program/demo.json　rom')
  const nets=new Set(['VCC','GND',...inputs,...parts.map(p=>p.out)])
  const names=[]
  for (const field of ['PC','A','B','OUT','CF','ROM','ALU']) {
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
  for (const [key,width] of Object.entries({word:8,source:4,sum:4,carry:1}))
    if (probes[key]?.length!==width || probes[key].some(n=>!nets.has(n))) throw Error('circuit/taps.json　'+key)
  if (tests.rows!==32 || names.length!==Object.keys(taps).length || names.join()!==tests.outputs.join())
    throw Error('tests/demo.json　rows / outputs')
}

function read(values,nets) {
  let word=0
  for (const [i,n] of nets.entries()) {
    if (![0,1].includes(values[n])) throw Error('TD4 回路未定義または値が不明です　'+n)
    word+=values[n]<<i
  }
  return word
}

export function runTD4(cpu,events=cpu.events) {
  validate(cpu)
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
  if (wave.status!=='settled') throw Error('TD4 未整定　行 '+(wave.time+1))
  const frames=wave.frames.map(({time,values:v})=>{
    const values={...events[time]}, data={}
    for (const [key,n] of Object.entries(taps)) values[key]=v[n]
    for (const [name,nets] of Object.entries({...cpu.circuit.fields,...probes})) data[name]=read(v,nets)
    data.IN=read(v,['IN0','IN1','IN2','IN3'])
    return {time,values,data}
  })
  return {status:wave.status,granularity:'phase',inputs,events,frames}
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
