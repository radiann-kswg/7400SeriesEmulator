// Optional Digital checks for the proposed interface. Only the read-only pinned
// 138 pin table and 574 wiring are physical models. Other logic is functional.
import assert from 'node:assert/strict'
import {logic, bus, range, word, bench, L, H} from './logic.mjs'
import {json} from './pins.mjs'
import {pins} from './compare.mjs'
import {digital} from './fixture.mjs'

console.log(pins(['reg8_574'],true))
const run=digital()

function compare(suite,parts,fault) {
  assert.ok(suite.rows.length)
  run(suite,parts)
  const broken=structuredClone(parts)
  fault(broken)
  assert.notDeepEqual(broken,parts)
  run(suite,broken,true)
  console.log(suite.id,suite.rows.length,'rows Digital PASS, mutation detected')
}

function ports() {
  const {parts,and,or,xor,inv,mux,add,eq}=logic()
  const spec=json('collection/pcb-demo/_carrier/pinspec/74x138')
  const latch=json('processor/hw/cards/reg8_574/card').components.find(p=>p.part==='74x574')
  assert.ok(spec.source.confidence>=85 && spec.package_pins===16)
  const fn=bus('FN',4), data=bus('D',8), sw=bus('SW',8)
  for(const side of ['RD','WR']) {
    const names={A:fn[0],B:fn[1],C:fn[2],G1:fn[3],'~{G2A}':side+'n0','~{G2B}':L,GND:L,VCC:H}
    for(let i=0;i<8;i++) names['~{Y'+i+'}']=side+(8+i)
    const pins=Object.fromEntries(Object.entries(spec.pins).map(([k,{name}])=>[k,names[name]]))
    assert.deepEqual(new Set(Object.values(pins)),new Set(Object.values(names)))
    parts.push({ref:side,part:spec.part,pins})
  }
  // Separate Q8, operand X and operand Y. T2 has already been decoded into WRn.
  const [q,x,y]=[8,9,10].map(p=>{
    const bits=bus('q'+p+'_',8), nets={CLK:'WR'+p,OE_n:L,GND:L,VCC:H}
    bits.forEach((bit,i)=>{nets['D'+i]=data[i];nets['Q'+i]=bit})
    const pins=Object.fromEntries(Object.entries(latch.pins).map(([k,n])=>[k,nets[n]]))
    assert.ok(Object.values(pins).every(Boolean))
    parts.push({ref:'Save'+p,part:latch.part,pins})
    return bits
  })
  const [,ge]=add(x,y.map(inv),H)
  const same=eq(x.map((n,i)=>xor(n,y[i])),0)
  const cmp=[inv(ge),same,and(ge,inv(same)),...word(0,5)]
  // Drive enable is probed separately. FF models an undriven pulled-up bus.
  const r=mux(inv('RD8'),sw,mux(inv('RD9'),cmp,word(255,8)))
  const {suite,sample}=bench('exchange_io8',{FN:4,D:8,SW:8,RDn:1,WRn:1},
    {rd:range(4,i=>'RD'+(8+i)),wr:range(4,i=>'WR'+(8+i)),out:q,X:x,Y:y,R:r})
  const saved=[0,0,0]
  function access(fn,value,write) {
    const SW=value^0x55
    for(const step of [0,1,2]) {
      const active=step===1
      if(step===2 && write && fn>=8 && fn<=10) saved[fn-8]=value
      const mask=active && fn>=8 && fn<=11 ? 15^(1<<(fn-8)) : 15
      const [out,X,Y]=saved
      const result=X<Y?1:X===Y?2:4
      const R=active&&!write?(fn===8?SW:fn===9?result:255):255
      sample(0,0,{FN:fn,D:value,SW,RDn:+(write||!active),WRn:+(!write||!active)},
        {rd:write?15:mask,wr:write?mask:15,out,X,Y,R})
    }
  }
  // Digital's initial Q=0 is a fixture convention only. Initialize before use.
  for(const p of [8,9,10]) access(p,0,true)
  for(let fn=0;fn<16;fn++) {
    access(fn,0xa0+fn,true)
    access(fn,fn,false)
  }
  for(let x=0;x<256;x++) {
    access(8,x,true)
    access(8,x,false)
    access(9,x,true)
    for(const y of [x,x^0xff,(x+1)&255]) {
      access(10,y,true)
      access(9,0,false)
    }
  }
  compare(suite,parts,b=>{b.find(p=>p.ref==='WR').pins[6]=H})
}

function shift() {
  const {parts,mux}=logic()
  const d=bus('D',16), c='Cin0'
  const out=mux('Right0',[...d.slice(1),c],[c,...d.slice(0,15)])
  const carry=mux('Right0',d[0],d[15])
  const {suite,sample}=bench('exchange_shift16',{D:16,Cin:1,Right:1},{Q:out,Cout:[carry]})
  for(const D of [...range(16,i=>1<<i),0,0xffff,0x8080,0x0101,0x8001,0x5555,0xaaaa])
    for(const Cin of [0,1]) for(const Right of [0,1]) {
      const Q=Right ? (D>>>1)|(Cin<<15) : (2*D+Cin)&65535
      sample(0,0,{D,Cin,Right},{Q,Cout:Right?D%2:D>>>15})
    }
  compare(suite,parts,b=>{b.find(p=>p.y===out[8]).a=L})
}

// Feed a single 4x4 multiplier into 16 registers. The 32-bit accumulator
// receives only read-back bytes. Address order and step timing are external.
function multiply() {
  const {parts,and,inv,eq,mux,add,reg,bank}=logic()
  const a=bus('X',16), b=bus('Y',16), index=bus('Addr',4)
  const digit=(v,k)=>bank(k,range(4,i=>v.slice(4*i,4*i+4)))
  const x=digit(a,index.slice(2)), y=digit(b,index.slice(0,2))
  let p=word(0,8)
  for(let i=0;i<4;i++)
    p=add(p,range(8,j=>j>=i&&j<i+4?and(x[j-i],y[i]):L))[0]
  const ram=range(16,i=>bus('cell'+i+'_',8)), acc=bus('acc',32)
  ram.forEach((cell,i)=>reg(cell,p,and('Step0','Save0',eq(index,i)),L))
  const data=bank(index,ram)
  const [sum,carry]=add(index.slice(2),index.slice(0,2))
  let term=[...data,...word(0,24)]
  for(const [i,bit] of [...sum,carry].entries()){
    const offset=4<<i
    term=mux(bit,[...word(0,offset),...term.slice(0,32-offset)],term)
  }
  reg(acc,add(acc,term)[0],and('Step0',inv('Save0')))
  const {suite,sample}=bench('exchange_mul16',{X:16,Y:16,Step:1,Save:1,Addr:4},
    {P:p,Byte:data,Product:acc})
  const cells=Array(16).fill(0)
  let value=0
  for(const [X,Y] of [[0x1234,0x5678],[65535,65535],[65535,0],[1,32768],[0x1111,0x8888]]) {
    function tick(Addr,Save,Step,rst=0) {
      const i=Addr>>2,j=Addr&3
      const P=(X>>(4*i)&15)*(Y>>(4*j)&15)
      const observe=clk=>sample(clk,rst,{X,Y,Addr,Save,Step},{P,Byte:cells[Addr],Product:value})
      observe(0)
      if(rst) value=0
      else if(Step&&Save) cells[Addr]=P
      else if(Step) value+=cells[Addr]*16**(i+j)
      observe(1)
    }
    tick(0,0,0,1)
    for(const Save of [1,0]) for(let k=0;k<16;k++) {
      if(k===5) tick(k,Save,0)
      tick(k,Save,1)
    }
    assert.equal(value,X*Y)
  }
  compare(suite,parts,b=>{b.find(p=>p.y===ram[0][5]).a=L})
}

ports()
shift()
multiply()
