// 7400sCCP8 loader proposal. CLK advances one settled panel interval, not CK4.
// Inputs are debounced keys and the previous PM-GUARD response. No SRAM model here.
import assert from 'node:assert/strict'
import {digital} from './fixture.mjs'
import {logic,bench,bus,H} from './logic.mjs'

const [LOCK,READ,SELECT,WRITE,PULSE,HOLD,RETURN]=[0,1,2,3,4,5,6]
const [AS,RI,RD,WI,MULTI,NONE]=[16,17,18,19,20,31]
const {parts,and,or,inv,eq,mux,add,reg}=logic()
const q=bus('state',3), key=bus('key',5), la=bus('addr',8), ld=bus('data',16)
const [lock,read,select,write,pulse,hold,back]=[LOCK,READ,SELECT,WRITE,PULSE,HOLD,RETURN].map(i=>eq(q,i))
const mode='mode0', free='free0', want='want0', running='running0'
const ok=and('panel0',inv(running)), grant=inv(free)
const released=eq(key,NONE), fresh=inv('held'), wi=eq(key,WI)
const edit=and(ok,inv(want),or(and(read,inv(mode)),and(write,mode,grant)))
reg(['held'],[inv(released)])

// A held WI cannot start a new write on grant or restoration of panel permission.
const ready=and(inv(mode),released,free)
const request=and(mode,inv(want))
const toRead=and(ok,or(and(or(lock,back),ready),and(read,inv(request))))
const toSelect=and(ok,or(and(read,request),and(select,mode,free)))
const start=and(fresh,wi,inv(want))
const toWrite=and(ok,grant,mode,or(select,hold,and(write,inv(start))))
const toPulse=and(ok,grant,or(and(write,mode,start),and(pulse,wi)))
const toHold=and(ok,grant,pulse,inv(wi))
const toReturn=and(ok,or(and(back,inv(ready)),and(inv(mode),or(select,and(grant,or(write,hold))))))
reg(q,[or(toRead,toWrite,toHold),or(toSelect,toWrite,toReturn),or(toPulse,toHold,toReturn)])
// Sample the result of each decision alongside its new state.
reg(['permitted'],[and(want,or(running,and(toRead,ready)))])

// RI/RD require the same key up to release. Changing keys cancels the request.
for (const [code,pending] of [[RI,'up'],[RD,'down']])
  reg([pending],[and(edit,eq(key,code),or(fresh,pending))])
const step=and(edit,released)
const plus=or(and(step,'up'),and(ok,grant,hold)), minus=and(step,'down')
const [changed]=add(la,[H,...Array(7).fill(minus)])
const load=and(edit,fresh,eq(key,AS))
reg(la,mux(load,ld.slice(0,8),changed),or(load,plus,minus))
reg(ld,[...key.slice(0,4),...ld.slice(0,12)],and(edit,fresh,inv(key[4])))

const {suite,sample}=bench('sccp8_loader',{mode:1,free:1,want:1,running:1,panel:1,key:5},
  {Q:q,LA:la,LD:ld,LOEn:[inv(or(select,write,pulse,hold))],PWEn:[inv(pulse)],RUNSW:['permitted']})

// Expected trace from the loader operations, independent of the gates above.
let prev={Q:LOCK,LA:0,LD:0,LOEn:1,PWEn:1,RUNSW:0}
function tick(Q,controls={},LA=prev.LA,LD=prev.LD,RUNSW=0,RST=0) {
  const inputs={key:NONE,mode:0,free:1,want:0,running:0,panel:1,...controls}
  sample(0,RST,inputs,prev)
  prev={Q,LA,LD,LOEn:+![SELECT,WRITE,PULSE,HOLD].includes(Q),PWEn:+(Q!==PULSE),RUNSW}
  sample(1,RST,inputs,prev)
}
tick(LOCK,{},0,0,0,1)
tick(READ)
for (const [key,value] of [[1,1],[3,0x13],[10,0x13a],[5,0x13a5],[15,0x3a5f],[15,0xa5ff]]) {
  tick(READ,{key},0,value)
  tick(READ,{key})
  tick(READ)
}
tick(READ,{key:AS},255)
tick(READ)
for (const [key,address] of [[RI,0],[RD,255]]) {
  tick(READ,{key})
  tick(READ,{key})
  tick(READ,{},address)
}
for (const key of [RI,MULTI,RD,NONE]) tick(READ,{key})

// FF -> 00 only after the hold interval. RUN must wait for bus release.
const granted={mode:1,free:0}, wiDown={...granted,key:WI}
tick(SELECT,{mode:1})
tick(WRITE,granted)
tick(PULSE,wiDown)
tick(PULSE,{key:WI,free:0,want:1})
tick(HOLD,{free:0,want:1})
tick(RETURN,{free:0,want:1},0)
tick(RETURN,{free:0,want:1})
tick(READ,{want:1},0,0xa5ff,1)
tick(LOCK,{running:1,want:1,key:5},0,0xa5ff,1)
tick(LOCK,{running:1})
tick(READ)

// Reject a key pressed before grant, then abort an active write without advancing.
for (const fault of [{panel:0},{running:1},{free:1}]) {
  tick(SELECT,{mode:1,key:WI})
  tick(SELECT,{mode:1,key:WI})
  tick(WRITE,wiDown)
  tick(WRITE,wiDown)
  tick(WRITE,granted)
  tick(PULSE,wiDown)
  tick(LOCK,{...wiDown,...fault})
  tick(LOCK,wiDown)
  tick(LOCK,{key:WI})
  tick(READ)
}
tick(SELECT,{mode:1})
tick(WRITE,granted)
tick(PULSE,wiDown)
tick(HOLD,granted)
tick(WRITE,granted,1)
tick(RETURN,{free:0})
tick(READ)

const run=digital()
run(suite,parts)
console.log(suite.id,suite.rows.length,'rows Digital PASS')
for (const [target,source] of [['permitted',want],[la[0],'GND']]) {
  const broken=structuredClone(parts)
  const ff=broken.find(p=>p.y===target)
  assert.equal(ff.gate,'D_FF')
  ff.a=source
  run(suite,broken,true)
  console.log(suite.id,'detected',target,'D tied to',source)
}
