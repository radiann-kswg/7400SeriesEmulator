import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { vectors,verifyRows } from './cases.mjs'
import { digital } from './fixture.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{cwd:root,encoding:'utf8',windowsHide:true}).trim()
const profiles=['74x00','out','reg8_574','xor_from_nand','4030','tg_mux','tg_latch']

function link(parent,sub) {
  const line=git(parent,'ls-files','--stage','--',sub)
  const hash=line.match(/^160000 ([0-9a-f]{40}) 0\t/)?.[1]
  if (!hash) throw Error('No pinned submodule '+parent+'/'+sub)
  return hash
}

export function pins(selection,external) {
  const versions={}
  function use(path,parent='.',sub=path) {
    const pinned=link(parent,sub)
    if (versions[path] && versions[path]!==pinned) throw Error('Upstream pin mismatch '+path)
    if (!versions[path]) {
      if (git(path,'rev-parse','--show-prefix') || git(path,'rev-parse','HEAD')!==pinned ||
          git(path,'status','--porcelain','--untracked-files=normal','--ignore-submodules=all'))
        throw Error('Missing, dirty or mismatched checkout '+path+' expected '+pinned)
      versions[path]=pinned
    }
  }
  if(external) {
    use('upstream/digital')
    assert.equal(versions['upstream/digital'],'816eff502ed582c0c15e98c6344f7d30677bdfc2')
  }
  for (const id of selection) {
    if(!profiles.includes(id)) throw Error('Unknown profile '+id)
    if (['out','reg8_574','74x00','xor_from_nand'].includes(id)) {
      use('collection'); use('structures'); use('structures','collection')
    }
    if (id==='out') {
      use('decimalist'); use('collection','decimalist')
      use('decimalist/structure','decimalist','structure')
    }
    if (id==='reg8_574') {
      use('processor'); use('collection','processor'); use('structures','processor')
    }
    if (id==='4030' || id.startsWith('tg_')) {
      use('series4000')
      if (id.startsWith('tg_')) {use('structure4000'); use('structure4000','series4000','structures')}
    }
  }
  if (versions.collection && versions.series4000) use('series4000','collection')
  return versions
}

async function decimalCheck(suite) {
  const {loadSeqCard}=await import('../decimalist/sim/card.mjs')
  const {X5Y2DP}=await import('../decimalist/sim/cpu.mjs')
  const cpu=new X5Y2DP([0x10cc,0x2001,0x3000,0xf000])
  cpu.step(); cpu.step(); cpu.step()
  const state=()=>[cpu.output,cpu.outCarry,cpu.outValid]
  assert.deepEqual(state(),[0,1,1])
  cpu.reset()
  assert.deepEqual(state(),[0,1,0])
  const native=loadSeqCard('out')
  let clk=0
  for (const [index,row] of suite.rows.entries()) {
    const input=Object.fromEntries(suite.inputs.map(n=>[n,row[n]]))
    const result=(!clk && row.CLK) ? native.tick(input) : native.settle(input)
    for (const n of suite.outputs)
      if(row[n]!=='-') assert.equal(result[n],row[n],'X5Y2DP row '+index+' '+n)
    clk=row.CLK
  }
}

export async function compare(profile,external,negative) {
  const selected=profile?[profile]:profiles
  let run
  try {
    console.log('Git',pins(selected,external))
    if (external) run=digital()
  } catch(e) { e.unavailable=true; throw e }
  const {reference,patterns}=await import('./patterns.mjs')
  let total=0, groups=0, mutations=0
  for (const id of selected) {
    const isBoard=['out','reg8_574','74x00'].includes(id)
    let tests
    if (isBoard) {
      const {cardFor,traceCard}=await import('./cards.mjs')
      const s=vectors(id), card=cardFor(id)
      const {comparePins}=await import('./reference-cards.mjs')
      comparePins(s,traceCard(s,card,true))
      if(id==='out') await decimalCheck(s)
      if(id==='reg8_574') {
        const writes=reference(id)
        const samples=s.rows.filter((r,i)=>i && !s.rows[i-1].CLK && r.CLK && !r.OE_n)
        assert.equal(writes.length,256)
        assert.deepEqual(samples.map(r=>s.outputs.reduce((v,n,i)=>v+(r[n]<<i),0)),writes)
      }
      tests=[[s,card.components.filter(c=>c.part)]]
    } else tests=patterns(id)
    for (const [suite,parts] of tests) {
      verifyRows(suite)
      if (run) run(suite,parts)
      total+=suite.rows.length
      groups++
      console.log(suite.id, suite.rows.length,'rows',run ? 'Digital PASS':'local only')
      if (negative && ['reg8_574','out','mux_forward'].includes(suite.id)) {
        const bad=structuredClone(parts)
        if(id==='reg8_574') {
          const p=bad[0].pins
          ;[p[2],p[3]]=[p[3],p[2]]
        } else if(id==='out') bad.find(p=>p.ref==='U6').pins[2]='GND'
        else {
          const [a,b]=bad
          ;[a.a,b.a]=[b.a,a.a]
        }
        run(suite,bad,true)
        mutations++
        console.log('Detected wiring mutation:',suite.id)
        if (id==='out') for (const pin of [9,10]) {
          const mutant=structuredClone(parts)
          mutant.find(p=>p.ref==='U5').pins[pin]='GND'
          run(suite,mutant,true)
          mutations++
          console.log('Detected VALID mutation: U5.'+pin)
        }
      }
    }
  }
  assert.ok(groups && total)
  if(negative) assert.ok(mutations,'No mutation for this profile')
  console.log(groups+' suites, '+total+' rows, '+mutations+' negative tests')
}

export async function cardTrace(id) {
  if (!['out','reg8_574','74x00'].includes(id)) throw Error('Unsupported trace '+id)
  let versions
  try { versions=pins([id],false) } catch(e) {e.unavailable=true; throw e}
  const {cardFor,traceCard}=await import('./cards.mjs')
  return {versions,...traceCard(vectors(id),cardFor(id),true)}
}
