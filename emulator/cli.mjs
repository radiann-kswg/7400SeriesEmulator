import { readFileSync } from 'node:fs'
import { simulate, csv } from './engine.mjs'

const [command,...args] = process.argv.slice(2)
const usage='run <circuit.json> [--csv] | trace <profile> [--csv] | check [profile] | compare [profile] [--negative] | cpu [td4|ttm8|x5y2dp|7400sccp8] [--negative] | gui'
try {
  if (command==='cpu') {
    const negative=args.at(-1)==='--negative'
    if(negative) args.pop()
    if(args.length>1) throw Error(usage)
    await (await import('./cpu.mjs')).cpu(args[0],negative)
  } else if (command==='compare' || command==='check') {
    const negative=command==='compare' && args.at(-1)==='--negative'
    if(negative) args.pop()
    if(args.length>1) throw Error(usage)
    const {compare}=await import('./compare.mjs')
    await compare(args[0],command==='compare',negative)
  } else if (command==='run' || command==='trace') {
    if (!args[0] || args.length>2 || (args[1] && args[1]!=='--csv')) throw Error(usage)
    const result=command==='run' ? simulate(JSON.parse(readFileSync(args[0],'utf8'))) :
      await (await import('./compare.mjs')).cardTrace(args[0])
    if (result.status!=='settled') process.exitCode=1
    console.log(args[1] && !process.exitCode ? csv(result) : JSON.stringify(result,null,2))
  } else if (command==='gui' && !args.length) await import('./server.mjs')
  else if (command==='--help') console.log(usage)
  else throw Error(usage)
} catch (e) {
  process.exitCode=e.unavailable || ['ENOENT','EACCES','ERR_MODULE_NOT_FOUND'].includes(e.code) ? 2 : 1
  console.error(process.exitCode===2?'NOT RUN':'FAIL',e.message)
}
