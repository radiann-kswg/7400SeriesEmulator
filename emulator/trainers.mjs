import {logic,range,bus,word,bench,L} from './logic.mjs'
import demo from './cpu/td4/program/demo.json' with {type:'json'}

// Short original ROMs. Each checkpoint is handwritten in execution order.
function trainer(id,parts,fields,trace,input={}) {
  const {suite,sample}=bench(id,id==='td4'?{IN:4}:{},fields)
  const names=Object.keys(fields)
  const decode=tuple=>Object.fromEntries(names.map((k,i)=>[k,tuple[i]]))
  let state=Object.fromEntries(names.map(k=>[k,0]))
  for (const [i,tuple] of trace.entries()) {
    sample(0,Number(!i),input,state)
    state=decode(tuple)
    sample(1,Number(!i),input,state)
  }
  return {suite,parts}
}

export function td4(program=demo) {
  if (!Array.isArray(program?.rom) || program.rom.length!==16 ||
      !program.rom.every(v=>Number.isInteger(v) && v>=0 && v<256)) throw Error('program/demo.json　rom')
  if (!Number.isInteger(program.input) || program.input<0 || program.input>15) throw Error('program/demo.json　input')
  const {parts,inv,and,or,eq,mux,add,reg,rom}=logic()
  const PC=bus('pc',4), A=bus('a',4), B=bus('b',4), OUT=bus('o',4), CF=['carry']
  const data=rom(PC,program.rom,8)
  const imm=data.slice(0,4), op=range(16,i=>eq(data.slice(4),i))
  const source=mux(or(op[0],op[4]),A,mux(or(op[1],op[5],op[9]),B,
    mux(or(op[2],op[6]),bus('IN',4),word(0,4))))
  const [sum,carry]=add(source,imm)
  reg(CF,[carry])
  reg(A,sum,or(...op.slice(0,4)))
  reg(B,sum,or(...op.slice(4,8)))
  reg(OUT,sum,or(op[9],op[11]))
  reg(PC,mux(or(op[15],and(op[14],inv(CF[0]))),imm,add(PC,word(1,4))[0]))
  const board=trainer('td4',parts,{PC,A,B,OUT,CF},[
    [0,0,0,0,0], [1,15,0,0,0], [2,0,0,0,1], [3,0,0,0,0],
    [4,9,0,0,0], [5,9,9,0,0], [6,9,10,0,0], [7,9,10,10,0],
    [8,9,0,10,0], [9,9,9,10,0], [10,9,9,10,0], [11,8,9,10,1],
    [12,8,9,3,0], [14,8,9,3,0], [15,8,9,9,0], [15,8,9,9,0]
  ],{IN:program.input})
  return {...board,probes:{word:data,sum,carry:[carry],source}}
}

export function ttm8() {
  const {parts,inv,and,or,xor,eq,mux,add,reg,rom,bank}=logic()
  const PC=bus('pc',8), C=bus('regC',8), D=bus('regD',8), SP=bus('sp',8)
  const CF=['carry'], ZF=['zero'], c=0xc2,d=0xc3
  // Increasing byte addresses: operand 2, operand 1, opcode. Branch traps loop.
  const bytes=[
    [0,255,1],[0,1,2],[d,c,3],[0,15,8],[0,12,7],
    [0,21,10],[0,18,7],[d,c,4],[0,30,9],[0,27,7],
    [d,c,5],[0,39,11],[0,36,7],[c,0,12],[d,c,0],[0,d,13],
    [0,60,14],[0,69,2],[d,0,6],[0,57,7],[d,c,3],[0,0,15],[0,66,7],[0,69,7]
  ]
  const program=bytes.map(([v2,v1,op])=>v2|(v1<<8)|(op<<16))
  const ir=rom(PC,program,24,3)
  const v2=ir.slice(0,8), v1=ir.slice(8,16), op=range(16,i=>eq(ir.slice(16),i))
  const lhs=mux(eq(v1,c),C,D), rhs=mux(eq(v2,c),C,D)
  const sub=or(op[4],op[5])
  const [sum,carry]=add(lhs,rhs.map(b=>xor(b,sub)),sub)
  reg(CF,[carry],or(op[3],sub))
  reg(ZF,[eq(sum,0)],or(op[3],sub))

  const next=add(PC,word(3,8))[0], push=or(op[12],op[14]), pop=or(op[13],op[15])
  const spUp=add(SP,word(1,8))[0]
  reg(SP,mux(push,add(SP,word(255,8))[0],spUp),or(push,pop),'RST',255)
  const stack=range(32,i=>bus('stack'+i+'_',8))
  stack.forEach((cell,i)=>reg(cell,mux(op[14],next,rhs),and(push,eq(SP,224+i)),L))
  const top=bank(spUp.slice(0,5),stack)
  const write=or(op[0],op[3],op[4],op[13])
  const data=mux(op[0],rhs,mux(op[13],top,sum))
  reg(C,mux(op[1],v1,data),or(op[1],and(write,eq(v1,c))))
  reg(D,mux(op[2],v1,data),or(op[2],and(write,eq(v1,d))))
  const jump=or(op[7],op[14],and(op[8],CF[0]),and(op[9],inv(CF[0])),
    and(op[10],ZF[0]),and(op[11],inv(ZF[0])))
  reg(PC,mux(op[15],top,mux(op[6],rhs,mux(jump,v1,next))))
  // PC, C, D, CF, ZF, SP. JNZ at 0x21 distinguishes ZF=0 from CF=0.
  const board=trainer('ttm8',parts,{PC,C,D,CF,ZF,SP},[
    [0,0,0,0,0,255],[3,255,0,0,0,255],[6,255,1,0,0,255],
    [9,0,1,1,1,255],[15,0,1,1,1,255],[21,0,1,1,1,255],
    [24,255,1,0,0,255],[30,255,1,0,0,255],[33,255,1,1,0,255],
    [39,255,1,1,0,255],[42,255,1,1,0,254],[45,1,1,1,0,254],
    [48,1,255,1,0,255],[60,1,255,1,0,254],[63,0,255,1,1,254],
    [51,0,255,1,1,255],[54,0,69,1,1,255],[69,0,69,1,1,255],[69,0,69,1,1,255]
  ])
  return {...board,ir,program}
}
