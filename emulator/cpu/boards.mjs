import assert from 'node:assert/strict'
import {models,miswire} from '../cpu.mjs'
import {pins} from '../compare.mjs'
import {verifyRows} from '../cases.mjs'
import {checkedPackage,gatesFor} from '../pins.mjs'
import {validateBench} from '../bench.mjs'

const sources={
  x5y2dp:['x5y2dp.mjs#x5y2dp',['out'],['x5y2dp']],
  '7400sccp8':['sccp8.mjs#sccp8',['reg8_574'],['sccp8_mul','sccp8_ops']],
  ttm8:['trainers.mjs#ttm8',[],['ttm8']]
}

function expand(parts) {
  const types={And:'AND',Or:'OR',Not:'NOT',XOr:'XOR',D_FF:'DFF'}
  return parts.flatMap(({gate,a,b,y,part,ref,pins},i)=>part?gatesFor(part,ref,pins):
    [{ref:'G'+i,model:types[gate],in:b===undefined?[a]:[a,b],out:y}])
    .map(g=>['DFF','DFF_EN'].includes(g.model)?{...g,initial:0}:g)
}

export async function benchDefinition({manifest,isa,program,tests},test) {
  const {id,circuit}=manifest
  if (!Object.hasOwn(sources,id)) throw Error('manifest.json　未対応の回路 '+id)
  const [source,dependencies,ids]=sources[id]
  if (source!==circuit || manifest.initial!==0 || manifest.clock!=='CLK' || manifest.edge!=='rise' ||
      manifest.reset!=='RST' || manifest.blocks?.PC!=='回路') throw Error('manifest.json　circuit / clock / blocks')
  assert.deepEqual(manifest.tests,ids,'manifest.json　tests')
  assert.deepEqual(program.programs,ids,'program/demo.json　programs')
  if (program.source!==source || program.stimulus!=='suite.inputs') throw Error('program/demo.json　source / stimulus')
  if (!ids.includes(test) || tests.sample!=='both clock levels after settling' ||
      tests.expected!=='suite.outputs' || ids.some(k=>!tests.cases?.[k])) throw Error('tests/demo.json　cases / sample')
  const versions=pins(dependencies,false)
  if (versions.processor && !versions.processor.startsWith(manifest.revision)) throw Error('manifest.json　processor revision')
  if (versions.decimalist && !versions.decimalist.startsWith(manifest.revision)) throw Error('manifest.json　decimalist revision')
  const board=(await models[id]()).find(b=>b.suite.id===test)
  if (!board) throw Error('tests/demo.json　'+test)
  const {suite,parts,ir}=board
  verifyRows(suite)
  for (const part of new Set(parts.map(p=>p.part).filter(Boolean))) checkedPackage(part)
  const gates=expand(parts)
  const wrong=expand(miswire(test,parts))
  const changed=wrong.filter((g,i)=>g.in.some((n,j)=>n!==gates[i].in[j]))
  assert.equal(changed.length,1,'負例の結線数')
  const pick=names=>suite.rows.map(row=>Object.fromEntries(names.map(n=>[n,row[n]])))
  const trial=tests.cases[test]
  if (trial.inputs!==suite.inputs.length || trial.outputs!==suite.outputs.length ||
      trial.rows!==suite.rows.length) throw Error('tests/demo.json　'+test+' rows / inputs / outputs')
  const choices=ids.map(id=>({id,label:tests.cases[id].label??id}))
  const cpu={manifest,isa,versions,ir,rom:board.program,parts:gates,fault:changed[0],choices,
    inputs:suite.inputs,taps:suite.taps,events:pick(suite.inputs),expected:pick(suite.outputs),
    tests:{id:test,rows:trial.rows,outputs:suite.outputs,negative:trial.negative}}
  validateBench(cpu)
  return cpu
}
