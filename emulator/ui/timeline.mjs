// The final, incomplete input has changes but no sample in frames.
export function timeline(result,nets=[]) {
  if (result.granularity==='pin')
    return result.frames.map(frame=>({...frame,end:true,diagnostics:[]}))
  const points=[]
  function append(frame,settled) {
    const {time,changes,diagnostics}=frame
    const state={...frame.values??points.at(-1)?.values??Object.fromEntries(nets.map(n=>[n,'Z']))}
    // Rewind each wire to its first value, including wires that changed repeatedly.
    for (const c of changes.toReversed()) state[c.net]=c.before
    const steps=new Map()
    function step(d) {
      if (!steps.has(d)) steps.set(d,{time,delta:d,changes:[],diagnostics:[],end:false})
      return steps.get(d)
    }
    step(0)
    for (const c of changes) step(c.delta).changes.push(c)
    for (const d of diagnostics) if (d.delta!==undefined) {
      const column=step(d.delta)
      if (d.kind!=='conflict-end') column.diagnostics.push(d)
    }
    for (const p of [...steps.values()].sort((a,b)=>a.delta-b.delta)) {
      for (const c of p.changes) state[c.net]=c.after
      points.push({...p,values:{...state}})
    }
    const last=points.at(-1)
    last.end=settled
    last.diagnostics.push(...diagnostics.filter(d=>d.delta===undefined))
  }
  for (const frame of result.frames) append(frame,true)
  if (result.status==='unsettled') append(result,false)
  return points
}
