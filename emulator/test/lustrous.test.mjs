import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, compare, fromNumber, number, operate, openTrial, orbit, ratio, show, showTrusted, toNumber, trusted } from '../lustrous.mjs'

const shown=(text,digits)=>{ const s=show(calculate(text,digits)); return [s.text,s.lamp] }
const over=(n,digits=8)=>operate(number('1',digits),'/',number(n,digits),digits)

// 期待値は LustrousSignalProcessor 01f1eb4 の number_rule.py の 12 例。
// 灯は問い 15（正確・丸め・無理数またはアナログ）、10⁻⁶ より小さい値は問い 16（接頭辞 n）で読み替えた。
test('十進の 12 例が、手で書いた形と灯に一致する',()=>{
  assert.deepEqual(shown('1500'),['____1500',1])
  assert.deepEqual(shown('1 ÷ 3'),['333.33333 m',2])
  assert.deepEqual(shown('1 ÷ 3 × 3'),['_______1',1])
  assert.deepEqual(shown('1500 ＋ 0.5'),['1.5005000 K',1])
  assert.deepEqual(shown('1500 + 0.5 + 0.5'),['____1501',1])
  assert.deepEqual(shown('7 / 2 * 2'),['_______7',1])
  assert.deepEqual(shown('99,999,999 + 1'),['100.00000 M',2])
  assert.deepEqual(shown('99999999 + 1 - 1'),['99.999999 M',2])
  assert.deepEqual(shown('41152263 × 3'),['123.45679 M',2])
  assert.deepEqual(shown('1 ÷ 99999999'),['10.000000 n',2])
  const sum=(a,b)=>{ const s=show(operate(over(a),'+',over(b))); return [s.text,s.lamp] }
  assert.deepEqual(sum('9999','10001'),['200.00000 µ',2])
  assert.deepEqual(sum('99999','99998'),['20.000300 µ',2])
})

test('1 ＋ 1/2 ＋ … は 1/18 まで正確で、1/19 を足すと丸めに移る',()=>{
  let h=number('0'), n=0
  while(!h.rounded) h=operate(h,'+',over(String(++n)))
  assert.equal(n,19)
})

test('入力した順に計算し、負の数と 0 と異常を分ける',()=>{
  assert.deepEqual(shown('2+3×4'),['______20',1])
  assert.deepEqual(shown('5 − −3'),['_______8',1])
  assert.deepEqual(shown('3-3'),['_______0',1])
  assert.deepEqual(shown('0-1500'),['-____1500',1])
  assert.deepEqual(shown('0-1500.5'),['-1.5005000 K',1])
  const half=operate(number('-1'),'/',number('2')), other=over('2')
  assert.deepEqual([show(operate(half,'+',other)).text,show(operate(half,'+',other)).lamp],['_______0',1])
  const broken=calculate('1÷0+5')
  assert.equal(broken.reason,'zero'); assert.equal(broken.steps.length,2)
  assert.equal(show(broken).tubes.some(t=>t.digit),false)
  for(const bad of ['','1+','÷3','1..2','2(3)','x']) assert.equal(calculate(bad).reason,'syntax',bad)
})

test('内部で丸めた印は、引いて 0 になっても消えない',()=>{
  const v=calculate('99999999+1-100000000')
  assert.deepEqual([v.n,v.rounded,show(v).text,show(v).lamp],[0n,true,'0',2])
})

test('内部の桁数は 8・12・16 桁で変わり、答えと灯が変わる',()=>{
  assert.deepEqual(['99999999+1','1000000×1000000','123456789-123456788'].map(s=>[8,12,16].map(d=>calculate(s,d).rounded)),
    [[true,false,false],[true,true,false],[true,false,false]])
  assert.deepEqual(shown('123456789-123456788',12),['_______1',1])
  assert.deepEqual(shown('100000000',12),['100.00000 M',1])
  assert.deepEqual(shown('123456789',12),['123.45679 M',2])
})

test('持てる数の両端と、その外',()=>{
  // 整数の形は 10⁸ 未満まで。ちょうど 10⁸ は値を失わないので、形だけが変わる（灯は仮、要件 9.2 節コ）。
  assert.deepEqual(shown('99999999',12),['99999999',1])
  assert.deepEqual(shown('100000000',12),['100.00000 M',1])
  assert.deepEqual(shown('99999999000000'),['99999999 M',2])
  assert.deepEqual(shown('99999999000000',16),['99999999 M',1])
  assert.deepEqual(shown('99999999500000',16),['99999999 M',2])
  assert.equal(calculate('100000000000000',16).reason,'over')
  assert.deepEqual(shown('0.0000000000001',16),['0.0001000 n',1])
  assert.deepEqual(shown('0.000000000001234567',16),['0.0012346 n',2])
  assert.equal(calculate('0.00000000000009',16).reason,'under')
  assert.equal(calculate('0.0000001÷10000000').reason,'under')
})

test('信じてよい桁は、区間の両端が同じ表示に丸まる桁まで',()=>{
  const k=(a,b)=>trusted(ratio(a,10000n),ratio(b,10000n))
  assert.equal(k(3324n,3333n),2)
  assert.equal(k(3329n,3334n),3)
  assert.equal(k(14490n,14501n),3)       // 2 桁では 1.4 と 1.5 に割れるが、3 桁ではどちらも 1.45
  assert.equal(k(-10n,10n),0)
  assert.equal(k(2300n,2700n),0)
  const text=(n,d,digits)=>showTrusted(ratio(n,d),digits).text
  assert.deepEqual([text(1,3,3),text(1,3,2),text(1,3,1),text(-1,1,2),text(1,300,1),text(25,1000,2)],['333 m','0.33','0.3','-1.0','3 m','25 m'])
})

const key=(over={})=>({ generation:1, trial:2, channel:'U', unit:'V', scale:ratio(1,4), offset:ratio(0), clock:'ticks', ...over })
const trial=()=>openTrial({ key:key(), first:100, last:110, low:-2, high:2 })
const reply=(over={})=>({ key:key(), acquired:105, status:'ok', raw:0, origin:'simulated', ...over })

test('測定記録は、正常な 0・未取得・範囲外・飽和を見分ける',()=>{
  const t=trial()
  assert.equal(t.receive(reply({ status:'missing', raw:null })),'missing'); assert.equal(t.value,null)
  assert.equal(t.receive(reply()),'ok'); assert.deepEqual(t.value,{ n:0n, d:1n })
  assert.equal(t.receive(reply({ raw:1 })),'closed'); assert.deepEqual(t.value,{ n:0n, d:1n })
  for(const [r,want] of [[reply({ status:'range', raw:null }),'range'],[reply({ status:'saturated', raw:2 }),'saturated'],[reply({ raw:3 }),'range'],[reply({ raw:-3 }),'range']]){
    const u=trial()
    assert.equal(u.receive(r),want); assert.equal(u.value,null)
    assert.equal(u.receive(reply()),'closed'); assert.equal(u.value,null)
  }
})

test('条件の違う応答と、形の壊れた応答を採らない',()=>{
  for(const over of [{ generation:0 },{ trial:1 },{ channel:'I' },{ unit:'A' },{ scale:ratio(1,2) },{ offset:ratio(1,2) },{ clock:'ms' }]){
    const t=trial()
    assert.equal(t.receive(reply({ key:key(over) })),'mismatch'); assert.equal(t.result,null)
    assert.equal(t.receive(reply()),'ok')
  }
  for(const bad of [{ acquired:105.5 },{ acquired:'105' },{ origin:'' },{ origin:null },{ status:'fine' },{ raw:null },{ raw:.5 }]) assert.equal(trial().receive(reply(bad)),'invalid')
  assert.deepEqual([99,100,110,111].map(acquired=>trial().receive(reply({ acquired }))),['time','ok','ok','time'])
  assert.throws(()=>openTrial({ key:key({ scale:ratio(0) }), first:0, last:1, low:0, high:1 }),RangeError)
  assert.throws(()=>openTrial({ key:key(), first:2, last:1, low:0, high:1 }),RangeError)
})

// 上下の端は、抵抗 4 本の 16 通りを Python の分数で別に計算した値。
test('2(a − b) の誤差の幅は、別に計算した両端と一致する',()=>{
  const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12,x+' '+y)
  const r=compare({})
  near(r.model.lo,0.995001998001998); near(r.model.hi,1.005002002002002)
  assert.deepEqual([r.digital.text,r.digital.lamp,r.analog.text,r.analog.lamp,r.verdict],['_______1',1,'1',3,'agree'])
  const typ=compare({ a:'0.25', b:'0.75', limit:'typ' })
  near(typ.model.lo,-1.0035695585215092); near(typ.model.hi,-0.9964362192622439); assert.equal(typ.analog.text,'-1.0')
})

test('円の厳密解は、別の数値積分（RK4）と一致する',()=>{
  const near=(p,x,y)=>assert.ok(Math.hypot(p.x-x,p.y-y)<1e-9,JSON.stringify(p))
  near(orbit(10),Math.cos(10),Math.sin(10))
  near(orbit(10,[1,1,1,1]),-0.7829500007920235,-0.6239265919312194)
  near(orbit(10,[1,-1,1,-1]),-0.8380291475425377,-0.5358276311741647)
  near(orbit(10,[-1,-1,-1,1]),-0.8906372690484422,-0.45990632513531765)
  const { model }=compare({ formula:'circle', t:10 })
  assert.ok(Math.abs(model.lo+0.8915615839867685)<1e-9 && Math.abs(model.hi+0.7781863595484816)<1e-9)
})

test('誤差の幅のどこに実物があっても、正しい配線なら食い違いにしない',()=>{
  for(const formula of ['difference','product','circle']) for(const part of ['AD633','AD734A']) for(const limit of ['typ','max']) for(const where of ['lo','mid','hi'])
    for(const [a,b,t] of [['0.5','0.5',1],['0.75','0.25',3.3],['-0.4','0.05',10],['0','0',0]]){
      const r=compare({ formula, part, limit, where, a, b, t })
      assert.equal(r.verdict,'agree',JSON.stringify({ formula, part, limit, where, a, b, t }))
      if(r.k) assert.ok(toNumber(r.lo)<=toNumber(r.exact) && toNumber(r.exact)<=toNumber(r.hi))
    }
})

test('信じてよい桁が無いときは、数字を消して理由を出す',()=>{
  const zero=compare({ a:'0.75', b:'0.75' })
  assert.deepEqual([zero.digital.text,zero.analog.text,zero.reason,zero.verdict],['_______0','','unsure','agree'])
  assert.equal(compare({ formula:'product', a:'0.5', b:'0.5' }).reason,'unsure')
  assert.equal(compare({ formula:'product', a:'0.5', b:'0.5', part:'AD734A' }).analog.text,'0.25')
})

test('わざと入れた誤りを見つけて止まる',()=>{
  const run=o=>{ const r=compare(o); return [r.verdict,r.reason,r.analog.tubes.some(t=>t.digit)] }
  assert.deepEqual(run({ a:'0.5', b:'0.25', fault:'half' }),['disagree','disagree',false])
  assert.deepEqual(run({ a:'0.25', b:'0.125', fault:'flip' }),['disagree','disagree',false])
  assert.deepEqual(run({ fault:'flip' }),['stopped','range',false])
  assert.deepEqual(run({ formula:'product', a:'0.5', b:'0.5', fault:'flip' }),['disagree','disagree',false])
  assert.deepEqual(run({ formula:'circle', t:10, fault:'flip' }),['stopped','range',false])
  // b が 0 なら符号の誤りは答えに出ない。見つからないことも確かめておく。
  assert.equal(run({ a:'0.25', b:'0', fault:'flip' })[0],'agree')
})

test('届かない・飽和・前の試行の答えでは、前の値も 0 も出さない',()=>{
  const run=o=>{ const r=compare(o); return [r.received,r.reason,r.analog.text,r.digital.text] }
  assert.deepEqual(run({ arrives:'missing' }),['missing','missing','','_______1'])
  assert.deepEqual(run({ arrives:'saturated' }),['saturated','saturated','','_______1'])
  assert.deepEqual(run({ arrives:'late' }),['mismatch','missing','','_______1'])
  assert.deepEqual(run({ a:'1', b:'0' }),['range','range','','_______2'])
  assert.equal(compare({ a:'1.5' }).reason,'input')
  assert.equal(compare({ a:'abc' }).reason,'syntax')
  assert.equal(compare({ formula:'circle', t:11 }).reason,'time')
})

test('円の cos は有理数で表せないので、十進の層も 3 段目の灯になる',()=>{
  const r=compare({ formula:'circle', t:10 })
  assert.deepEqual([r.digital.text,r.digital.lamp],['-839.07153 m',3])
  assert.deepEqual([compare({ formula:'circle', t:0 }).digital.text,compare({ formula:'circle', t:0 }).digital.lamp],['_______1',1])
})

test('倍精度と分数を往復しても値が変わらない',()=>{
  for(const x of [0,1,-1,.1,1/3,1e-5,-123456.789]) assert.equal(toNumber(fromNumber(x)),x)
  assert.throws(()=>fromNumber(NaN),RangeError)
})
