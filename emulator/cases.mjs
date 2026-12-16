import assert from 'node:assert/strict'

const list = (prefix, n) => Array.from({length:n}, (_,i) => prefix+i)
const digits = prefix => [0,1].flatMap(i => ['X0','X1','X2','Y'].map(pin => prefix+i+'_'+pin))
const bits = (names, word) => Object.fromEntries(names.map((name,i) =>
  [name, typeof word === 'number' ? (word >> i) & 1 : word]))

// '-' masks a power-on sample only. Digital's x is a wildcard, never an assertion of X.
export function verifyRows({inputs,outputs,rows}) {
  assert.ok(inputs.length && outputs.length && rows.length, 'Empty test')
  const names = [...inputs,...outputs]
  assert.equal(new Set(names).size, names.length)
  for (const name of names) assert.match(name, /^[a-zA-Z][a-zA-Z0-9_]*$/)
  for (const [i,r] of rows.entries()) {
    assert.equal(Object.keys(r).length, names.length)
    for (const n of inputs) assert.ok([0,1].includes(r[n]), 'Invalid input ' + n)
    for (const n of outputs) assert.ok([0,1,'Z'].includes(r[n]) || (i===0 && r[n]==='-'), 'Invalid expectation ' + n)
  }
  for (const n of outputs) assert.ok(rows.some(r => r[n] !== '-'), 'No observation for ' + n)
}

function register() {
  const d = list('D',8), q = list('Q',8), rows = []
  const add = (data, CLK, OE_n, expected) => rows.push({
    CLK, OE_n, ...bits(d,data), ...bits(q,expected)
  })
  add(0,0,0,'-')
  for (let a=0; a<256; a++) {
    add(a,1,0,a)
    add(a^255,1,0,a)  // data changes while high
    add(a^255,0,0,a)
    add(a,0,1,'Z')
    add(a,0,0,a)
    if (a<255) add(a+1,0,0,a)
  }
  add(1,0,1,'Z')
  add(1,1,1,'Z')
  add(0,1,0,1) // OE controls only the output
  return {inputs:['CLK','OE_n',...d], outputs:q, rows}
}

function decimal() {
  const a = digits('A'), o = digits('O'), rows = []
  const add = (CLK,data,C,OUTLD_n,WINH,CLR,sh,held,O_C,VALID) => {
    const SHOW = Number(sh===0)
    rows.push({CLK,...bits(a,data),C,OUTLD_n,WINH,CLR,SH0_n:sh&1,SH1_n:sh>>1,
      ...bits(o,held),O_C,VALID,OUT_INH:Number(Boolean(CLR||WINH)),
      SHOW,CARRY_ON:SHOW ? O_C : 0,DEC_ON:SHOW})
  }
  add(0,0,1,0,0,0,3,'-','-','-')
  add(1,0,1,0,0,0,0,0,1,1) // 99 + 01
  add(1,0x8b,0,0,0,1,3,0,1,0) // asynchronous reset without a clock
  // VALID must stay clear on each inhibited edge, even with nonzero input.
  for (const [ld,inh] of [[1,0],[0,1]]) {
    add(0,0x8b,0,ld,inh,0,3,0,1,0)
    add(1,0x8b,0,ld,inh,0,3,0,1,0)
  }
  let held=0, carry=1, valid=0
  for (let mask=0; mask<8; mask++) {
    const ld=mask&1, inhibit=(mask>>1)&1, reset=mask>>2
    for (let i=0;i<512;i++) {
      const data=i&255, c=i>>8
      if (reset) valid=0
      add(0,data,c,ld,inhibit,reset,3,held,carry,valid)
      if (!mask) {held=data; carry=c; valid=1}
      add(1,data,c,ld,inhibit,reset,reset ? 3 : i%4,held,carry,valid)
    }
  }
  return {inputs:['CLK',...a,'C','OUTLD_n','WINH','CLR','SH0_n','SH1_n'],
    outputs:[...o,'O_C','VALID','OUT_INH','SHOW','CARRY_ON','DEC_ON'],rows}
}

function quad(xor) {
  const inputs=list('I',8), outputs=list('Y',4)
  const truth=xor ? [0,1,1,0] : [1,1,1,0]
  const rows=Array.from({length:256},(_,i)=>({...bits(inputs,i),
    ...Object.fromEntries(outputs.map((o,j)=>[o,truth[(i>>(2*j))&3]]))}))
  return {inputs,outputs,rows}
}

export function vectors(id) {
  const build = new Map([['reg8_574',register], ['out',decimal], ['74x00',()=>quad(false)], ['4030',()=>quad(true)]])
  if (!build.has(id)) throw Error('Unknown profile ' + id)
  const suite = {id,...build.get(id)()}
  verifyRows(suite)
  return suite
}
