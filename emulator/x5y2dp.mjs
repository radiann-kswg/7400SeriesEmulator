import assert from 'node:assert/strict'
import {X5Y2DP} from '../decimalist/sim/cpu.mjs'
import {outDisplay} from '../decimalist/sim/display.mjs'
import {showCards} from '../decimalist/structure/model/index.mjs'
import {json} from './pins.mjs'
import {logic,range,bus,word,bench,L,H} from './logic.mjs'

const programs=[
  [0x100b,0x200a,0x3000,0x10cc,0x2001,0x3000,0xf000],
  [0x10bc,0x3000,0x1001,0x3000,0xf000],
  ...[0x1005,0x2060,0x2100,0x3001,0xf001,0x4000,undefined].map(bad=>
    [0x108b,0x3000,0x1002,...(bad===undefined?[]:[bad])]),
  Array(16).fill(0x2001)
]

export function x5y2dp() {
  const {parts,inv,and,or,eq,mux,add,reg,rom}=logic()
  const PC=bus('pc',4), A=bus('acc',8), C=['carry'], HALT=['halt'], FAULT=['fault']
  const ir=rom([...PC,...bus('BANK',4)],programs.flatMap(p=>range(16,i=>p[i]??0)),16)
  const imm=ir.slice(0,8), op=ir.slice(12)
  const load=eq(op,1), plus=eq(op,2), out=eq(op,3), stop=eq(op,15)
  const over4=([a,b,c])=>and(c,or(a,b))
  const valid=and(eq(ir.slice(8,12),0),
    or(and(or(load,plus),inv(over4(imm)),inv(over4(imm.slice(4)))),
       and(or(out,stop),eq(imm,0))))
  const inhibit=or(HALT[0],inv(valid)), advance=inv(or(inhibit,stop))
  const write=and(advance,or(load,plus))

  // X is base five, Y is base two. An X overflow adds 3 modulo 8.
  let carry=L
  const sum=[]
  for(const i of [0,4]) {
    const [x,cx]=add(A.slice(i,i+3),imm.slice(i,i+3),carry)
    const intoY=or(cx,over4(x))
    const [y,cy]=add([A[i+3]],[imm[i+3]],intoY)
    sum.push(...mux(intoY,add(x,word(3,3))[0],x),...y)
    carry=cy
  }
  reg(A,mux(load,imm,sum),write)
  reg(C,[and(plus,carry)],write)
  reg(PC,add(PC,word(1,4))[0],advance)
  reg(HALT,[inv(advance)])
  reg(FAULT,[inv(valid)],inv(HALT[0]))

  // Pin maps come from the checked out cards. Preserve local internal net names per card.
  const digits=prefix=>[0,1].flatMap(i=>['X0','X1','X2','Y'].map(k=>prefix+i+'_'+k))
  const controls={C:C[0],CLR:'RST',OUTLD_n:inv(out),WINH:inhibit}
  digits('A').forEach((n,i)=>{controls[n]=A[i]})
  const lamps=['WOOD','FIRE','EARTH','METAL','WATER','MOON','SUN']
  const stages=showCards(2,{check:false})
  function attach(card,prefix,resolve) {
    for(const p of card.components.filter(p=>p.part)) {
      const pins=Object.fromEntries(Object.entries(p.pins).map(([i,n])=>
        [i,[L,H,'NC'].includes(n)?n:resolve(n)]))
      parts.push({ref:prefix+p.ref,part:p.part,pins})
    }
  }
  attach(json('decimalist/hw/cards/out/card'),'Out',n=>controls[n]??n)
  for(const [i,{nets}] of stages.entries())
    attach(json('decimalist/structure/hw/cards/show/card'),'Show'+i,n=>nets[n]??'S'+i+'_'+n)
  const gl=i=>lamps.map(n=>stages[i].nets['GL_'+n+'_n'])
  const {suite,sample}=bench('x5y2dp',{BANK:4},{PC,A,C,HALT,FAULT,OUT:digits('O'),
    OC:['O_C'],VALID:['VALID'],SHOW:['SHOW'],DEC:['DEC_ON'],CO:['CARRY_ON'],
    LO:gl(0),HI:gl(1),LDn:[controls.OUTLD_n],INH:['OUT_INH']})

  const cpu=new X5Y2DP([])
  let BANK=0
  function observe(clk,rst) {
    const disp=outDisplay({...cpu,outValid:rst?0:cpu.outValid})
    const w=cpu.rom[cpu.pc], probe=new X5Y2DP([w])
    probe.step()
    sample(clk,rst,{BANK},{PC:cpu.pc,A:cpu.a,C:cpu.c,HALT:+cpu.halted,FAULT:+cpu.fault,
      OUT:cpu.output,OC:cpu.outCarry,VALID:rst?0:cpu.outValid,SHOW:disp.show,
      DEC:disp.show,CO:disp.carry,LO:disp.show?disp.lo:'Z',HI:disp.show?disp.hi:'Z',
      LDn:+((w>>12)!==3),INH:+!!(rst||cpu.halted||probe.fault)})
  }
  function step(rst=0) {
    observe(0,rst)
    cpu.step(!!rst)
    observe(1,rst)
  }
  for (const [i,program] of programs.entries()) {
    BANK=i
    cpu.rom=program
    step(1)
    if(i===1) {
      step(); step(); step()
      assert.equal(cpu.output,0xbc)
      step(1) // RESET at OUT, while A differs from the previous output.
      assert.deepEqual([cpu.output,cpu.outValid],[0xbc,0])
    }
    for(let j=0;j<program.length+2;j++) step()
    if(i===0) assert.deepEqual([cpu.output,cpu.outCarry,cpu.outValid],[0,1,1])
    if(i===9) assert.deepEqual([cpu.pc,cpu.halted],[2,false])
    else assert.deepEqual([cpu.halted,cpu.fault],[true,i>=2])
  }
  return {suite,parts,ir,program:programs}
}
