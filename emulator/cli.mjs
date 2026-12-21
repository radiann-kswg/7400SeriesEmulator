import { readFileSync } from 'node:fs'
import { simulate, csv } from './engine.mjs'

const [command,...args] = process.argv.slice(2)
const usage='run <circuit.json> [--csv] | trace <profile> [--csv] | check [profile] | compare [profile] [--negative] | cpu [td4|ttm8|x5y2dp|7400sccp8] [--negative] | verify-cpu [id] [--negative] | gui'
try {
  if (command==='verify-cpu') {
    if (args[0]==='--help') {
      console.log(`emulator/cpu/<id>/ に Mini4 の例を基に登録します（add4 形式 v1）。
1. 出典・版・対応範囲を確認し、manifest.json にフォルダー名と同じ id を指定します。
2. isa.json に命令、入出力幅、クロック位相、仮定と出典を記述します。
3. program/demo.json に ROM と入力列、tests/demo.json に独立した期待値と最初の負例を記述します。
4. 回路を接続するときは manifest.json の circuit を "logic" にし、blocks の PC・A・B・OUT・CF・ROM・ALU を「回路」にします。
   circuit/logic.json の parts・probes と circuit/taps.json の fields・bitOrder を設定し、同じ期待値で再照合します。
   tests/demo.json の negative は address・word を net・drive（GND または VCC）に替え、最初の不一致の row・signal・expected・actual を指定します。
5. node emulator/cli.mjs verify-cpu <id> --negative を実行し、画面で別機種との切り替えを確認します。`)
    } else {
      const negative=args.at(-1)==='--negative'
      if (negative) args.pop()
      if (args.length>1) throw Error(usage)
      const {cpuRegistry,verifyCPU}=await import('./cpu/registry.mjs')
      const registry=cpuRegistry(), ids=args.length?args:registry.list.map(c=>c.id)
      if (!ids.length) throw Error('登録機種なし')
      for (const id of ids) {
        const first=await registry.open(id)
        for (const trial of first.manifest.tests) {
          const cpu=first.tests.id===trial?first:await registry.open(id,trial)
          const {revision,source,test,comparison:c,negative:f}=verifyCPU(cpu,negative)
          console.log(id,revision,source,test,c.partial?'部分照合（立ち上がり後のみ）':'全列一致',c.rows+' 行 × '+c.columns+' 出力',
            f?'負例検出　行 '+f.row+' '+f.signal+'　期待 '+f.expected+'　実際 '+f.actual:'負例未実施')
        }
      }
    }
  } else if (command==='cpu') {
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
