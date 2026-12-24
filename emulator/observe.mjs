// 1 回の入力の中の「変化のあった時点」と、宣言した信号のまとまりを数として読む表示の計算。
// frames は timed.mjs の結果。どの関数も frames を変えない。

// 入力 at で値が変わった時点を順に返す。values はその時点での全ネットの値。
// unknown は、出典のない遅延を通って来た変化を含む時点（time は分かっている分だけの時刻）。
export function moments(frames,at) {
  const f=frames[at], list=[]
  let values={...frames[at-1]?.values ?? Object.fromEntries(Object.keys(f.values).map(n=>[n,'Z']))}
  for (const c of f.changes) {
    const last=list.at(-1)
    if (last?.time===c.time && last.delta===c.delta) { values[c.net]=c.after; last.changed.push(c.net); last.unknown ||= Boolean(c.unknown) }
    else { values={...values,[c.net]:c.after}; list.push({time:c.time,delta:c.delta,unknown:Boolean(c.unknown),values,changed:[c.net],end:false}) }
  }
  if (!list.length) list.push({time:f.time,delta:0,unknown:false,values:f.values,changed:[],end:false})
  list.at(-1).end=f.status==='settled'
  return list
}

// 上の桁から並べたネットを読む。0 と 1 だけのときに限り数になる。
function read(values,nets) {
  const bits=nets.map(n=>values[n] ?? 'Z')
  return {bits,number:bits.every(b=>b===0 || b===1) ? Number('0b'+bits.join('')) : null}
}

// raw: 見ている時点の生の値。settled: その時点までに整定した最後の値（まだ無ければ null）。
// final: この入力の計算済みの結果。整定していなければ null。
export function readout(frames,at,moment,nets) {
  const f=frames[at], list=moments(frames,at), p=list[moment]
  const before=p.end ? f : frames.slice(0,at).findLast(f=>f.status==='settled')
  return {raw:read(p.values,nets), changed:nets.map(n=>p.changed.includes(n)),
    settled:before ? read(before.values,nets) : null, final:f.status==='settled' ? read(f.values,nets) : null,
    state:p.end ? 'settled' : f.status==='unsettled' && moment===list.length-1 ? 'unsettled' : 'moving'}
}
