// LustrousSignal の段階 0。十進の層と、誤差を持つアナログの層を机上で並べる。画面（DOM）には依存しない。
// 規則の出典: LustrousSignalProcessor 01f1eb4 の docs/REQUIREMENTS.md 4〜6 章と 9 章。コードは写さず、ここで独立に書く。
// 数は { n, d, rounded }。n/d は BigInt の既約分数（d > 0）、rounded は「内部で一度でも丸めた」印で、戻らない。

const abs=x=>x<0n?-x:x
const gcd=(a,b)=>{ while(b) [a,b]=[b,a%b]; return a }
export const ratio=(n,d=1n)=>{
  n=BigInt(n); d=BigInt(d)
  if(!d) throw new RangeError('zero')
  const g=gcd(abs(n),abs(d))*(d<0n?-1n:1n)
  return { n:n/g, d:d/g }
}
const scaled=(n,p)=>p>=0 ? ratio(n*10n**BigInt(p)) : ratio(n,10n**BigInt(-p))
export const toNumber=({n,d})=>{
  if(!n) return 0
  // 15 桁より長い分子・分母でも精度を失わないように、先に有効 17 桁へ丸める。
  const r=significant({n,d},17)
  return Number(r.digits+'e'+(r.e-16))*(n<0n?-1:1)
}
/** 有限の倍精度の値を、その 2 進の値のまま分数にする。 */
export function fromNumber(x){
  if(!Number.isFinite(x)) throw new RangeError('number')
  let d=1n
  while(!Number.isInteger(x)){ x*=2; d*=2n }
  return ratio(BigInt(x),d)
}

/** |v| の最上位の桁の指数。v は 0 以外。 */
function exponent({n,d}){
  n=abs(n)
  const e=String(n).length-String(d).length
  return (e>=0 ? n>=d*10n**BigInt(e) : n*10n**BigInt(-e)>=d) ? e : e-1
}
/** |v| ÷ 10^p を整数へ四捨五入する。ちょうど半分は絶対値を増やす。 */
function roundAt({n,d},p){
  n=abs(n)
  if(p>=0) d*=10n**BigInt(p); else n*=10n**BigInt(-p)
  return (2n*n+d)/(2n*d)
}
/** 有効 k 桁へ四捨五入する。digits は k 桁の整数で、値は digits × 10^(e−k+1)。 */
function significant(v,k){
  let e=exponent(v), digits=roundAt(v,e-k+1)
  if(digits===10n**BigInt(k)){ digits/=10n; e++ }
  return { digits, e }
}
const roundTo=(v,k)=>{
  const r=significant(v,k)
  return scaled(v.n<0n?-r.digits:r.digits,r.e-k+1)
}

// ---- 十進の層 ----
/** 機種ごとの内部の桁数。仮枠で、段階 4 の見積もりの後に見直される。 */
export const MACHINES={ 16:8, 24:12, 32:16 }

export const REASONS={
  zero:'0 で割ることはできません', over:'範囲外（10¹⁴ 以上）', under:'範囲外（10⁻¹³ より小さい）',
  syntax:'「1 ÷ 3 × 3」のように、数と ＋ － × ÷ を交互に書いてください',
  missing:'まだ答えが届いていません', range:'測定の範囲外（±12.5 V）', saturated:'変換器が飽和しています',
  input:'入力は −1〜1（±10 V）で指定してください', time:'時刻は 0〜10 秒で指定してください',
  disagree:'2 つの層が、誤差の幅を超えて食い違っています', unsure:'誤差の幅が広く、先頭の桁も決まりません'
}
const fail=reason=>({ reason })

/** 計算の直後に内部の桁へ収める。範囲を外れたら { reason } を返す。 */
function settle({n,d},rounded,digits){
  const limit=10n**BigInt(digits)
  let v={n,d}
  if(n && (rounded || abs(n)>=limit || d>=limit)){ v=roundTo(v,digits); rounded=true }
  if(v.n){
    const e=exponent(v)
    if(e>13) return fail('over')
    if(e<-13) return fail('under')
  }
  return { ...v, rounded }
}
export function number(text,digits=8){
  const m=/^(-?)(\d{1,40})(?:\.(\d{1,40}))?$/.exec(text)
  if(!m) return fail('syntax')
  return settle(scaled(BigInt(m[1]+m[2]+(m[3]??'')),-(m[3]?.length??0)),false,digits)
}
export function operate(a,op,b,digits=8){
  if(a.reason) return a
  if(b.reason) return b
  if(op==='/' && !b.n) return fail('zero')
  const v=op==='+' ? ratio(a.n*b.d+b.n*a.d,a.d*b.d) : op==='-' ? ratio(a.n*b.d-b.n*a.d,a.d*b.d)
    : op==='*' ? ratio(a.n*b.n,a.d*b.d) : op==='/' ? ratio(a.n*b.d,a.d*b.n) : null
  if(!v) throw new Error('演算子: '+op)
  return settle(v,a.rounded||b.rounded,digits)
}
/** 入力した順に 1 つずつ計算する。2 ＋ 3 × 4 は 20。異常が出たら、そこで止める。 */
export function calculate(text,digits=8){
  const plain=text.normalize('NFKC').replace(/[\s,]/g,'').replace(/[−－–]/g,'-').replace(/×/g,'*').replace(/÷/g,'/')
  const m=plain.length<=200 && /^(-?[\d.]+)((?:[-+*/]-?[\d.]+)*)$/.exec(plain)
  if(!m) return { steps:[], ...fail('syntax') }
  const steps=[{ op:'', text:m[1], value:number(m[1],digits) }]
  for(const [,op,b] of m[2].matchAll(/([-+*/])(-?[\d.]+)/g)){
    if(steps.at(-1).value.reason) break
    steps.push({ op, text:b, value:operate(steps.at(-1).value,op,number(b,digits),digits) })
  }
  return { steps, ...steps.at(-1).value }
}

// ---- 管の見え方 ----
const PREFIX={ '-9':'n','-6':'µ','-3':'m',0:'',3:'K',6:'M' }
const BLANK=()=>Array.from({length:8},()=>({ digit:'', dot:false }))
export const dark=reason=>({ sign:'', tubes:BLANK(), prefix:'', lamp:0, text:'', reason })
/** 左から point 本を整数部として並べる。right なら右へ寄せ、上の桁を消す。 */
function lay(digits,{ sign, prefix='', point=digits.length, right=false }){
  const tubes=BLANK(), from=right ? 8-digits.length : 0
  ;[...digits].forEach((digit,i)=>{ tubes[from+i]={ digit, dot:i===point-1 && i<digits.length-1 } })
  const body=tubes.map(t=>(t.digit||'_')+(t.dot?'.':'')).join('')
  return { sign, tubes, prefix, text:sign+(right ? body : body.replace(/_+$/,''))+(prefix && ' '+prefix) }
}
// 指数から接頭辞と整数部の桁数を選ぶ。両端は接頭辞を n と M に留め、桁を左右へ伸ばす。
const place=e=>{
  const p=Math.max(-9,Math.min(6,3*Math.floor(e/3)))
  return { p, point:Math.max(1,e-p+1) }
}
/**
 * 灯 1 は正確、2 は内部か表示で丸めた有理数、3 は無理数またはアナログ。
 * 仮: 10⁸ 以上でも値を失わない整数は灯 1 にする（要件 9.2 節コ）。
 */
export function show(v,{ irrational=false }={}){
  if(v.reason) return dark(v.reason)
  const sign=v.n<0n?'-':''
  const lamp=rounded=>irrational ? 3 : v.rounded||rounded ? 2 : 1
  if(!v.rounded && !irrational && v.d===1n && abs(v.n)<10n**8n) return { ...lay(String(abs(v.n)),{ sign, right:true }), lamp:1 }
  if(!v.n) return { ...lay('0',{ sign }), lamp:lamp(false) }
  // 先に 8 桁へ丸めてから接頭辞を選ぶ。
  let { e }=significant(v,8), digits
  // 上の端の直下で 9 桁に増える値は、切り捨てて 99999999 M と出す（要件 9.2 節ウ）。
  if(e>13){ e=13; digits=99999999n }
  const { p, point }=place(e), last=p+point-8
  digits??=roundAt(v,last)
  const shown=scaled(v.n<0n?-digits:digits,last)
  const text=String(digits).padStart(8,'0')
  return { ...lay(text,{ sign, prefix:PREFIX[p], point }), lamp:lamp(shown.n!==v.n||shown.d!==v.d) }
}

/** 区間の両端が同じ数に丸まる、いちばん多い有効桁数。決まらなければ 0。 */
export function trusted(lo,hi){
  if(lo.n*hi.n<=0n) return 0
  for(let k=8;k;k--){
    const a=roundTo(lo,k), b=roundTo(hi,k)
    if(a.n===b.n && a.d===b.d) return k
  }
  return 0
}
/** アナログの答えを、信じてよい桁だけ点ける。整数部に足りないときは上の接頭辞へ移り、0.33 の形にする（仮）。 */
export function showTrusted(v,k){
  if(!k) return dark('unsure')
  const r=significant(v,k)
  let { p, point }=place(r.e)
  if(point>k && p<6){ p+=3; point=1 }
  const last=r.e-k+1
  const text=String(r.digits*10n**BigInt(Math.max(0,last-p))).padStart(point+Math.max(0,p-last),'0')
  return { ...lay(text,{ sign:v.n<0n?'-':'', prefix:PREFIX[p], point:text.length-Math.max(0,p-last) }), lamp:3 }
}

// ---- 測定記録 ----
const same=(a,b)=>['generation','trial','channel','unit','clock'].every(k=>a[k]===b[k])
  && ['scale','offset'].every(k=>a[k].n===b[k].n && a[k].d===b[k].d)
/** 1 回の測定を開く。正常・範囲外・飽和のどれかで閉じ、その後に届いた答えは採らない。 */
export function openTrial({ key, first, last, low, high }){
  if(first>last || low>high || !key.scale.n) throw new RangeError('測定条件')
  let result=null
  return {
    receive(reply){
      if(result) return 'closed'
      if(!same(reply.key,key)) return 'mismatch'
      if(!Number.isSafeInteger(reply.acquired) || typeof reply.origin!=='string' || !reply.origin.trim()) return 'invalid'
      if(reply.acquired<first || reply.acquired>last) return 'time'
      if(reply.status==='missing') return 'missing'
      if(!['ok','range','saturated'].includes(reply.status)) return 'invalid'
      if(reply.status==='ok' && !Number.isSafeInteger(reply.raw)) return 'invalid'
      const status=reply.status==='ok' && (reply.raw<low || reply.raw>high) ? 'range' : reply.status
      result={ ...reply, status }
      return status
    },
    get result(){ return result },
    /** 正常に閉じたときだけ値を返す。0 と「値がない」を混ぜない。 */
    get value(){
      if(result?.status!=='ok') return null
      const { scale, offset }=key
      return ratio(BigInt(result.raw)*scale.n*offset.d+offset.n*scale.d, scale.d*offset.d)
    }
  }
}

// ---- アナログの層 ----
// 値はすべて「1」＝ 10 V で割った数。source は誤差の根拠で、画面にもそのまま出す。
export const PARTS={
  TL072C:{ typ:.003, max:.010, source:'TI SLOS080W 15 頁。入力のずれ、25 °C・±15 V、代表 3 mV・最大 10 mV' },
  AD633:{ typ:.01, max:.02, source:'Analog Devices Rev. K 3 頁。25 °C・±15 V、全体の誤差が代表 1 %・最大 2 %。文字の層で読み、頁の目視は未了' },
  AD734A:{ typ:.001, max:.004, source:'Analog Devices Rev. E 3 頁。25 °C・±15 V、A 級の誤差が代表 0.1 %・最大 0.4 %。文字の層で読み、頁の目視は未了' }
}
const ASSUMED={ resistor:.001, time:.01 }
// 幅を ±10 V ちょうどにすると、16 bit の符号付きの符号では ＋10 V（32768）が入らない。余裕をみて ±12.5 V と仮定する。
const ADC={ low:-32768, high:32767 }
const SCALE=ratio(5,131072)
const signs=n=>Array.from({length:2**n},(_,i)=>Array.from({length:n},(_,k)=>i>>k&1?1:-1))

/** y = 2(a − b) の差動増幅。抵抗 4 本は出力に対して単調なので、両端の 16 通りに最大と最小がある。 */
function difference({ a, b, flip },limit){
  const r=ASSUMED.resistor, at=([p,q,s,u])=>{
    const back=2*(1+q*r)/(1+p*r), into=2*(1+u*r)/(1+s*r)
    return a*into/(1+into)*(1+back)-(flip?-b:b)*back
  }
  const ys=signs(4).map(at), ideal=2*(flip?a+b:a-b), offset=3*PARTS.TL072C[limit]/10
  return { ideal, lo:Math.min(...ys)-offset, hi:Math.max(...ys)+offset, causes:[
    ['抵抗 4 本の誤差（±0.1 % と仮定）',Math.max(...ys.map(y=>Math.abs(y-ideal)))], ['TL072C の入力のずれ（3 倍で出る）',offset]] }
}
function product({ a, b, flip, part },limit){
  const ideal=flip?-a*b:a*b, e=PARTS[part][limit]
  return { ideal, lo:ideal-e, hi:ideal+e, causes:[[part+' の誤差（全目盛に対して）',e]] }
}
/** x′ = −ωy、y′ = ωx を 2 つの積分器で解く。時定数のずれ c と、ずれの電圧 o を入れた厳密解。 */
export function orbit(t,[c1,c2,o1,o2]=[0,0,0,0],limit='max',flip=false){
  const offset=PARTS.TL072C[limit]/10, a=(1+c1*ASSUMED.time)*(flip?-1:1), b=1+c2*ASSUMED.time, p=o1*offset, q=o2*offset
  const x0=-q/b, y0=p/a, A=1-x0, B=-y0, w=Math.sqrt(Math.abs(a*b)), k=Math.sqrt(Math.abs(a/b))
  const [cos,sin]=flip ? [Math.cosh(w*t),Math.sinh(w*t)] : [Math.cos(w*t),Math.sin(w*t)]
  return flip ? { x:x0+A*cos+k*B*sin, y:y0+B*cos+A*sin/k } : { x:x0+A*cos-k*B*sin, y:y0+B*cos+A*sin/k }
}
function circle({ t, flip },limit){
  const all=signs(4).map(corner=>({ corner, ...orbit(t,corner,limit,flip) })).sort((m,n)=>m.x-n.x)
  const ideal=orbit(t,undefined,limit,flip)
  const only=mask=>Math.max(...signs(4).map(c=>Math.abs(orbit(t,c.map((s,i)=>mask[i]?s:0),limit,flip).x-ideal.x)))
  const wrap=r=>Math.atan2(Math.sin(r),Math.cos(r))
  const radius=all.map(({x,y})=>Math.hypot(x,y)-1), phase=all.map(({x,y})=>wrap(Math.atan2(y,x)-t))
  return { ideal:ideal.x, lo:all[0].x, hi:all.at(-1).x, corners:{ lo:all[0].corner, hi:all.at(-1).corner },
    radius:[Math.min(...radius),Math.max(...radius)], phase:[Math.min(...phase),Math.max(...phase)],
    causes:[['時定数の誤差（±1 % と仮定）',only([1,1,0,0])],['TL072C の入力のずれ（時間とともに回る）',only([0,0,1,1])]] }
}
export const FORMULAS={
  difference:{ label:'2(a − b)', solve:difference, exact:({a,b},d)=>operate(number('2',d),'*',operate(a,'-',b,d),d) },
  product:{ label:'a × b', solve:product, exact:({a,b},d)=>operate(a,'*',b,d) },
  circle:{ label:'円を描く', solve:circle }
}

/**
 * 同じ式を 2 つの層で計算し、測定記録だけを通して比べる。
 * where: 誤差の幅のどこに実物があるとみなすか（lo / mid / hi）。arrives: 届く答え（ok / missing / saturated / late）。
 * fault: わざと入れる誤り（none / flip = 片方の符号が逆 / half = 尺度が半分）。
 */
export function compare({ formula='difference', a='0.75', b='0.25', t=0, part='AD633', limit='max', where='mid', arrives='ok', fault='none', digits=8 }){
  const f=FORMULAS[formula], turning=formula==='circle', da=turning?null:number(a,digits), db=turning?null:number(b,digits)
  const stop=reason=>({ digital:dark(reason), analog:dark(reason), reason, verdict:'stopped' })
  if(turning ? !(t>=0 && t<=10) : da.reason||db.reason) return stop(turning?'time':da.reason||db.reason)
  const x=turning ? { t } : { a:toNumber(da), b:toNumber(db), part }
  if(!turning && (Math.abs(x.a)>1 || Math.abs(x.b)>1)) return stop('input')

  const model=f.solve(x,limit)
  const exact=!turning ? f.exact({ a:da, b:db },digits)
    : t ? { ...roundTo(fromNumber(model.ideal),12), rounded:true } : { ...ratio(1), rounded:false }
  const digital=show(exact,{ irrational:turning && t>0 })

  // 実物の側。配線を誤ったときだけ、モデルと違う式で動く。
  const real=fault==='flip' ? f.solve({ ...x, flip:true },limit) : model
  const volts=(where==='mid' ? real.ideal : real[where])/(fault==='half'?2:1)
  const key={ generation:1, trial:2, channel:formula, unit:'1', scale:SCALE, offset:ratio(0), clock:'ticks' }
  const trial=openTrial({ key, first:100, last:110, low:ADC.low, high:ADC.high })
  const received=trial.receive({ key:arrives==='late' ? { ...key, trial:1 } : key, acquired:105, origin:'simulated',
    status:arrives==='late' ? 'ok' : arrives, raw:arrives==='ok'||arrives==='late' ? Math.max(-1e9,Math.min(1e9,Math.round(volts*131072/5))) : null })

  const step=5/262144, causes=[...model.causes,['A/D の刻みの半分（16 bit、幅 ±12.5 V と仮定）',step]]
  const error=Math.max(model.hi-model.ideal,model.ideal-model.lo)+step
  const out={ model, exact, digital, causes, error, received, record:trial.result, key }
  const value=trial.value
  if(!value) return { ...out, analog:dark(trial.result?.status ?? 'missing'), reason:trial.result?.status ?? 'missing', verdict:'stopped' }

  const e=fromNumber(error), lo=ratio(value.n*e.d-e.n*value.d,value.d*e.d), hi=ratio(value.n*e.d+e.n*value.d,value.d*e.d)
  const gap=Math.abs(toNumber(ratio(value.n*exact.d-exact.n*value.d,value.d*exact.d)))
  Object.assign(out,{ value, lo, hi, gap })
  if(gap>error) return { ...out, analog:dark('disagree'), reason:'disagree', verdict:'disagree' }
  const k=trusted(lo,hi), analog=showTrusted(value,k)
  return { ...out, k, analog, reason:analog.reason, verdict:'agree' }
}
