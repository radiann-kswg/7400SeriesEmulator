import {logic,range,bus,word,bench,L,H} from './logic.mjs'
import {json} from './pins.mjs'
import {reference} from './patterns.mjs'

export function sccp8(pcParts) {
  return reference('7400sccp8').map(r=>build(r,pcParts))
}

function connect(pins,nets) {
  return Object.fromEntries(Object.entries(pins).map(([k,n])=>[k,nets[n]??n]))
}

// irNets: 命令を外の回路（pmem の IR など）から受けるときの 16 本。省くと ROM を中に作る。
export function build({name,rom:program,states,input},pcParts,irNets) {
  const {parts,inv,and,or,xor,eq,mux,add,reg,rom,bank}=logic()
  const PC=bus('pc',8), A=bus('acc',8), C=['carry'], Z=['zero'], AV=['valid']
  const Q=['q1','q2'], RUN=['running'], [q1,q2]=Q, [run]=RUN
  const t2=and(q1,q2), t3=and(inv(q1),q2)
  reg(Q,[inv(q2),q1],run)
  reg(RUN,['SW0'],or(inv(run),t3))
  const loader=and(inv(run),'WRITE0')
  const ir=irNets??rom(PC,program,16), fn=ir.slice(8,12), operand=ir.slice(0,8)
  const op=range(16,i=>eq(ir.slice(12),i))
  const addr=operand.slice(0,4)
  const store=and(t2,op[12]), strobe=and(t2,op[13]), read=and(op[14],or(q1,q2))
  const ram=range(16,i=>bus('ram'+i+'_',8))
  ram.forEach((cell,i)=>reg(cell,A,and(store,eq(addr,i)),L))

  // Positive-logic function of two 181 slices. Ripple carry replaces the lookahead.
  const B=mux(ir[12],bank(addr,ram),operand)
  const prop=A.map((a,i)=>or(a,and(B[i],fn[0]),and(inv(B[i]),fn[1])))
  const gen=A.map((a,i)=>and(a,or(and(B[i],fn[3]),and(inv(B[i]),fn[2]))))
  const logicF=prop.map((p,i)=>inv(xor(p,gen[i])))
  const cin=or(op[4],op[5],op[8],op[9],and(or(op[6],op[7]),C[0]))
  const [arith,carry]=add(prop,gen,cin)
  const alu=mux(or(op[0],op[1]),logicF,arith)
  let product=word(0,8)
  for(let i=0;i<4;i++) {
    const partial=range(8,j=>j>=i && j<i+4?and(A[j-i],B[i]):L)
    product=add(product,partial)[0]
  }
  const io=mux(and(read,eq(fn,2)),bus('IN',8),word(255,8))
  const result=mux(op[14],io,mux(or(op[10],op[11]),product,alu))
  const writeA=and(t3,or(...op.slice(0,8),op[10],op[11],op[14]))
  reg(A,result,and(inv('RST'),writeA),L)
  reg(AV,[H],writeA)
  reg(C,[carry],and(t3,or(...op.slice(2,10))))
  reg(Z,[eq(result,0)],and(t3,or(...op.slice(0,12),op[14])))
  const halt=and(op[15],fn[3])
  const take=and(op[15],or(eq(fn,0),and(eq(fn,1),Z[0]),and(eq(fn,2),inv(Z[0])),
    and(eq(fn,3),C[0]),and(eq(fn,4),inv(C[0]))))
  if(pcParts) {
    const nets={PCK:inv(t3),PC_LD_n:inv(take),PC_EN:inv(halt),RST_n:inv('RST')}
    PC.forEach((n,k)=>{nets['PC'+k]=n;nets['IR'+k]=operand[k]})
    for(const {ref,part,pins} of pcParts) parts.push({ref,part,pins:connect(pins,nets)})
  } else reg(PC,mux(take,operand,add(PC,word(1,8))[0]),and(t3,inv(halt)))

  const fields={PC,A,C,Z,AV,Q,RUN,HLT:[halt],WRn:[inv(store)],OSTBn:[inv(strobe)],
    INRDn:[inv(read)],LOEn:[inv(loader)],PWEn:[inv(and(loader,'WI0'))]}
  const card=json('processor/hw/cards/reg8_574/card').components.find(p=>p.part==='74x574')
  for (let i=0;i<16;i++) {
    const out=bus('port'+i+'_',8)
    fields['RAM'+i+'_']=ram[i]
    fields['OUT'+i+'_']=out
    const nets={OE_n:L,CLK:inv(and(strobe,eq(fn,i)))}
    A.forEach((n,k)=>{nets['D'+k]=n;nets['Q'+k]=out[k]})
    parts.push({ref:'Out'+i,part:card.part,pins:connect(card.pins,nets)})
  }
  const {suite,sample}=bench((pcParts?'pc_':'sccp8_')+name,{IN:8,SW:1,WRITE:1,WI:1},fields)

  // Native states mark instruction boundaries. T3 already sees the T2 write.
  let state=states[0], phase=0, running=0
  function pulse(SW,next,reset=0,WRITE=0,WI=0) {
    function observe(clk) {
      const ir=program[state.pc], code=ir>>12
      const expected={PC:state.pc,A:state.a,C:state.c,Z:state.z,AV:state.valid,
        Q:[0,1,3,2][phase],RUN:running,HLT:+(ir>=0xf800),
        WRn:+!(phase===2 && code===12),OSTBn:+!(phase===2 && code===13),
        INRDn:+!(phase>0 && code===14),LOEn:+!!(running||!WRITE),PWEn:+!!(running||!WRITE||!WI)}
      for(let i=0;i<16;i++) {
        expected['RAM'+i+'_']=state.ram[i]??0
        expected['OUT'+i+'_']=state.out[i]
      }
      sample(clk,reset,{IN:input,SW,WRITE,WI},expected)
    }
    // The 161 clears before the first clock edge. The other state still uses D_FF.
    if(reset && pcParts) state={...state,pc:0}
    observe(0)
    state=next
    if (reset) {running=0;phase=0}
    else if (!running) running=SW
    else {
      phase=(phase+1)%4
      if(!phase) running=SW
    }
    observe(1)
  }
  pulse(0,state,1)
  pulse(0,state,0,1,0)
  pulse(0,state,0,1,1)
  pulse(1,state)
  for (const [i,after] of states.slice(1).entries()) {
    const pause=i===2
    pulse(1,state)
    pulse(+!pause,state,0,1,1)
    pulse(+!pause,{...state,ram:after.ram,out:after.out})
    pulse(+!pause,after)
    if (pause) {pulse(0,state); pulse(1,state)}
  }
  // HLT holds the PC. CK4 keeps running until STOP at the next T3 boundary.
  for(let i=0;i<4;i++) pulse(0,state)
  pulse(0,{...state,pc:0,c:0,z:0,valid:0},1)
  return {suite,parts,ir,program}
}
