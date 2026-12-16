import assert from 'node:assert/strict'

export const L='GND', H='VCC'
export const range=(n,f)=>Array.from({length:n},(_,i)=>f(i))
export const bus=(name,n)=>range(n,i=>name+i)
export const word=(value,n)=>range(n,i=>value>>i&1?H:L)

// Nets are little endian. Only wiring and constants belong here, never reference states.
export function logic() {
  const parts=[], cache=new Map()
  function gate(type,a,b) {
    assert.ok(a && (b || type==='Not'),type+' missing input')
    const key=[type,a,b].join('/')
    if (!cache.has(key)) {
      const y='net'+cache.size
      parts.push({gate:type,a,b,y})
      cache.set(key,y)
    }
    return cache.get(key)
  }
  const inv=a=>a===L?H:a===H?L:gate('Not',a)
  const and=(...v)=>v.reduce((a,b)=>a===L||b===L?L:a===H?b:b===H||a===b?a:gate('And',a,b),H)
  const or=(...v)=>v.reduce((a,b)=>a===H||b===H?H:a===L?b:b===L||a===b?a:gate('Or',a,b),L)
  const xor=(a,b)=>a===b?L:a===L?b:b===L?a:a===H?inv(b):b===H?inv(a):gate('XOr',a,b)
  const eq=(v,k)=>and(...v.map((a,i)=>k>>i&1?a:inv(a)))
  const mux=(s,a,b)=>Array.isArray(a)?a.map((x,i)=>mux(s,x,b[i])):
    a===b?a:or(and(s,a),and(inv(s),b))
  function add(a,b,carry=L) {
    assert.equal(a.length,b.length)
    const sum=a.map((x,i)=>{
      const t=xor(x,b[i]), result=xor(t,carry)
      carry=or(and(x,b[i]),and(t,carry))
      return result
    })
    return [sum,carry]
  }
  function reg(q,d,enable=H,reset='RST',init=0) {
    assert.equal(q.length,d.length)
    const next=mux(reset,word(init,q.length),mux(enable,d,q))
    q.forEach((y,i)=>parts.push({gate:'D_FF',a:next[i],b:'CLK',y}))
  }
  function rom(pc,data,width,stride=1) {
    assert.ok((data.length-1)*stride<2**pc.length)
    const match=data.map((_,i)=>eq(pc,i*stride))
    return range(width,k=>or(...match.filter((_,i)=>data[i]>>k&1)))
  }
  function bank(address,rows) {
    assert.equal(rows.length,2**address.length)
    return rows[0].map((_,i)=>or(...rows.map((r,j)=>and(eq(address,j),r[i]))))
  }
  return {parts,inv,and,or,xor,eq,mux,add,reg,rom,bank}
}

// Build the test vectors separately. Named fields may probe any internal net.
export function bench(id,stimuli,fields) {
  const inputs=['CLK','RST',...Object.keys(stimuli).flatMap(k=>bus(k,stimuli[k]))]
  const taps={}, rows=[]
  for(const [name,signals] of Object.entries(fields))
    signals.forEach((n,i)=>{taps[name+i]=n})
  function sample(CLK,RST,values,expected) {
    const row={CLK,RST}
    function put(name,n,value) {
      assert.ok(value==='Z'||(Number.isInteger(value)&&value>=0&&value<2**n),name+'='+value)
      for(let i=0;i<n;i++) row[name+i]=value==='Z'?'Z':value>>i&1
    }
    for(const [k,n] of Object.entries(stimuli)) put(k,n,values[k])
    for(const [k,v] of Object.entries(fields)) put(k,v.length,expected[k])
    rows.push(row)
  }
  return {sample,suite:{id,inputs,outputs:Object.keys(taps),rows,taps,cpu:true}}
}
