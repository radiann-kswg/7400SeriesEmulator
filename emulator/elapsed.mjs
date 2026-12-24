// 番地ごとに、最後に実行してから何命令たったか（t − n）を、既にある実行履歴から数える。
// frames は CPU の波形の列。index は見ている列（0 から）。それより先の列は数えない。
// 命令は最後の列まで進んだときに完了とする。RST が完了したら数え直す。
// 停止中のクロックと、HLT・FAULT の保持、FAULT になった命令は数えない。
export const LIMIT=4095

export const place=data=>(data.BANK===undefined ? '' : data.BANK+':')+data.PC

export function elapsed(frames,index) {
  if (!frames[index]) throw Error('列 '+index+' はありません')
  let n=0, latest=null
  const last=new Map()
  for (let i=0;i<=index;) {
    const op=frames[i].instruction
    if (op.last-1>index) break
    if (op.text==='RESET') { n=0; latest=null; last.clear() }
    else if (op.word!==null && op.execute!==false && !op.after.FAULT) {
      latest=place(op.before)
      last.set(latest,{n:++n,column:i})
    }
    i=op.last
  }
  const op=frames[index].instruction
  // 命令の途中では、いま実行している命令がまだ「次」のまま。
  return {n,latest,next:place(op.last-1===index ? op.after : op.before),
    ago:new Map([...last].map(([key,run])=>[key,{steps:n-run.n,column:run.column}]))}
}

export const label=run=>run ? run.steps>LIMIT ? LIMIT+'+' : String(run.steps) : '未実行'
