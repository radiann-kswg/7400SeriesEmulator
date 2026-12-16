function name(id) {
  if (typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(id))
    throw Error('Invalid identifier: ' + id)
  return id
}

export function bit(v) {
  if (![0, 1, 'Z', 'X'].includes(v)) throw Error('Invalid logic value: ' + v)
  return v
}

const arity = new Map([['NAND', 2], ['XOR', 2], ['TRI', 2], ['OC', 1], ['DFF', 2], ['TFF_FALL', 1]])
const binary = value => [0,1].includes(value) ? value : 'X'

function evaluate(p, values, memory) {
  const [a, b] = p.in.map(n => values[n])
  switch (p.model) {
    case 'NAND': return a === 0 || b === 0 ? 1 : a === 1 && b === 1 ? 0 : 'X'
    case 'XOR': return binary(a)==='X' || binary(b)==='X' ? 'X' : a ^ b
    case 'TRI': return b === 0 ? 'Z' : b === 1 ? binary(a) : 'X'
    case 'OC': return a === 1 ? 'Z' : binary(a)
    case 'DFF':
    case 'TFF_FALL': {
      const state = memory.get(p.ref)
      const falling = p.model === 'TFF_FALL'
      const clock = falling ? a : b
      const edge = falling ? state.clock === 1 && clock === 0 : state.clock === 0 && clock === 1
      if (edge) state.q = falling ? (state.q === 'X' ? 'X' : 1 - state.q) : binary(a)
      state.clock = clock
      return state.q
    }
  }
}

export function simulate({ inputs, parts, events, pulls = {} }) {
  if (!Array.isArray(events) || !events.length || !Array.isArray(parts) || !parts.length)
    throw Error('Empty circuit or events')
  const nets = new Set(inputs.map(name)), refs = new Set(), memory = new Map()
  if (nets.size !== inputs.length) throw Error('Duplicate input')
  for (const p of parts) {
    if (refs.has(name(p.ref))) throw Error('Duplicate part ' + p.ref)
    refs.add(p.ref)
    if (!arity.has(p.model) || !Array.isArray(p.in) || p.in.length !== arity.get(p.model))
      throw Error('Unsupported model or invalid inputs: ' + p.model)
    nets.add(name(p.out))
    if (['DFF', 'TFF_FALL'].includes(p.model)) {
      const q = p.initial === undefined ? 'X' : bit(p.initial)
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
    for (let delta = 0; ; delta++) {
      // All parts read the same snapshot. Even a released output replaces its previous drive.
      if (delta) for (const p of parts)
        drives.get(p.out).set(p.ref + '.out', evaluate(p, values, memory))
      const next = { ...values }
      let changed = false
      const conflicts = []
      for (const net of names) {
        const active = [...drives.get(net)].filter(([,v]) => v !== 'Z')
        const levels = new Set(active.map(([,v]) => v))
        const drivers = active.map(([id]) => id).sort()
        const after = levels.size > 1 ? 'X' : active[0]?.[1] ?? (Object.hasOwn(pulls, net) ? pulls[net] : 'Z')
        if (levels.has(0) && levels.has(1)) conflicts.push({kind:'conflict', delta, net, drivers})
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
      diagnostics.push(...conflicts)
      if (delta >= 512) return {status:'unsettled', frames, time, changes, diagnostics}
    }
  }
  return {status:'settled', frames}
}

export function csv({ frames }) {
  const names = Object.keys(frames[0].values).sort()
  return ['time,' + names.join(','), ...frames.map(f =>
    [f.time, ...names.map(n => f.values[n])].join(','))].join('\n')
}
