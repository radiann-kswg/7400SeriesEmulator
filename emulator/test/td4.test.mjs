import test from 'node:test'
import assert from 'node:assert/strict'
import { td4 } from '../trainers.mjs'
import { td4Definition } from '../cpu/td4/index.mjs'
import { runTD4, compareTD4, editTD4, extendTD4 } from '../td4.mjs'
import { programWave } from '../ui/processor.mjs'
import { csv } from '../engine.mjs'
import { timeline } from '../ui/timeline.mjs'

test('the browser circuit consumes only the six inputs and matches every independent TD4 sample',()=>{
  const {suite}=td4(), cpu=td4Definition()
  assert.deepEqual(cpu.inputs,suite.inputs)
  assert.equal(cpu.events.length,32)
  for (const row of cpu.events) assert.deepEqual(Object.keys(row),suite.inputs)
  const wave=runTD4(cpu)
  assert.equal(wave.status,'settled')
  assert.equal(wave.frames.length,32)
  assert.deepEqual(wave.frames.map(f=>f.values),suite.rows)
  assert.deepEqual(compareTD4(cpu,wave),{rows:32,columns:17})
  assert.throws(()=>compareTD4(cpu,{...wave,frames:[]}),/32/)
})

test('carry stuck low reports its first failing bit, and the next branch takes the wrong path',()=>{
  const cpu=td4Definition()
  const {net,drive}=cpu.tests.negative
  cpu.parts.find(p=>p.out===net).in[0]=drive
  const wave=runTD4(cpu)
  assert.throws(()=>compareTD4(cpu,wave),/行 6 CF0.*期待 1.*実際 0/)
  assert.equal(wave.frames[7].data.PC,15)
  assert.throws(()=>programWave(cpu),/行 6 CF0.*期待 1.*実際 0/)
})

test('browser export keeps all settled columns and only certifies the original stimulus',()=>{
  const cpu=JSON.parse(JSON.stringify(td4Definition()))
  const initial=programWave(cpu)
  assert.deepEqual(initial.comparison,{rows:32,columns:17})
  const [header,...rows]=csv(initial).split('\n')
  assert.deepEqual(header.split(','),['time',...[...cpu.inputs,...cpu.tests.outputs].sort()])
  assert.equal(rows.length,32)
  assert.ok(initial.frames.every(f=>!('delta' in f)))
  const edit=IN=>({index:8,patch:{IN}})
  const changed=programWave(cpu,initial,edit(5))
  assert.equal(changed.comparison,undefined)
  assert.equal(changed.frames[9].data.A,5)
  const restored=programWave(cpu,changed,edit(9))
  assert.deepEqual(restored,initial)
  const extra=programWave(cpu,restored,{extend:true})
  assert.equal(extra.comparison,undefined)
  assert.equal(csv(extra).split('\n').length,35)
})

test('a conflict is reported by row and output before decoding a non-binary register',()=>{
  const cpu=td4Definition()
  cpu.parts.push({ref:'extra',model:'NOT',in:['VCC'],out:'carry'})
  assert.throws(()=>programWave(cpu),/行 6 CF0.*期待 1.*実際 X/)
})

test('a failed edit keeps the last settled sample and actual oscillation, without a pass or CSV',()=>{
  const cpu=td4Definition()
  cpu.parts.push({ref:'OSC',model:'NAND',in:['loop','IN2'],out:'loop'})
  const initial=programWave(cpu)
  const failed=programWave(cpu,initial,{index:8,patch:{IN:5}})
  assert.equal(failed.status,'unsettled')
  assert.equal(failed.comparison,undefined)
  assert.equal(failed.frames.length,8)
  assert.equal(failed.time,8)
  assert.throws(()=>csv(failed),/unsettled/)
  const points=timeline(failed)
  assert.equal(points.findLast(p=>p.end).time,7)
  assert.equal(points.at(-1).delta,512)
  assert.notEqual(points.at(-2).values.loop,points.at(-1).values.loop)
  assert.equal(programWave(cpu).comparison.rows,32)
})

test('definition errors identify their source before changing a waveform',()=>{
  for (const [change,why] of [
    [c=>c.manifest.version=2,/manifest.json.*version/],
    [c=>c.manifest.tests.push('td4'),/manifest.json.*tests/],
    [c=>delete c.isa.widths,/isa.json.*幅/],
    [c=>delete c.isa.instructions,/isa.json.*instructions/],
    [c=>delete c.circuit.fields,/taps.json.*fields/],
    [c=>c.taps.PC2='missing',/taps.json.*PC2/],
    [c=>c.probes.CF=['GND'],/taps.json.*CF/],
    [c=>c.probes.carry=['GND'],/taps.json.*carry/],
    [c=>c.probes.sum[0]='GND',/taps.json.*sum/],
    [c=>c.circuit.fields.ghost=['GND'],/taps.json.*ghost/],
    [c=>c.tests.outputs=[c.tests.outputs.join()],/tests.*outputs/],
    [c=>c.circuit.fields.B.pop(),/taps.json.*B/],
    [c=>c.tests.outputs.pop(),/tests.*outputs/],
    [c=>c.isa.instructions.find(op=>op.op===14).when='always',/isa.json.*14/],
    [c=>c.manifest.maxCycles=129,/上限/],
    [c=>c.manifest.blocks.instruction='回路',/manifest.json.*instruction/],
    [c=>c.circuit.bitOrder='msb-first',/taps.json.*bitOrder/],
    [c=>c.program.rom[0]=256,/program.*rom/],
    [c=>c.isa.instructions.find(op=>op.op===3).from='B',/isa.json.*3/],
    [c=>c.isa.instructions.find(op=>op.op===14).text='JMP {imm}',/isa.json.*14/],
    [c=>c.manifest.blocks.CF='未対応',/未対応.*CF/]
  ]){
    const cpu=structuredClone(td4Definition())
    change(cpu)
    assert.throws(()=>runTD4(cpu),why)
  }
})

test('ROM size is checked before building the gates',()=>{
  const program=td4Definition().program
  assert.throws(()=>td4({...program,rom:[...program.rom,0]}),/program.*rom/)
})

test('both clock levels describe the same executed instruction, with the old CF and new PC',()=>{
  const cpu=td4Definition()
  const {frames}=runTD4(cpu)
  assert.deepEqual(frames.filter(f=>f.values.CLK).map(f=>f.instruction.text),[
    'RESET','MOV A, 15','ADD A, 1','JNC 15','IN A','MOV B, A','ADD B, 1','OUT B',
    'MOV B, 0','IN B','MOV A, B','ADD A, 15','OUT 3','JNC 14','OUT B','JMP 15'
  ])
  assert.equal(frames[6].instruction.when,'CF=0')
  for (const [start,word,text,pc,cf,next,taken] of [
    [7,0xef,'JNC 15',2,1,3,false],[27,0xee,'JNC 14',12,0,14,true],[31,0xff,'JMP 15',15,0,15,true]
  ]) {
    const op=frames[start-1].instruction
    assert.deepEqual(op,frames[start].instruction)
    assert.deepEqual([op.first,op.last,op.word,op.text,op.before.PC,op.before.CF,op.after.PC,op.taken],
      [start,start+1,word,text,pc,cf,next,taken])
    assert.equal(op.after.CF,0)
  }
  assert.deepEqual(frames.filter((f,i)=>i && f.data.OUT!==frames[i-1].data.OUT).map(f=>f.data.OUT),[10,3,9])
  const overlap=structuredClone(cpu)
  overlap.isa.instructions.push({...cpu.isa.instructions[0]})
  assert.throws(()=>runTD4(overlap),/isa.json.*重複/)
})

test('an edit keeps the past, drops later edits and resamples IN on the selected edge',()=>{
  const cpu=td4Definition()
  const standard=runTD4(cpu)
  const later=editTD4(cpu,standard,16,{IN:2})
  const edited=editTD4(cpu,later,8,{IN:5})
  assert.deepEqual(edited.frames.slice(0,8),standard.frames.slice(0,8))
  assert.equal(edited.frames[9].data.A,5)
  assert.equal(edited.frames[17].data.B,0) // MOV B, 0 at address 7
  assert.equal(edited.frames[19].data.B,5) // IN B at address 8
  assert.equal(edited.frames.at(-1).data.OUT,5)
  assert.throws(()=>editTD4(cpu,edited,9,{IN:7}),/CLK/)
  assert.throws(()=>editTD4(cpu,edited,8,{IN:16}),/IN/)
  assert.equal(compareTD4(cpu,editTD4(cpu,edited,8,{IN:9})).rows,32)
  const reset=editTD4(cpu,edited,10,{RST:1})
  assert.equal(reset.frames[11].instruction.text,'RESET')
  assert.equal(reset.frames[11].data.PC,0)
  assert.equal(reset.frames[11].data.A,0)
  assert.equal(reset.frames[11].data.IN,5)
  assert.equal(reset.frames[13].data.A,15)
  assert.equal(reset.frames[13].data.PC,1)
  assert.deepEqual(runTD4(cpu),standard)
})

test('a self jump consumes one more instruction, bounded even if the PC never changes',()=>{
  const cpu=td4Definition(), demo=runTD4(cpu)
  const extra=extendTD4(cpu,demo)
  assert.equal(extra.frames.length,34)
  const last=extra.frames.at(-1).instruction
  assert.deepEqual([last.first,last.last,last.before.PC,last.after.PC],[33,34,15,15])
  assert.throws(()=>runTD4(cpu,demo.events.slice(0,31)),/境界/)
  assert.throws(()=>runTD4(cpu,Array(258).fill({})),/上限/)
  assert.throws(()=>extendTD4({...cpu,manifest:{...cpu.manifest,maxCycles:16}},demo),/上限/)
})
