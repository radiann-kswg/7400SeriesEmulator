// 自作 CPU のカードと、CPU の全回路を展開した回路の試験。期待値は、カードは card.json と動作の定義、CPU は検証例の表から取る。
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as edit from '../sandbox.mjs'
import {open as simulate,run} from '../timed.mjs'
import {models} from '../cpu.mjs'
import palette from '../palette.json' with {type:'json'}

const file=p=>new URL('../../'+p,import.meta.url)
const ready=['structures/js/index.mjs','series4000/docs/design/pinouts.json','collection/seriesK1/overview','collection/seriesVariousDIP/overview',
  ...Object.keys(palette.cards).map(p=>p+'/card.json')].every(p=>existsSync(file(p)))
const [starter,library]=ready ? await Promise.all([import('../starter.mjs'),import('../catalog.mjs')]) : []
const icTest=(name,f)=>test(name,{skip:ready ? false : 'サブモジュールが未取得'},f)

icTest('every card either opens with the wiring of its card.json or says why it cannot',async()=>{
  const catalog=new Map(library.list().map(p=>[p.id,p]))
  assert.deepEqual(['SN74ALS240AN','SN7489N','DM9602N',undefined].map(starter.familyOf),['ALS','TTL',undefined,undefined])   // 読めない型番を標準 TTL にしない
  const {cards}=starter.list(), closed=new Map(cards.filter(c=>c.reason).map(c=>[c.id,c.reason]))
  assert.deepEqual([cards.length,[...closed.keys()]],[19,['card-7400sCCP8-clk','card-7400sCCP8-pmem']])
  assert.match(closed.get('card-7400sCCP8-pmem'),/6264.*MAX691A/)
  await assert.rejects(starter.open('card-7400sCCP8-clk'),/74x124/)
  for (const [i,path] of Object.keys(palette.cards).entries()) {
    if (cards[i].reason) continue
    const doc=edit.normalize(await starter.open(cards[i].id)), source=JSON.parse(readFileSync(file(path+'/card.json'))).components.filter(c=>c.part)
    assert.deepEqual(doc.parts.map(p=>[p.ref,p.ic]),source.map(c=>[c.ref,c.part]))
    const uses=net=>source.flatMap(c=>Object.values(c.pins)).filter(n=>n===net).length
    for (const [k,p] of doc.parts.entries()) {
      for (const [pin,net] of Object.entries(p.pins)) assert.equal(net,source[k].pins[pin],cards[i].id+' '+p.ref+'.'+pin)
      // 載せなかった端子は、電源・未接続か、IC の間では 1 か所にしか出てこない線だけ。
      for (const [pin,net] of Object.entries(source[k].pins)) if (!(pin in p.pins)) assert.ok(['VCC','GND','NC'].includes(net) || uses(net)===1,cards[i].id+' '+p.ref+'.'+pin+' '+net)
    }
    assert.equal(run(doc,library).status,'settled',cards[i].id)
    const spots=Object.values(doc.layout).map(String)
    assert.equal(new Set(spots).size,spots.length)
    // 論理シンボルは DIP より背が高いことがある。どちらの形でも、名札（24）と下の注記（17）を含めて重ならない。
    const boxes=doc.parts.map(p=>{ const h=[edit.dipHeight(catalog.get(p.ic).pins.length),library.symbol(p.ic).reduce((s,u)=>s+edit.unitHeight(u),0)]; return {x:doc.layout[p.ref][0],y:doc.layout[p.ref][1]-24,h:Math.max(...h)+24+17} })
    for (const [i,a] of boxes.entries()) for (const b of boxes.slice(i+1)) assert.ok(a.x!==b.x || a.y+a.h<=b.y || b.y+b.h<=a.y,cards[i]?.id)
  }
})

icTest('the accumulator and register cards latch a byte on the rising edge',async()=>{
  const bits=(name,v)=>Object.fromEntries(Array.from({length:8},(_,i)=>[name+i,v>>i&1])), read=(f,name)=>Array.from({length:8},(_,i)=>f.values[name+i])
  for (const [id,clock,d,q,extra] of [['card-7400sCCP8-acc','ACK','R','A',{}],['card-7400sCCP8-reg8_574','CLK','D','Q',{OE_n:0}]]) {
    const doc={...await starter.open(id),events:[{...extra,...bits(d,0xa5),[clock]:0},{[clock]:1},bits(d,0x3c),{[clock]:0},{[clock]:1}]}
    const {frames}=run(doc,library), want=v=>Object.values(bits('',v))
    assert.deepEqual(frames.map(f=>read(f,q)),[Array(8).fill('X'),want(0xa5),want(0xa5),want(0xa5),want(0x3c)],id)
  }
})

// CPU: 検証の表の全行・全出力と比べる。実物の IC のレジスタは初期値を持たないので、書き込むまでの X だけは表と違ってよい。
const BREAK={td4:'carry',ttm8:'sp0',x5y2dp:'OutU6','7400sccp8':'acc1'}
for (const [id,rows] of [['td4',32],['ttm8',38],['x5y2dp',178],['7400sccp8',174]]) icTest('the whole '+id+' runs its verified table in the sandbox',async()=>{
  const {doc,suite,levels,net}=await starter.machine(id), name=doc.title.replace(' の全回路','')
  // 理想の素子で代えた所と、載せていない組を、開いた画面の説明で明かす。
  const ics=doc.parts.filter(p=>p.ic).length
  assert.ok(doc.parts.every(p=>Boolean(p.ic)!==/^G\d+$/.test(p.ref)))
  assert.match(doc.note,RegExp((ics ? '（'+name+' .*）の '+ics+' 個だけ' : '実際の IC は使わず')+'.*理想の論理素子 '+(doc.parts.length-ics)+' 個'))
  assert.equal(doc.note.includes('乗算の組は載せていません'),(await models[id]()).length>1)
  const compare=doc=>{
    const sim=simulate(doc,library), count={same:0,unknown:new Set(),wrong:0}
    suite.rows.forEach((row,i)=>{
      const f=sim.advance(levels[i])
      assert.equal(f.status,'settled')
      for (const n of suite.outputs) { const v=f.values[net(n)]; if (v===row[n]) count.same++; else if (v==='X') count.unknown.add(net(n)); else count.wrong++ }
    })
    return count
  }
  const good=compare(edit.normalize(doc)), registers=new Set(doc.parts.filter(p=>p.ic).flatMap(p=>Object.values(p.pins)))
  assert.deepEqual([suite.rows.length,good.wrong],[rows,0])
  assert.ok(good.same>0 && [...good.unknown].every(n=>registers.has(n)),[...good.unknown].join())
  // 1 本の入力をつなぎ違えると、表と食い違う。
  const bad=structuredClone(doc), part=bad.parts.find(p=>p.out===BREAK[id] || p.ref===BREAK[id])
  if (part.ic) part.pins[2]='CLK'; else part.in[0]='CLK'
  assert.ok(compare(bad).wrong>0)
})
