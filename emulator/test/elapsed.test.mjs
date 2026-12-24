import test from 'node:test'
import assert from 'node:assert/strict'
import {elapsed,label,place,LIMIT} from '../elapsed.mjs'
import {cpuRegistry} from '../cpu/registry.mjs'
import {editCPU,extendCPU,runCPU,inputCycle,listing} from '../phase.mjs'
import {programWave} from '../ui/processor.mjs'

// 完了した PC の列から、1 命令 2 列の履歴を作る。
const history=(pcs,after=0,patch={})=>pcs.flatMap((PC,i)=>{
  const op={first:2*i+1,last:2*i+2,word:0,text:'NOP',before:{PC},after:{PC:pcs[i+1]??after},...patch[i]}
  return [{instruction:op},{instruction:op}]
})
const steps=(frames,index)=>Object.fromEntries([...elapsed(frames,index).ago].map(([k,v])=>[k,v.steps]))

test('the documented PC sequence counts completed instructions, not clock rows',()=>{
  const frames=history([0,1,2,1,2],1)
  assert.deepEqual(steps(frames,9),{0:4,1:1,2:0})
  const now=elapsed(frames,9)
  assert.deepEqual([now.n,place(now.latest),place(now.next)],[5,'2','1'],'the next PC does not touch its own distance')
  assert.equal(label(now.ago.get('3')),'未実行')
  assert.deepEqual(steps(frames,5),{0:2,1:1,2:0},'going back ignores the later rows')
  // CLK が上がる前の列では、その命令はまだ完了していない。
  assert.deepEqual(steps(frames,8),{0:3,1:0,2:1})
  assert.equal(place(elapsed(frames,8).next),'2')
  assert.deepEqual([...elapsed(frames,0).ago],[])
})

test('reset, held clocks and faults never enter the history',()=>{
  const reset={word:null,text:'RESET'}
  assert.deepEqual(steps(history([0,1,0,0,1],2,{2:reset}),9),{0:1,1:0})
  assert.deepEqual([elapsed(history([0,1,0],0,{2:reset}),5).n,elapsed(history([0,1,0],0,{2:reset}),5).latest],[0,null])
  assert.deepEqual(steps(history([0,1,0],0,{2:reset}),4),{0:1,1:0},'the reset row has not finished')
  assert.deepEqual(steps(history([0,1,1],1,{2:{execute:false}}),5),{0:1,1:0})
  assert.deepEqual(steps(history([0,1],1,{1:{after:{PC:1,FAULT:1}}}),3),{0:0})
  assert.equal(label({steps:LIMIT}),'4095')
  assert.equal(label({steps:LIMIT+1}),'4095+')
  assert.throws(()=>elapsed([],0),/列 0/)
})

// 期待値は波形の命令ではなく、Digital の出力から作った期待表の PC の列から数え直す。
function recount(cpu,rows) {
  const pc=row=>[0,1,2,3].reduce((sum,bit)=>sum+(row['PC'+bit]<<bit),0)
  const done=[]
  for (let i=0;i<rows.length;i+=2) {
    if (cpu.events[i].RST) { done.length=0; continue }
    done.push(pc(rows[i]))
  }
  return Object.fromEntries([...new Set(done)].map(p=>[p,done.length-1-done.lastIndexOf(p)]))
}

test('TD4 matches the PC column of the Digital table on every row',async()=>{
  const cpu=await cpuRegistry().open('td4'), wave=runCPU(cpu,cpu.events,true)
  assert.equal(cpu.tests.sample,'both clock levels after settling')
  for (let rows=2;rows<=wave.frames.length;rows+=2)
    assert.deepEqual(steps(wave.frames,rows-1),recount(cpu,cpu.expected.slice(0,rows)),'行 '+rows)
  const branches=wave.frames.filter((f,i)=>i%2 && f.instruction.when==='CF=0').map(f=>f.instruction.taken)
  assert.deepEqual([...new Set(branches)].sort(),[false,true],'both outcomes of JNC are on the way')
  assert.deepEqual(listing(cpu).map(op=>op.PC),[...Array(16).keys()])
})

test('changing an input rebuilds the history after that row only',async()=>{
  const cpu=await cpuRegistry().open('td4'), wave=runCPU(cpu)
  const at=6, reset=editCPU(cpu,wave,at,{RST:1})
  assert.deepEqual(steps(reset.frames,at-1),steps(wave.frames,at-1))
  assert.equal(elapsed(reset.frames,at+1).n,0)
  assert.equal(elapsed(reset.frames,at+3).n,1)
  assert.equal(place(elapsed(reset.frames,at+3).latest),'0')
  const longer=extendCPU(cpu,wave), end=wave.frames.length-1
  assert.deepEqual(steps(longer.frames,end),steps(wave.frames,end))
  assert.equal(elapsed(longer.frames,end+2).n,elapsed(wave.frames,end).n+1)
  assert.deepEqual(steps(runCPU(cpu,inputCycle(0,0)).frames,1),{0:0},'a new run starts from nothing')
})

test('the fixed machines share the same counting, with byte addresses, phases and banks',async()=>{
  const registry=cpuRegistry()
  const wave=programWave(await registry.open('ttm8')), {ago,n}=elapsed(wave.frames,wave.frames.length-1)
  // 期待値は trainers.mjs の手書きの検査点（表2 のプログラムを読んだ順）から。CALL は 48、RET で 51 へ戻る。
  const ran=[0,3,6,9,15,21,24,30,33,39,42,45,48,60,63,51,54,69]
  assert.equal(n,ran.length)
  assert.deepEqual(Object.fromEntries([...ago].map(([k,v])=>[k,v.steps])),Object.fromEntries(ran.map((pc,i)=>[pc,ran.length-1-i])))
  // 4 位相の機種は 8 列で 1 命令。番地はバンクごとに別。
  const op={first:1,last:8,word:0,text:'LDI',before:{PC:0,BANK:1},after:{PC:1,BANK:1},execute:true}
  const four=Array(8).fill({instruction:op})
  assert.equal(elapsed(four,6).n,0)
  assert.deepEqual([...elapsed(four,7).ago.keys()],['1:0'])
})
