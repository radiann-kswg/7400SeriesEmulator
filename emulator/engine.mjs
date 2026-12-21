import {behavior, bit} from './behavior.mjs'
export {bit}

function name(id) {
  if (typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(id))
    throw Error('Invalid identifier: ' + id)
  return id
}

export function simulate({ inputs, parts, events, pulls = {} }) {
  if (!Array.isArray(events) || !events.length || !Array.isArray(parts) || !parts.length)
    throw Error('Empty circuit or events')
  const nets = new Set(inputs.map(name)), refs = new Set(), memory = new Map()
  if (nets.size !== inputs.length) throw Error('Duplicate input')
  for (const p of parts) {
    if (refs.has(name(p.ref))) throw Error('Duplicate part ' + p.ref)
    refs.add(p.ref)
    const model = behavior.get(p.model)
    if (!model || !Array.isArray(p.in) || p.in.length !== model.arity)
      throw Error('Unsupported model or invalid inputs: ' + p.model)
    nets.add(name(p.out))
    if (model.initial !== undefined) {
      const q = p.initial === undefined ? model.initial : bit(p.initial)
      if (q === 'Z') throw Error('Invalid initial Q')
      memory.set(p.ref, { q })
    } else if ('initial' in p) throw Error('Combinational initial value')
  }
  const sinks = new Set()
  for (const p of parts) for (const n of p.in) {
    if (!nets.has(name(n))) throw Error('Unknown net: ' + n)
    sinks.add(n)
  }
  for (const [n,v] of Object.entries(pulls))
    if (!nets.has(n) || ![0,1].includes(v)) throw Error('Invalid pull: ' + n)

  const names = [...nets].sort()
  let values = Object.fromEntries(names.map(n => [n, 'Z']))
  const drives = new Map(names.map(n => [n, new Map()]))
  const frames = []
  for (const [time, event] of events.entries()) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) throw Error('Invalid event')
    for (const [n, v] of Object.entries(event)) {
      if (!inputs.includes(n)) throw Error('Not an input: ' + n)
      drives.get(n).set('input.' + n, bit(v))
    }
    const changes = [], diagnostics = []
    const conflicts = new Map()
    for (let delta = 0; ; delta++) {
      // All parts read the same snapshot. Even a released output replaces its previous drive.
      if (delta) for (const p of parts)
        drives.get(p.out).set(p.ref + '.out', behavior.get(p.model).evaluate(p.in.map(n => values[n]), memory.get(p.ref)))
      const next = { ...values }
      let changed = false
      const ongoing=[]
      for (const net of names) {
        const active = [...drives.get(net)].filter(([,v]) => v !== 'Z')
        const levels = new Set(active.map(([,v]) => v))
        const drivers = active.map(([id]) => id).sort()
        const after = levels.size > 1 ? 'X' : active[0]?.[1] ?? (Object.hasOwn(pulls, net) ? pulls[net] : 'Z')
        // A new 0/1 collision can leave an already unknown net unchanged.
        if (levels.has(0) && levels.has(1)) {
          const binary=active.filter(([,v])=>v!=='X').map(([id])=>id).sort()
          const signature=binary.join(',')
          const log=conflicts.get(net)===signature ? ongoing : diagnostics
          log.push({kind:'conflict',delta,net,drivers:binary})
          conflicts.set(net,signature)
        } else if (conflicts.delete(net) && values[net]===after) {
          diagnostics.push({kind:'conflict-end',delta,net,drivers})
        }
        if (values[net] !== after) {
          const causes = delta ? parts.filter(p => p.out === net).map(p => ({
            ref: p.ref, model: p.model, inputs: p.in.map(n => [n,values[n]])
          })).sort((x,y) => x.ref < y.ref ? -1 : 1) : []
          changes.push({delta, net, before:values[net], after, drivers, causes})
          changed = true
        }
        next[net] = after
      }
      values = next
      if (delta && !changed) {
        for (const net of names) if (values[net]==='Z' && sinks.has(net)) diagnostics.push({kind:'floating', net})
        frames.push({time, values, changes, diagnostics})
        break
      }
      diagnostics.push(...ongoing)
      if (delta >= 512) return {status:'unsettled', frames, time, changes, diagnostics}
    }
  }
  return {status:'settled', frames}
}

export function csv({ frames, status }) {
  if (status==='unsettled') throw Error('Cannot export unsettled waveform as CSV')
  const names = Object.keys(frames[0].values).sort()
  return ['time,' + names.join(','), ...frames.map(f =>
    [f.time, ...names.map(n => f.values[n])].join(','))].join('\n')
}

// Large fixed CPU netlists have one driver per net, no pulls and only settled probes.
// Schedule just the gates whose inputs changed, retaining simultaneous delta updates.
export function* sampleCircuit({inputs,parts,events,pulls},probes) {
  if (!parts.length || !events.length || pulls || !probes.length) throw Error('Invalid sampling circuit')
  const values=Object.create(null), sinks=new Map(), refs=new Set()
  for (const n of [...inputs,...parts.map(p=>p.out)]) {
    if (sinks.has(name(n))) throw Error('多重駆動 '+n)
    values[n]='Z'
    sinks.set(n,[])
  }
  for (const n of probes) if (!sinks.has(n)) throw Error('未定義の観測点 '+n)
  const pending=new Set()
  for (const p of parts) {
    const model=behavior.get(p.model)
    if (refs.has(name(p.ref)) || !model || model.arity!==p.in.length) throw Error('Invalid part '+p.ref)
    refs.add(p.ref)
    const state=model.initial===undefined?undefined:{q:bit(p.initial??model.initial)}
    if (state?.q==='Z' || (!state && 'initial' in p)) throw Error('Invalid initial '+p.ref)
    const gate={out:p.out,read:()=>model.evaluate(p.in.map(n=>values[n]),state)}
    pending.add(gate)
    for (const n of p.in) {
      if (!sinks.has(n)) throw Error('Unknown net: '+n)
      sinks.get(n).push(gate)
    }
  }
  function drive(n,v) {
    if (values[n]===v) return
    values[n]=v
    for (const gate of sinks.get(n)) pending.add(gate)
  }
  for (const [time,event] of events.entries()) {
    for (const [n,v] of Object.entries(event)) {
      if (!inputs.includes(n)) throw Error('Not an input: '+n)
      drive(n,bit(v))
    }
    for (let delta=1;pending.size;delta++) {
      const changes=[]
      for (const gate of pending) {
        const v=gate.read()
        if (v!==values[gate.out]) changes.push([gate.out,v])
      }
      if (delta>=512 && changes.length) throw Error('CPU 未整定　行 '+(time+1)+' Δ512')
      pending.clear()
      for (const [n,v] of changes) drive(n,v)
    }
    yield Object.fromEntries(probes.map(n=>[n,values[n]]))
  }
}
