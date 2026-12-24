import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {simulate} from '../engine.mjs'
import {open,plain,run,wirable} from '../timed.mjs'
import * as edit from '../sandbox.mjs'
import {moments,readout} from '../observe.mjs'

const example=id=>JSON.parse(readFileSync(new URL('../examples/'+id+'.json',import.meta.url)))
// IC を使う試験はサブモジュールが要る。無い環境では素の部品の試験だけを動かす。
const ready=['structures/js/index.mjs','series4000/docs/design/pinouts.json','collection/seriesK1/overview','collection/seriesVariousDIP/overview']
  .every(p=>existsSync(new URL('../../'+p,import.meta.url)))
const library=ready ? await import('../catalog.mjs') : null
const icTest=(name,f)=>test(name,{skip:ready ? false : 'サブモジュールが未取得'},f)

test('zero-delay parts reproduce the delta engine step by step',()=>{
  const brief=f=>f.changes.map(c=>[c.delta,c.net,c.before,c.after])
  for (const id of ['nand','bus','ripple','feedback']) {
    const doc=example(id), a=simulate(doc), b=run(doc)
    assert.equal(b.status,a.status,id)
    a.frames.forEach((f,i)=>{
      assert.deepEqual(brief(b.frames[i]),brief(f),id)
      assert.deepEqual(b.frames[i].values,f.values,id)
    })
    if (a.status==='unsettled') assert.deepEqual(brief(b.frames.at(-1)),brief(a),id)
  }
})

test('invalid circuits are rejected',()=>{
  const nand={ref:'U1',model:'NAND',in:['A','B'],out:'Y'}, doc={inputs:['A','B'],parts:[nand],events:[{A:0}]}
  assert.throws(()=>run({...doc,parts:[nand,nand]}),/Duplicate part/)
  assert.throws(()=>run({...doc,parts:[{...nand,in:['A','C']}]}),/Unknown net/)
  assert.throws(()=>run({...doc,parts:[{ref:'U1',ic:'74x00',pins:{}}]}),/IC の一覧/)
  assert.throws(()=>run({...doc,delay:'min'}),/Invalid delay/)
  assert.throws(()=>run({...doc,events:[{Y:1}]}),/Not an input/)
})

const pinsOf=id=>library.list().find(p=>p.id===id).pins
// 端子名 → ネットで結線する。ネット名は端子番号から作る。
const wire=(id,extra={})=>{
  const pins=pinsOf(id).filter(p=>!['power','ground','nc','expander'].includes(p.direction))
  const ins=pins.filter(p=>p.direction==='input'), outs=pins.filter(p=>p.direction!=='input')
  return {ins,outs,doc:{inputs:ins.map(p=>'P'+p.pin),step:100000,
    parts:[{ref:'U1',ic:id,pins:Object.fromEntries(pins.map(p=>[p.pin,'P'+p.pin]))}],...extra}}
}

// 期待値は資料の式から端子名で書く。仮想 IC の結線は参照しない。
const and=(...a)=>a.every(Boolean), or=(...a)=>a.some(Boolean), xor=(a,b)=>a!==b
const quad=f=>v=>({J:f(v.A,v.B),K:f(v.C,v.D),L:f(v.E,v.F),M:f(v.G,v.H)})
const tri=f=>v=>({J:f(v.A,v.B,v.C),K:f(v.D,v.E,v.F),L:f(v.G,v.H,v.I)})
const dual=f=>v=>({J:f(v.A,v.B,v.C,v.D),K:f(v.E,v.F,v.G,v.H)})
const hex=f=>v=>({G:f(v.A),H:f(v.B),I:f(v.C),J:f(v.D),K:f(v.E),L:f(v.F)})
const all=v=>['A','B','C','D','E','F','G','H'].map(n=>v[n])
const no=f=>(...a)=>!f(...a)
const formulas={
  '4001':quad(no(or)),'4011':quad(no(and)),'4030':quad(xor),'4070':quad(xor),'4071':quad(or),'4077':quad(no(xor)),'4081':quad(and),'4093':quad(no(and)),
  '4002':dual(no(or)),'4012':dual(no(and)),'4072':dual(or),'4082':dual(and),
  '4023':tri(no(and)),'4025':tri(no(or)),'4073':tri(and),'4075':tri(or),
  '4049':hex(a=>!a),'4069':hex(a=>!a),'40106':hex(a=>!a),'4050':hex(a=>a),
  '4068':v=>({J:!and(...all(v)),K:and(...all(v))}),'4078':v=>({J:!or(...all(v)),K:or(...all(v))}),
  '40107':v=>({C:and(v.A,v.B) ? false : 'Z',F:and(v.D,v.E) ? false : 'Z'}),
  'К155ЛА2':v=>({Y:!and(...all(v))}),
  'К155ЛР1':v=>({'1Y':!or(and(v['1A'],v['1B']),and(v['1C'],v['1D'])),'2Y':!or(and(v['2A'],v['2B']),and(v['2C'],v['2D']))}),
  'К131ЛР3':v=>({Y:!or(and(v.A,v.B),and(v.C,v.D),and(v.E,v.F),and(v.G,v.H,v.I))}),
  'ULN2003A':v=>Object.fromEntries([1,2,3,4,5,6,7].map(i=>[i+'C',v[i+'B'] ? false : 'Z'])),
  'К155ИД1':v=>{ const n=v.A+2*v.B+4*v.C+8*v.D; return Object.fromEntries([...Array(10).keys()].map(i=>['Y'+i,n===i ? false : 'Z'])) },
}

icTest('composed parts follow the datasheet formulas on every pin',()=>{
  for (const [id,formula] of Object.entries(formulas)) {
    const {ins,outs,doc}=wire(id), sim=open(doc,library), n=ins.length
    // 8 入力までは全組合せ、それより多い型番は 1 本ずつと擬似乱数の組。
    const rows=n<=8 ? [...Array(2**n).keys()] : [0,2**n-1,...ins.map((_,i)=>1<<i),...ins.map((_,i)=>(2**n-1)^(1<<i)),...Array.from({length:200},(_,i)=>(i*2654435761>>>0)%2**n)]
    for (const row of rows) {
      const bits=ins.map((_,i)=>row>>i&1)
      const {values,status}=sim.advance(Object.fromEntries(ins.map((p,i)=>['P'+p.pin,bits[i]])))
      assert.equal(status,'settled')
      const expected=formula(Object.fromEntries(ins.map((p,i)=>[p.name,bits[i]])))
      for (const p of outs) {
        const want=expected[p.name]
        assert.notEqual(want,undefined,id+' '+p.name)
        assert.equal(values['P'+p.pin],want==='Z' ? 'Z' : Number(want),id+' '+p.name+' row '+row)
      }
    }
  }
  const covered=new Set([...Object.keys(formulas),'4013','4027'])
  assert.deepEqual(library.list().filter(p=>p.use && p.system!=='74' && !covered.has(p.id)).map(p=>p.id),[])
})

// 2026-12-24 の不具合: 1 番が出力の 14 型番で、1 番が L のとき X になっていた（内部の定数 1 と名前がぶつかっていた）。
icTest('every 74 part gives the same outputs as the bare virtual IC',async()=>{
  const {Circuit}=await import('../../structures/js/index.mjs')
  // 入出力端子を持つ型番は、浮いた側の読み方が族で変わるので別の試験で見る。
  for (const {id,pins} of library.list().filter(p=>p.use && p.system==='74' && p.pins.every(q=>q.direction!=='inout'))) {
    const {ins,doc}=wire(id), sim=open(doc,library), bare=new Circuit(), chip=bare.add('U',id)
    const outs=pins.filter(p=>['output','tri_state','open_collector'].includes(p.direction))
    for (let row=0;row<64;row++) {
      const bits=ins.map((_,i)=>row===0 ? 0 : row===1 ? 1 : (Math.imul(row*97+i*31+1,2654435761)>>>17)&1)
      const {values}=sim.advance(Object.fromEntries(ins.map((p,i)=>['P'+p.pin,bits[i]])))
      ins.forEach((p,i)=>bare.drive(chip.net(p.pin),bits[i])); bare.step()
      for (const p of outs) assert.equal(values['P'+p.pin],[0,1,'X','Z'][chip.read(p.pin)],id+' pin '+p.pin+' row '+row)
    }
  }
})
icTest('a 74x02 output on pin 1 reaches both levels',()=>{
  const f=run({inputs:['A','B'],parts:[{ref:'U1',ic:'74x02',pins:{1:'Y',2:'A',3:'B'}}],events:[{A:0,B:0},{A:1},{A:0,B:1},{A:1}]},library).frames
  assert.deepEqual(f.map(x=>x.values.Y),[1,0,0,0])
})

icTest('4013 and 4027 follow their function tables',()=>{
  const drive=(id,steps)=>{
    const {ins,doc}=wire(id), sim=open(doc,library), pin=n=>'P'+pinsOf(id).find(p=>p.name===n).pin
    let last
    return steps.map(s=>{ last=sim.advance(Object.fromEntries(Object.entries(s).map(([n,v])=>[pin(n),v]))).values
      return ''+last[pin('Q1')]+last[pin('/Q1')] })
  }
  assert.deepEqual(drive('4013',[{SET1:0,RESET1:0,CLK1:0,D1:1},{CLK1:1},{D1:0},{CLK1:0},{CLK1:1},{SET1:1},{RESET1:1},{SET1:0}]),
    ['XX','10','10','10','01','10','11','01'])
  assert.deepEqual(drive('4027',[{SET1:0,RESET1:1,CLK1:0,J1:1,K1:1},{RESET1:0},{CLK1:1},{CLK1:0},{CLK1:1},{CLK1:0,J1:1,K1:0},{CLK1:1},{CLK1:0,J1:0},{CLK1:1},{CLK1:0,K1:1},{CLK1:1},{SET1:1,RESET1:1}]),
    ['01','01','10','10','01','01','10','10','10','10','01','11'])
})

icTest('every timing row names real pins and reaches every output of the part',()=>{
  const parts=new Map(library.list().filter(p=>p.use).map(p=>[p.id,p]))
  for (const [id,byFamily] of Object.entries(library.timing)) {
    const part=parts.get(id)
    assert.ok(part,id)
    const ins=part.pins.filter(p=>['input','inout'].includes(p.direction)).map(p=>plain(p.name))
    const outs=part.pins.filter(p=>!['input','power','ground','nc','expander'].includes(p.direction)).map(p=>plain(p.name))
    for (const [family,sheet] of Object.entries(byFamily)) {
      assert.ok(sheet.device && sheet.doc && sheet.page && sheet.url.startsWith('https://'),id)
      assert.ok(part.families.includes(family),id+' '+family)
      const hit=new Set()
      for (const row of sheet.rows) {
        const test=RegExp('^(?:'+row.path+')$'), pairs=ins.flatMap(a=>outs.filter(b=>test.test(a+'>'+b)))
        assert.ok(pairs.length,id+' '+row.path)
        pairs.forEach(b=>hit.add(b))
        for (const [typ,max] of Object.values(row.ns)) assert.ok(max>0 && (typ===null || typ>0 && typ<=max),id+' '+row.path)
      }
      assert.deepEqual(outs.filter(b=>!hit.has(b)),[],id+' '+family)
    }
  }
})

icTest('delay follows family, supply, direction and typ or max',()=>{
  const at=(family,supply,delay)=>{
    const sim=open({inputs:['A','B'],supply,delay,parts:[{ref:'U1',ic:'74x00',family,pins:{1:'A',2:'B',3:'Y'}}]},library)
    sim.advance({A:0,B:1})
    return [{A:1},{A:0}].map(e=>sim.advance(e).path.ns)   // Y↓, Y↑
  }
  assert.deepEqual(at('HC',5,'typ'),[9,9])
  assert.deepEqual(at('HC',5,'max'),[23,23])
  assert.deepEqual(at('HC',2,'max'),[115,115])
  assert.deepEqual(at('HC',6,'typ'),[8,8])
  assert.deepEqual(at('TTL',5,'typ'),[7,11])
  assert.deepEqual(at('LS',5,'max'),[15,15])
  // 間は補わず、低い側の列で代用する。代用した値は足すが、合計とは言い切らない。
  const lent=(ic,supply)=>{
    const sim=open({inputs:['A','B'],supply,parts:[{ref:'U1',ic,pins:{1:'A',2:'B',3:'Y'}}]},library)
    sim.advance({A:0,B:1})
    const {path,unknown}=sim.advance({A:1})
    return [path.ns,path.known,unknown,Boolean(path.hops[0].borrowed),library.conditions(ic,ic==='4011' ? '4000B' : 'HC',supply).borrowed]
  }
  assert.deepEqual(lent('74x00',3.3),[null,45,true,true,true])
  assert.deepEqual(lent('4011',12),[null,60,true,true,true])
  assert.deepEqual(lent('4011',10),[60,60,false,false,false])
  assert.deepEqual(lent('74x00',5),[9,9,false,false,false])   // 4.5 V の列は 5 V±10 % で使える値として読む
  for (const [family,supply] of [['HC',1.8],['HC',12],['LS',4.5],['TTL',3.3]]) {   // 資料の範囲外は値を作らず、0 とも数えない
    assert.deepEqual(at(family,supply,'typ'),[null,null],family+supply)
    assert.equal(library.conditions('74x00',family,supply).delay,undefined)
  }
  assert.equal(library.conditions('74x00','HC',5).delay,4.5)
})

icTest('the slowest path adds up, and unsourced delays are named',()=>{
  const parts=[{ref:'U1',ic:'74x00',pins:{1:'A',2:'H',3:'M'}},{ref:'U2',ic:'74x04',pins:{1:'M',2:'Y'}},{ref:'U3',ic:'74x34',pins:{1:'Y',2:'Z1'}}]
  const sim=open({inputs:['A','H'],delay:'max',parts},library)
  sim.advance({A:0,H:1})
  const f=sim.advance({A:1})
  assert.deepEqual(f.path.hops.map(h=>[h.ref,h.from,h.to,h.ns,h.source]),
    [['U1','1','3',23,'sheet'],['U2','1','2',24,'sheet'],['U3','1','2',null,'missing']])
  assert.deepEqual([f.path.ns,f.path.known,f.path.from,f.path.to,f.missing.length,f.unknown],[null,47,'A','Z1',1,true])
  assert.deepEqual(f.changes.map(c=>[c.net,Boolean(c.unknown)]),[['A',false],['M',false],['Y',false],['Z1',true]])
})

// 74x34（HC）には照合した遅延がない。その先へ伝わる変化は、値のある IC を通っても「不明」のままにする。
icTest('an unknown delay spreads downstream, and stops at gates it does not reach',()=>{
  const parts=[
    {ref:'U1',ic:'74x34',pins:{1:'A',2:'M'}},
    {ref:'U2',ic:'74x00',pins:{1:'M',2:'B',3:'Y',4:'B',5:'B',6:'W'}},   // Y は M と B、W は B だけで決まる
    {ref:'U3',ic:'74x04',pins:{1:'Y',2:'Z1'}}]
  const sim=open({inputs:['A','B'],parts},library), known=f=>Object.fromEntries(f.changes.map(c=>[c.net,!c.unknown]))
  sim.advance({A:0,B:0})
  const both=sim.advance({A:1,B:1})
  assert.deepEqual(known(both),{A:true,B:true,M:false,Y:false,W:true,Z1:false})
  assert.deepEqual([both.unknown,both.path.to,both.path.ns],[true,'Z1',null])
  // 前の区間で整定した線は、次の入力では時刻の分かる入力として扱う。
  const calm=sim.advance({B:0})
  assert.deepEqual([calm.unknown,calm.path.ns,calm.missing.length],[false,18,0])
  assert.deepEqual(open({inputs:['A','B'],delay:'zero',parts},library).advance({A:1,B:1}).unknown,false)
})

icTest('floating pins read high on TTL and unknown on CMOS, and both are reported',()=>{
  for (const [family,y] of [['LS',0],['HC','X']]) {
    const f=run({inputs:['A','B'],parts:[{ref:'U1',ic:'74x00',family,pins:{1:'A',2:'B',3:'Y'}}],events:[{A:1,B:'Z'}]},library).frames[0]
    assert.equal(f.values.Y,y,family)
    assert.ok(f.diagnostics.some(d=>d.kind==='floating' && d.net==='B' && d.pin==='2'))
    assert.deepEqual(f.diagnostics.find(d=>d.kind==='open').pins,['4','5','9','10','12','13'])
  }
})

icTest('a floating side of a TTL transceiver reads high, and turning it around releases the reading',()=>{
  const bus=(family,data)=>open({inputs:['DIR','OE','A','B'],parts:[{ref:'U1',ic:'74x245',family,pins:{1:'DIR',19:'OE',2:'A',18:'B',...data}}]},library)
  const ls=bus('LS'), idle={OE:0,A:'Z',B:'Z'}
  assert.deepEqual([ls.advance({DIR:1,...idle}).values].map(v=>[v.A,v.B]),[['Z',1]])   // A が浮いて H、B へ出る
  assert.deepEqual([ls.advance({DIR:0}).values].map(v=>[v.A,v.B]),[[1,'Z']])
  assert.equal(ls.advance({B:0}).values.A,0)
  assert.equal(ls.advance({DIR:1,B:'Z'}).values.B,1)
  assert.equal(ls.advance({A:0}).values.B,0)
  assert.equal(bus('HC').advance({DIR:1,...idle}).values.B,'X')
})

icTest('a transceiver drives one side only, and a fight on the bus is reported',()=>{
  const doc={inputs:['DIR','OE','A','B'],parts:[{ref:'U1',ic:'74x245',pins:{1:'DIR',19:'OE',2:'A',18:'B'}}]}
  const sim=open(doc,library)
  assert.equal(sim.advance({DIR:1,OE:0,A:1,B:'Z'}).values.B,1)
  assert.equal(sim.advance({DIR:0,A:'Z',B:0}).values.A,0)
  assert.equal(sim.advance({OE:1}).values.A,'Z')
  const f=sim.advance({OE:0,A:1})
  assert.equal(f.values.A,'X')
  assert.deepEqual(f.diagnostics.find(d=>d.kind==='conflict').drivers,['U1.2','input.A'])
})

icTest('an input during propagation is moving, a ring never settles into one value',()=>{
  const chain={inputs:['A'],step:20,parts:[{ref:'U1',ic:'74x04',pins:{1:'A',2:'B',3:'B',4:'C',5:'C',6:'D'}}]}
  const sim=open({...chain,delay:'max'},library)
  assert.equal(sim.advance({A:0}).status,'moving')
  assert.equal(sim.advance({},1000).status,'settled')
  const ring=open({inputs:['EN'],step:1000,parts:[{ref:'U1',ic:'74x00',pins:{1:'EN',2:'Y',3:'Y'}}]},library)
  assert.equal(ring.advance({EN:0}).status,'settled')
  const f=ring.advance({EN:1})
  assert.equal(f.status,'moving')
  assert.deepEqual(f.changes.slice(1,4).map(c=>c.time-1000),[9,18,27])
})

icTest('family mixing is flagged only where the levels do not meet',()=>{
  const inverter=family=>family==='4000B' ? {ic:'4069'} : {ic:'74x04',family}
  const mixed=(a,b,extra={})=>{
    const doc={inputs:['A'],supply:5,...extra,parts:[{ref:'U1',...inverter(a),pins:{1:'A',2:'M'}},{ref:'U2',...inverter(b),pins:{1:'M',2:'Y'}}]}
    return library.check(open(doc,library),doc).map(d=>d.kind+(d.level ?? ''))
  }
  assert.deepEqual(mixed('LS','HC'),['levelH'])
  assert.deepEqual(mixed('LS','HCT'),[])
  assert.deepEqual(mixed('HC','LS'),[])
  assert.deepEqual(mixed('LS','HC',{pulls:{M:1}}),['pull'])
  assert.deepEqual(mixed('LS','HC',{pulls:{M:0}}),['levelH'])
  assert.deepEqual(mixed('LS','LS',{supply:3.3}),['supply','supply'])
  // 電源の範囲内でも、その電圧の値が資料になければ黙って通さない。
  for (const supply of [3.3,4.5]) assert.deepEqual(mixed('HC','4000B',{supply}),['unknown-level'])
  assert.deepEqual(mixed('HC','4000B',{supply:2}),['supply'])
  // 別の電圧の列での代用は、保証の判定に使わない。
  for (const [family,supply] of [['HC',3.3],['4000B',6],['4000B',12]]) assert.deepEqual(mixed(family,family,{supply}),['unknown-level'],family+supply)
  for (const [family,supply] of [['HC',2],['HC',4.5],['HC',5],['HC',6],['4000B',10],['LS',5],['HCT',5]]) assert.deepEqual(mixed(family,family,{supply}),[],family+supply)
  assert.equal(library.conditions('74x04','HC',5).levels,4.5)
  assert.equal(library.conditions('74x04','HC',3.3).levels,undefined)
  assert.deepEqual(mixed('H','H'),['unknown-level'])   // 照合していない族は、同じ族どうしでも電圧は不明
})

icTest('a level that is not guaranteed reads as X at the receiver only, while the wire keeps its value',()=>{
  const go=(a,b,extra={},more=[])=>{
    const sim=open({inputs:['A','EN'],...extra,parts:[{ref:'U1',ic:'74x04',family:a,pins:{1:'A',2:'M'}},{ref:'U2',ic:'74x04',family:b,pins:{1:'M',2:'Y'}},{ref:'U3',ic:'74x04',family:a,pins:{1:'M',2:'W'}},...more]},library)
    return [{A:0,EN:0},{A:1},{A:0,EN:1}].map(e=>sim.advance(e))
  }
  const see=f=>[f.values.M,f.values.W,f.values.Y]
  const mixed=go('LS','HC')
  assert.deepEqual(mixed.map(see),[[1,0,'X'],[0,1,1],[1,0,'X']])   // H だけが保証できない。L は届く
  const misreads=mixed.map(f=>f.diagnostics.filter(d=>d.kind==='misread').map(d=>[d.ref+'.'+d.pin,d.net,d.value]))
  assert.deepEqual(misreads[0],[['U2.1','M',1]])
  assert.deepEqual(mixed[0].diagnostics.find(d=>d.kind==='misread').to,{time:1000,delta:1})   // LS の 74x04 は遅延が不明なので Δ だけ進む
  assert.deepEqual(go('LS','HCT').map(see),[[1,0,0],[0,1,1],[1,0,0]])
  assert.deepEqual(go('LS','HC',{pulls:{M:1}}).map(see),[[1,0,0],[0,1,1],[1,0,0]])
  assert.deepEqual(go('H','HC').map(see),[[1,0,0],[0,1,1],[1,0,0]])   // 照合していない族は注意だけ
  // 保証できる H を出す HC の出力が加われば、X とは読まない。
  const helped=go('LS','HC',{},[{ref:'U4',ic:'74x125',family:'HC',pins:{1:'G',2:'EN',3:'M'}},{ref:'U5',ic:'74x04',family:'HC',pins:{1:'EN',2:'G'}}])
  assert.deepEqual(see(helped[2]),[1,0,0])
})

// К155ЛР1 は遅延の値があり、電圧は未照合。値は通すが、その接続を通った先の時刻だけを「不明」にする。
icTest('a connection with unchecked levels keeps the value but loses the time beyond it',()=>{
  const parts=[{ref:'U1',ic:'К155ЛР1',pins:{1:'A',13:'B',9:'A',10:'B',8:'M'}},{ref:'U2',ic:'74x00',pins:{1:'M',2:'B',3:'Y',4:'A',5:'B',6:'W'}}]
  const go=extra=>{ const sim=open({inputs:['A','B'],...extra,parts},library); sim.advance({A:0,B:1}); return sim.advance({A:1}) }
  const f=go({}), known=Object.fromEntries(f.changes.map(c=>[c.net,!c.unknown]))
  assert.deepEqual([f.values.M,f.values.Y,known],[0,1,{A:true,M:true,W:true,Y:false}])
  assert.deepEqual([f.path.to,f.path.ns,f.path.known>0,f.missing.length],['Y',null,true,0])
  assert.equal(go({delay:'zero'}).unknown,false)
})

// 抵抗で H に上がる時間は計算していない。下がる向きと、自分で H を保証できる出力が上げる向きは、時刻が分かる。
icTest('a level raised by a pull-up passes as H, with an unknown time and a note',()=>{
  const go=(family,pulls)=>{
    const sim=open({inputs:['A','B'],pulls,parts:[{ref:'U1',ic:'74x00',family,pins:{1:'A',2:'B',3:'M'}},{ref:'U2',ic:'74x04',pins:{1:'M',2:'Y'}}]},library)
    sim.advance({A:0,B:1})
    return [sim.issues.map(i=>i.kind),...[{A:1},{A:0}].map(e=>{ const f=sim.advance(e); return [f.values.M,f.values.Y,f.unknown,f.path.ns===null] })]
  }
  assert.deepEqual(go('LS',{M:1}),[['pull'],[0,1,false,false],[1,0,true,true]])
  assert.deepEqual(go('HC',{M:1}),[['pull'],[0,1,false,false],[1,0,false,false]])
  assert.deepEqual(go('HC',{}),[[],[0,1,false,false],[1,0,false,false]])
  assert.deepEqual(open({inputs:['A'],pulls:{VCC:1},parts:[{ref:'U1',ic:'74x00',pins:{1:'A',2:'VCC',3:'Y'}}]},library).issues,[])   // 電源への直結は抵抗ではない
  const bus=open({inputs:['A'],pulls:{Y:1},parts:[{ref:'U1',ic:'ULN2003A',pins:{1:'A',16:'Y'}}]},library)
  bus.advance({A:1})
  const up=bus.advance({A:0})
  assert.deepEqual([up.values.Y,up.unknown,bus.issues.map(i=>i.kind)],[1,true,['pull']])   // 開放形の出力が離れた
})

// 74 系の族を 2 つ混ぜた線で、読みが X のまま、または線の値が同じままの変化を調べる。
icTest('a receiver that keeps reading X still reports when the guarantee is lost and restored',()=>{
  const misread=f=>f.diagnostics.filter(d=>d.kind==='misread').map(d=>[d.pin,d.value,d.to!==null])
  const sim=open({inputs:['EN','D','S'],parts:[{ref:'U1',ic:'74x125',family:'LS',pins:{1:'EN',2:'D',3:'M'}},{ref:'U2',ic:'74x04',family:'HC',pins:{1:'M',2:'Y'}},{ref:'U3',ic:'74x125',family:'HC',pins:{1:'S',2:'L',3:'M'}}],pulls:{L:0}},library)
  const off=sim.advance({EN:1,D:1,S:1})
  assert.deepEqual([off.values.M,off.values.Y,misread(off)],['Z','X',[]])
  const weak=sim.advance({EN:0})          // 浮き（X と読む）→ 保証できない H（やはり X と読む）
  assert.deepEqual([weak.values.M,weak.values.Y,misread(weak)],[1,'X',[['1',1,false]]])
  const fight=sim.advance({S:0})          // 競合の X は、電圧の注意ではない
  assert.deepEqual([fight.values.M,misread(fight)],['X',[['1',1,true]]])
  assert.deepEqual(misread(sim.advance({D:1})),[])
})

icTest('a driver that takes over a wire without changing its value still passes on its time and doubt',()=>{
  const go=(ic,D,pins)=>{
    const sim=open({inputs:['A','F'],parts:[{ref:'U1',ic:'74x04',family:'LS',pins:{1:'A',2:'M'}},{ref:'U2',ic,family:'HC',pins},{ref:'U3',ic:'74x04',family:'HC',pins:{1:'M',2:'Y'}}],pulls:{D}},library)
    const before=sim.advance({A:0,F:1}), f=sim.advance({F:0})
    assert.deepEqual([before.values.M,before.values.Y,f.values.M,f.values.Y],[1,'X',1,0])
    return [f.changes.map(c=>c.net).join(),f.changes.at(-1).unknown ?? false,f.path.from,f.path.ns,f.path.hops.map(h=>h.ref).join(),f.missing.length]
  }
  // 保証できない LS の H に、HC の H が加わる。線 M は 1 のまま、受け側だけが X から 1 へ変わる。
  const open125=library.open({ic:'74x125',family:'HC',pins:{}},{supply:5,delay:'typ'}).delay(['1'],'3','Z',1).ns, not=library.open({ic:'74x04',family:'HC',pins:{}},{supply:5,delay:'typ'}).delay(['1'],'2',1,0).ns
  assert.deepEqual(go('74x125',1,{1:'F',2:'D',3:'M'}),['F,Y',false,'F',open125+not,'U2,U3',0])   // 前の入力 A からではなく、F から数える
  assert.deepEqual(go('74x240',0,{1:'F',2:'D',18:'M'}),['F,Y',true,'F',null,'U2,U3',1])          // HC の 74x240 には照合した遅延がない
})

icTest('К155 parts never borrow the 74 series conditions, and a max-only path says so',()=>{
  const doc=(ic,extra={})=>({inputs:['A','B'],supply:5,...extra,parts:[{ref:'U1',ic,pins:{1:'A',13:'B',9:'A',10:'B',8:'M'}},{ref:'U2',ic:'74x04',family:'LS',pins:{1:'M',2:'Y'}}]})
  for (const [ic,family] of [['К155ЛР1','К155'],['К131ЛР3','К131']]) {
    const d=doc(ic), sim=open(d,library)
    assert.equal(sim.devices[0].family,family)
    assert.deepEqual(library.check(sim,d).map(x=>x.kind),['unknown-level'])
    assert.deepEqual(sim.issues,library.check(sim,d))
    assert.equal(library.conditions(ic,family,5).maxOnly,true)
    assert.equal(library.conditions(ic,family,4.75).delay,undefined)
    assert.throws(()=>open({...d,parts:[{...d.parts[0],family:'TTL'}]},library),/族が合いません/)
  }
  const sim=open(doc('К155ЛР1'),library)
  sim.advance({A:0,B:1})
  assert.deepEqual(sim.advance({A:1}).path.hops.map(h=>h.source),['maxOnly','missing'])
  const by=Object.fromEntries(library.list().map(p=>[p.id,p]))
  assert.deepEqual(['К155ЛА2','К155ЛР1','К131ЛР3','К155ИД1'].map(id=>by[id].equivalent[0]),['74x30','74x50','74x53','74x141'])
  // HCU は 74x04 だけ、4000 系は 1 つの族だけ。
  assert.deepEqual(library.list().filter(p=>p.families?.includes('HCU')).map(p=>p.id),['74x04'])
  assert.deepEqual(by['4011'].families,['4000B'])
})

icTest('an open ULN2003A input reads low',()=>{
  const f=run({inputs:['A'],pulls:{Y:1},parts:[{ref:'U1',ic:'ULN2003A',pins:{1:'A',16:'Y'}}],events:[{A:'Z'},{A:1}]},library).frames
  assert.deepEqual(f.map(x=>x.values.Y),[1,0])
})

// 端子の期待値は、模擬とは別に目視で作った端子表（XBLW SN74HC10N、4 頁）から取る。
const sheet10=new URL('../../collection/pcb-demo/_carrier/pinspec/74x10.json',import.meta.url)
test('the 74x10 pins agree with the checked pin table',{skip:ready && existsSync(sheet10) ? false : 'サブモジュールが未取得'},()=>{
  const {pins}=JSON.parse(readFileSync(sheet10))
  assert.deepEqual(Object.fromEntries(pinsOf('74x10').map(p=>[p.pin,[p.name,p.direction]])),
    Object.fromEntries(Object.entries(pins).map(([n,p])=>[n,[p.name,p.dir]])))
})

icTest('logic symbols show every wirable pin once, and only single gates become gate shapes',()=>{
  const units=id=>library.symbol(id).map(u=>[(u.invert ? '!' : '')+(u.shape ?? '箱')+(u.open ? ' OC' : ''),...[-1,1].map(side=>u.pins.filter(p=>p.side===side).map(p=>Number(p.pin)))])
  for (const p of library.list().filter(p=>p.use))
    assert.deepEqual(library.symbol(p.id).flatMap(u=>u.pins.map(q=>q.pin)).sort(),p.pins.filter(q=>wirable(q.direction)).map(q=>q.pin).sort(),p.id)
  assert.deepEqual(units('74x00'),[['!AND',[1,2],[3]],['!AND',[4,5],[6]],['!AND',[9,10],[8]],['!AND',[12,13],[11]]])
  assert.deepEqual(units('74x02')[0],['!OR',[2,3],[1]])
  assert.deepEqual(units('74x03')[0],['!AND OC',[1,2],[3]])
  assert.deepEqual(units('4077')[0],['!XOR',[1,2],[3]])
  assert.deepEqual(units('74x07')[0],['BUF OC',[1],[2]])
  assert.deepEqual(units('74x125')[0],['箱',[1,2],[3]])   // 三状態は門の形にしない
  assert.deepEqual(units('74x51').map(u=>u[0]),['箱','箱'])
  assert.deepEqual(library.symbol('74x74').map(u=>u.pins.filter(p=>p.clock).map(p=>p.pin)),[['3'],['11']])
  assert.throws(()=>edit.normalize({inputs:[],parts:[],look:'round'}),/look/)
  assert.equal(edit.normalize({inputs:[],parts:[]}).look,'dip')
})

icTest('the palette sorts every part, and every CPU role names a chip that is on that card',()=>{
  const list=library.list(), by=new Map(list.map(p=>[p.id,p]))
  for (const p of list) assert.ok(Object.hasOwn(library.categories,p.category),p.id+' '+p.category)
  assert.equal(by.get('К155ЛА2').category,by.get('74x30').category)
  const {cards}=JSON.parse(readFileSync(new URL('../palette.json',import.meta.url)))
  let seen=0
  for (const [path,{name,parts}] of Object.entries(cards)) {
    const url=new URL('../../'+path+'/card.json',import.meta.url)
    if (!existsSync(url)) continue
    seen++
    const real=new Set(JSON.parse(readFileSync(url)).components.map(p=>p.part).filter(Boolean))
    for (const [id,tags] of Object.entries(parts)) {
      assert.ok(real.has(id),name+' '+id)
      assert.ok(tags.length && tags.every(t=>Object.hasOwn(library.tags,t)),name+' '+id)
    }
    // 置ける型番に、役割の付け忘れがない。
    for (const id of real) if (by.get(id)?.use) assert.ok(Object.hasOwn(parts,id),name+' '+id)
  }
  if (existsSync(new URL('../../processor/hw/cards',import.meta.url))) assert.ok(seen>=13)
  assert.deepEqual(by.get('74x181').roles,[{card:'7400sCCP8 alu8',tags:['alu']}])
})

icTest('a miswired expectation is caught, and unknown parts are refused with a reason',()=>{
  const swapped={inputs:['A','B'],parts:[{ref:'U1',ic:'74x02',pins:{1:'A',2:'B',3:'Y'}}],events:[{A:1,B:0}]}
  const f=run(swapped,library).frames[0]           // 74x02 は 1 番が出力。74x00 のつもりで結ぶと競合か X になる
  assert.deepEqual([f.values.A,f.values.Y],['X','Z'])
  assert.throws(()=>run({...swapped,parts:[{ref:'U1',ic:'74x00',pins:{7:'A'}}]},library),/結線できない端子/)
  assert.throws(()=>run({...swapped,parts:[{ref:'U1',ic:'74x123',pins:{}}]},library),/模擬できない/)
  assert.throws(()=>run({...swapped,parts:[{ref:'U1',ic:'4011',family:'HC',pins:{}}]},library),/族が合いません/)
  const all=library.list()
  assert.equal(new Set(all.map(p=>p.id)).size,all.length)
  assert.ok(all.every(p=>p.use ? p.reference && p.families.includes(p.family) : p.excluded))
  assert.match(all.find(p=>p.id==='LM358').excluded,/対象外/)
})

test('editing keeps one net per switch, and undoing a wire leaves no stray net',()=>{
  let {doc,id:a}=edit.add(edit.empty(),'switch',[0,0]), b, u, l
  ;({doc,id:b}=edit.add(doc,'switch',[0,60]))
  ;({doc,id:u}=edit.add(doc,{ic:'74x00'},[200,0]))
  ;({doc,id:l}=edit.add(doc,'led',[400,0]))
  assert.deepEqual([a,b,u,l],['A','B','U1','L1'])
  const bare=doc
  assert.throws(()=>edit.connect(doc,a,b),/スイッチどうし/)
  doc=edit.connect(edit.connect(edit.connect(doc,'U1.1',a),b,'U1.2'),'U1.3',l)
  assert.deepEqual(doc.parts[0].pins,{1:'A',2:'B',3:'N1'})
  assert.equal(doc.leds.L1,'N1')
  assert.deepEqual(bare.parts[0].pins,{})                       // 元の doc は変わらない
  doc=edit.disconnect(doc,'U1.3')
  assert.deepEqual([doc.parts[0].pins,doc.leds.L1],[{1:'A',2:'B'},null])
  doc=edit.renameNet(doc,'A','CLK')
  assert.deepEqual([doc.inputs,doc.events[0],doc.parts[0].pins[1]],[['CLK','B'],{B:0,CLK:0},'CLK'])
  assert.throws(()=>edit.renameNet(doc,'CLK','B'),/もう使って/)
  doc=edit.pull(doc,'U1.4',1)
  assert.deepEqual(doc.pulls,{N1:1})
  doc=edit.remove(doc,'CLK')
  assert.deepEqual([doc.inputs,doc.parts[0].pins],[['B'],{2:'B',4:'N1'}])
  doc=edit.remove(doc,'U1')
  assert.deepEqual([doc.pulls,edit.terminals(doc)],[{},[{id:'B',net:'B'}]])
})

test('unplugging a switch keeps its readout, and object member names are ordinary names',()=>{
  const base={...edit.empty(),inputs:['A'],parts:[{ref:'U1',ic:'74x00',pins:{1:'A',2:'A',3:'Y',4:'Y'}}],layout:{A:[0,0],U1:[0,0]},groups:[{name:'AY',nets:['A','Y']}]}
  const cut=edit.disconnect(base,'A')
  assert.deepEqual([cut.groups,cut.parts[0].pins[1]],[[{name:'AY',nets:['A','Y']}],'N1'])
  const odd=edit.renameNet(edit.renameNet(base,'A','constructor'),'constructor','B')
  assert.deepEqual([odd.inputs,odd.pulls,edit.connect(odd,'U1.9','B').parts[0].pins[9]],[['B'],{},'B'])
})

test('merging two nets keeps the switch name, and opposite pulls are refused',()=>{
  const base={...edit.empty(),inputs:['A'],parts:[{ref:'U1',ic:'74x00',pins:{1:'A',3:'N1',4:'N1',6:'N2',9:'N2'}}],layout:{A:[0,0],U1:[0,0]}}
  assert.deepEqual(edit.connect(base,'U1.3','U1.1').parts[0].pins,{1:'A',3:'A',4:'A',6:'N2',9:'N2'})
  assert.throws(()=>edit.connect({...base,pulls:{N1:1,N2:0}},'U1.3','U1.6'),/プルアップ/)
})

test('circuits saved before the sandbox open with a layout and the same result',()=>{
  for (const id of ['nand','bus','ripple','feedback']) {
    const old=example(id), doc=edit.normalize(old)
    assert.deepEqual(run(doc).frames.map(f=>f.values),run(old).frames.map(f=>f.values),id)
    assert.ok([...doc.inputs,...doc.parts.map(p=>p.ref),...Object.keys(doc.leds)].every(n=>doc.layout[n]),id)
    assert.deepEqual(edit.normalize(JSON.parse(JSON.stringify(doc))),doc,id)
  }
  assert.throws(()=>edit.normalize({parts:[]}),/回路の JSON/)
  assert.throws(()=>edit.normalize({format:'7400-sandbox',version:2,inputs:[],parts:[]}),/この版では/)
  const cut=edit.disconnect(edit.normalize(example('nand')),'U1.in0')
  assert.equal(run(cut).frames.at(-1).diagnostics.some(d=>d.kind==='open' && d.ref==='U1'),true)
})

test('a net with only a pull reads the pulled level from the start',()=>{
  const r=run({inputs:[],parts:[{ref:'U1',model:'NAND',in:['H','H2'],out:'Y'}],pulls:{H:1,H2:1},events:[{}]})
  assert.deepEqual(r.frames[0].values,{H:1,H2:1,Y:0})
  assert.deepEqual(r.frames[0].diagnostics,[])
})

icTest('every bundled example opens, runs and matches its expected result',()=>{
  const read=id=>edit.normalize(example('sandbox/'+id))
  const go=id=>{ const doc=read(id), r=run(doc,library); return {r,alerts:library.check(r,doc)} }
  const half=go('half_adder').r.frames.at(-1)
  assert.deepEqual([half.values.S,half.values.C,half.path.ns],[0,1,12])
  const count=go('counter').r.frames
  assert.deepEqual(count.map(f=>['QD','QC','QB','QA'].map(n=>f.values[n]).join('')),['0000','0000','0001','0001','0010','0010','0011','0011','0100'])
  const jk=go('jk_latch').r
  assert.equal(jk.status,'moving')
  assert.deepEqual([jk.frames[1].values.Q,jk.frames[1].values.NQ],[0,1])
  const mix=go('mixed_family')
  assert.deepEqual([mix.alerts[0].level,mix.r.frames.map(f=>[f.values.M,f.values.Y])],['H',[[1,'X'],[0,1]]])
})

const word=r=>r && r.bits.join('')
test('the ripple example separates passing values from settled ones',()=>{
  const doc=example('sandbox/ripple')
  for (const k of ['inputs','parts','events']) assert.deepEqual(doc[k],example('ripple')[k])   // 検証例と同じ回路
  const {frames}=run(edit.normalize(doc)), [{nets}]=doc.groups
  const seen=moments(frames,1).map((_,i)=>readout(frames,1,i,nets))
  assert.deepEqual(seen.map(r=>[r.raw.number,r.settled.number,r.final.number,r.state]),
    [[3,3,4,'moving'],[2,3,4,'moving'],[0,3,4,'moving'],[4,4,4,'settled']])
  assert.deepEqual(seen.map(r=>r.changed.map(Number).join('')),['000','001','010','100'])
  // 初めの整定より前には「直近の整定値」が無い。
  assert.equal(readout(frames,0,0,nets).settled,null)
})

test('readouts keep X and Z apart from a settled zero, and branches do not share history',()=>{
  const doc={inputs:['A','B'],parts:[{ref:'U1',model:'NAND',in:['A','B'],out:'Y'}],delay:'zero',events:[{A:1,B:1},{B:'Z'}]}
  const {frames}=run(doc), last=f=>readout(f,1,moments(f,1).length-1,['A','B','Y'])
  assert.deepEqual([word(last(frames).raw),last(frames).raw.number],['1ZX',null])
  assert.equal(readout(frames,0,1,['Y']).raw.number,0)
  const other=run({...doc,events:[doc.events[0],{A:0}]}).frames
  assert.deepEqual([word(last(other).raw),last(other).settled.number],['011',3])
  assert.equal(word(readout(frames,1,0,['A','B','Y']).settled),'110')
})

test('a feedback NAND keeps the last settled value after it stops unsettled',()=>{
  const {status,frames}=run(example('feedback')), list=moments(frames,1)
  assert.equal(status,'unsettled')
  const r=readout(frames,1,list.length-1,['Y'])
  assert.deepEqual([r.state,r.settled.number,r.final,list.at(-1).delta],['unsettled',1,null,512])
})

// #4: XBLW SN74HC10N の 3 入力 NAND 3 回路。期待値は模擬と別に、端子表と NAND の定義から書く。
icTest('74x10 matches the NAND definition for all 512 inputs',()=>{
  const gates=[[[1,2,13],12],[[3,4,5],6],[[9,10,11],8]], ins=gates.flatMap(g=>g[0])
  const inputs=ins.map(p=>'P'+p), pins=Object.fromEntries([...ins.map(p=>[p,'P'+p]),...gates.map(g=>[g[1],'Y'+g[1]])])
  const events=Array.from({length:512},(_,n)=>Object.fromEntries(inputs.map((name,i)=>[name,n>>i&1])))
  const {frames}=run({inputs,parts:[{ref:'U1',ic:'74x10',pins}],delay:'zero',events},library)
  assert.equal(frames.length,512)
  for (const [n,f] of frames.entries()) for (const [from,to] of gates)
    assert.equal(f.values['Y'+to],from.every(p=>events[n]['P'+p]) ? 0 : 1,n+' pin '+to)
})

icTest('the JK latch built from two 74x10 toggles through the documented steps and never settles',()=>{
  const base=edit.normalize(example('sandbox/jk_latch')), show=(f,i)=>f[i].values.Q+''+f[i].values.NQ
  for (const parts of [base.parts,base.parts.toReversed()]) {
    const {status,frames}=run({...base,parts,delay:'zero'},library)
    assert.equal(show(frames,1),'01')
    assert.deepEqual([status,frames.length],['unsettled',3])
    const list=moments(frames,2)
    assert.deepEqual(list.slice(0,7).map(p=>p.delta+':'+p.values.Q+p.values.NQ),['0:01','1:01','2:11','3:10','4:11','5:01','6:11'])
    assert.equal(list.at(-1).delta,512)
  }
  // 未初期化・リセット・保持・セット・（反転しない）リセットは整定する。
  const calm=run({...base,delay:'zero',events:[{EN:0,J:0,K:0,PRE_n:1,CLR_n:1},{CLR_n:0},{CLR_n:1},{J:1,EN:1},{EN:0},{J:0,K:1,EN:1},{EN:0}]},library)
  assert.equal(calm.status,'settled')
  assert.deepEqual(calm.frames.map((_,i)=>show(calm.frames,i)),['XX','01','01','10','10','01','01'])
})
