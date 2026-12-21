import definitions from './behavior.json' with {type:'json'}

const levels = [0,1,'X','Z']
const signal = s => typeof s==='string' && /^[A-Za-z][A-Za-z0-9_]*$/.test(s)

export function bit(value) {
  if (!levels.includes(value)) throw Error('Invalid logic value: '+value)
  return value
}

// Sequential rows have one extra condition, the previous Q, after the inputs.
export function compile(defs) {
  const models = new Map()
  for (const {id,inputs,output,rows,otherwise,clock,edge,initial,async:override} of defs) {
    if (!signal(id) || !Array.isArray(inputs) || !inputs.length || !inputs.every(signal) ||
        !signal(output) || new Set([...inputs,output]).size!==inputs.length+1)
      throw Error('Invalid ports: '+id)
    if (models.has(id)) throw Error('Duplicate model: '+id)
    const sequential = clock!==undefined
    if (sequential ? !inputs.includes(clock) || !['rise','fall'].includes(edge) || ![0,1,'X'].includes(initial)
                   : edge!==undefined || initial!==undefined)
      throw Error('Invalid clock or initial state: '+id)
    if (override!==undefined && (!sequential || !inputs.includes(override?.pin) ||
        ![0,1].includes(override.active) || ![0,1].includes(override.value)))
      throw Error('Invalid async input: '+id)
    const asyncIndex = inputs.indexOf(override?.pin)
    const width = inputs.length + Number(sequential)
    if (!Array.isArray(rows) || !rows.length) throw Error('Empty table: '+id)
    const validOutput = value => sequential ? [0,1,'X'].includes(value) : levels.includes(value)
    if (!validOutput(otherwise)) throw Error('Invalid default: '+id)
    const rules = []
    for (const row of rows) {
      if (!Array.isArray(row) || row.length!==width+1 || !validOutput(row[width]))
        throw Error('Invalid row: '+id)
      const when = row.slice(0,width)
      for (const value of when) if (value!=='*') bit(value)
      for (const rule of rules) {
        if (rule.value!==row[width] && when.every((v,i)=>v==='*'||rule.when[i]==='*'||rule.when[i]===v))
          throw Error(id+' conflicting table rows')
      }
      rules.push({when,value:row[width]})
    }
    const lookup = args => rules.find(r=>r.when.every((v,i)=>v==='*'||v===args[i]))?.value ?? otherwise
    const clockIndex = inputs.indexOf(clock), target = Number(edge==='rise')
    models.set(id,{arity:inputs.length,initial,evaluate(args,state) {
      if (!sequential) return lookup(args)
      const clk = args[clockIndex]
      if (override && args[asyncIndex]!==1-override.active)
        state.q=args[asyncIndex]===override.active ? override.value : 'X'
      else if (state.clock===1-target && clk===target) state.q=lookup([...args,state.q])
      state.clock=clk
      return state.q
    }})
  }
  return models
}

export const behavior = compile(definitions)
