import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { simulate } from '../engine.mjs'
import { timeline } from '../ui/timeline.mjs'
import ripple from '../examples/ripple.json' with {type:'json'}
import feedback from '../examples/feedback.json' with {type:'json'}

test('a ripple has intermediate columns, a PIN sample has none',()=>{
  const points=timeline(simulate(ripple))
  assert.deepEqual(points.filter(p=>p.time===1).map(p=>[p.values.Q2,p.values.Q1,p.values.Q0,p.end]),
    [[0,1,1,false],[0,1,0,false],[0,0,0,false],[1,0,0,true]])
  assert.equal(points.filter(p=>p.end).length,3)
  const pin={status:'settled',granularity:'pin',frames:[{time:0,values:{Q:1},changes:[{net:'Q',before:null,after:1}]}]}
  assert.deepEqual(timeline(pin),[{time:0,values:{Q:1},changes:pin.frames[0].changes,end:true,diagnostics:[]}])
})

test('the unsettled tail has no checkmark, even at the last delta',()=>{
  const wave=simulate(feedback), copy=structuredClone(wave), points=timeline(wave)
  assert.equal(points.filter(p=>p.end).length,1)
  assert.equal(points.at(-1).delta,512)
  assert.deepEqual(points.filter(p=>p.time===1).slice(0,4).map(p=>p.values.Y),[1,0,1,0])
  assert.equal(points.at(-1).end,false)
  assert.deepEqual(wave,copy)
  const first=timeline({status:'unsettled',time:0,changes:wave.changes,frames:[],diagnostics:[]},['EN','Y','NC'])
  assert.equal(first[0].values.NC,'Z')
  assert.equal(first[0].values.Y,1)
  assert.equal(first.some(p=>p.end),false)
})

test('nonconvergence returns JSON and exit code 1 even with --csv',()=>{
  const run=spawnSync(process.execPath,['cli.mjs','run','examples/feedback.json','--csv'],
    {cwd:new URL('../',import.meta.url),encoding:'utf8',windowsHide:true})
  assert.equal(run.status,1,run.stderr)
  assert.deepEqual(JSON.parse(run.stdout),simulate(feedback))
})

test('a bus can remain X when a conflict moves or ends',()=>{
  const parts=['A','B','C'].map(ref=>({ref,model:'TRI',in:[ref,'E'],out:'BUS'}))
  const wave=simulate({inputs:['A','B','C','E'],parts,events:[
    {A:0,B:1,C:'X',E:1},{A:'X',B:0,C:1},{C:'X'}
  ]})
  const points=timeline(wave)
  assert.deepEqual(points.filter(p=>p.end).map(p=>[p.delta,p.values.BUS,p.diagnostics[0]?.drivers]),
    [[1,'X',['A.out','B.out']],[1,'X',['B.out','C.out']],[1,'X',undefined]])
  assert.equal(points.at(-2).diagnostics[0].kind,'conflict')
  assert.equal(points.at(-2).end,false)
})
