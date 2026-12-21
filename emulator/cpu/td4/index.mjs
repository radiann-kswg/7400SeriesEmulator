import {td4} from '../../trainers.mjs'
import {verifyRows} from '../../cases.mjs'
import manifest from './manifest.json' with {type:'json'}
import isa from './isa.json' with {type:'json'}
import program from './program/demo.json' with {type:'json'}
import tests from './tests/demo.json' with {type:'json'}
import circuit from './circuit/taps.json' with {type:'json'}

// The browser receives the same gates as Digital. Keep test expectations separate.
export function td4Definition() {
  const {suite,parts,probes}=td4()
  verifyRows(suite)
  const pick=keys=>suite.rows.map(row=>Object.fromEntries(keys.map(n=>[n,row[n]])))
  const gates=parts.map(({gate,a,b,y},i)=>({
    ref:'G'+i,model:circuit.gates[gate],in:b===undefined?[a]:[a,b],out:y,
    ...(gate==='D_FF'?{initial:manifest.initial}:{})
  }))
  return {manifest,isa,program,tests,circuit,parts:gates,probes,taps:suite.taps,
    inputs:suite.inputs,events:pick(suite.inputs),expected:pick(suite.outputs)}
}
