import { FORMULAS, MACHINES, PARTS, REASONS, calculate, compare, orbit, show, toNumber } from '/lustrous.mjs'

const $=id=>document.getElementById(id)
const el=(tag,props={},...children)=>{ const node=Object.assign(document.createElement(tag),props); node.append(...children); return node }
const svg=(tag,attrs={},...children)=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v)
  node.append(...children); return node
}
const LAMPS=['正確','丸め','無理数・アナログ']
const ARRIVES={ ok:'届いた', missing:'まだ届かない', saturated:'変換器が飽和', late:'前の試行の答え' }
const FAULTS={ none:'なし', flip:'片方の符号が逆', half:'尺度が半分' }
const RECEIVED={ ok:'正常', missing:'未取得', range:'範囲外', saturated:'飽和', mismatch:'前の試行なので採らない' }
const state={ formula:'difference', part:'AD633', limit:'max', where:'mid', machine:16 }

/** ひとつだけ選ぶボタンの列。選び直したら render を呼ぶ。 */
function choices(id,options,key,render){
  const box=$(id)
  box.replaceChildren(...options.map(([value,label])=>{
    const button=el('button',{ type:'button', textContent:label })
    button.dataset.v=value
    button.onclick=()=>{ state[key]=value; mark(); render() }
    return button
  }))
  const mark=()=>{ for(const b of box.children) b.setAttribute('aria-pressed',b.dataset.v===String(state[key])) }
  mark()
}

/** 管 12 本（符号・数字 8・接頭辞・単位・右端）と灯 3 つ。 */
function reading(name,view,explain=false){
  const tube=(text,dot,gapped)=>{
    const t=el('span',{ className:'tube'+(text?' on':'')+(gapped?' gapped':'') },text)
    if(dot) t.append(el('i'))
    return t
  }
  const said=view.reason ? '消灯。'+REASONS[view.reason] : view.text.replaceAll('_','')
  const row=el('div',{ className:'row' },tube(view.sign==='-'?'−':''),...view.tubes.map((t,i)=>tube(t.digit,t.dot,!i)),tube(view.prefix,false,true),tube(''),tube(''))
  row.setAttribute('role','img'); row.setAttribute('aria-label',name+'　'+said)
  const box=el('div',{ className:'reading' },el('span',{ textContent:name }),row,
    el('div',{ className:'lamps' },...LAMPS.map((label,i)=>el('span',{ className:view.lamp===i+1?'on':'', textContent:label }))))
  if(explain && view.reason) box.append(el('span',{ className:'why', textContent:REASONS[view.reason] }))
  return box
}
const signed=(x,n=5)=>(x<0?'−':'+')+Math.abs(x).toFixed(n)
const percent=x=>(x*100).toFixed(3)+' %'

/** 十進の答えを中央に置き、誤差の幅とアナログの答えを重ねる。 */
function ruler(r){
  const W=520, mid=W/2, reach=Math.max(r.error,r.gap ?? 0)*1.25, x=v=>mid+v/reach*(mid-10)
  const shift=r.value ? toNumber(r.value)-toNumber(r.exact) : 0
  const s=svg('svg',{ viewBox:`0 0 ${W} 92`, width:W, height:92, role:'img', 'aria-label':r.value?`差 ${signed(shift)}、誤差の幅 ±${r.error.toFixed(5)}`:'比べる答えがありません' },
    svg('line',{ class:'axis', x1:10, x2:W-10, y1:46, y2:46 }),
    svg('rect',{ class:'band', x:x(-r.error), width:x(r.error)-x(-r.error), y:34, height:24 }),
    svg('line',{ class:'exact', x1:mid, x2:mid, y1:26, y2:66 }),
    svg('text',{ x:mid, y:18, 'text-anchor':'middle' },'十進の答え'),
    // 幅が狭くて両端の数字が重なるときは、中央にまとめて書く。
    ...(x(r.error)-mid>110 ? [[-1,'−'],[1,'+']] : [[0,'±']]).map(([side,mark])=>
      svg('text',{ class:'dim', x:x(side*r.error), y:82, 'text-anchor':'middle' },mark+r.error.toFixed(4))))
  if(r.value){
    const at=x(shift)
    s.append(svg('path',{ class:'got', d:`M${at} 46 l-5 -7 h10 z M${at} 46 v14` }),
      svg('text',{ x:Math.max(70,Math.min(W-70,at)), y:82, 'text-anchor':'middle', ...(Math.abs(Math.abs(shift)-r.error)<reach*.35&&{ y:18 }) },'アナログ '+signed(shift)))
  }
  return s
}

/** 円の軌跡。青い帯は、位相の誤差で点が来うる範囲。 */
function circle(r,t){
  const R=88, c=100, at=a=>[c+R*Math.cos(a),c-R*Math.sin(a)]
  const arc=(from,to)=>{
    const n=Math.max(2,Math.ceil(Math.abs(to-from)*24))
    return 'M'+Array.from({length:n+1},(_,i)=>at(from+(to-from)*i/n).map(v=>v.toFixed(2)).join(' ')).join('L')
  }
  const p=orbit(t), [x,y]=[c+R*p.x,c-R*p.y]
  return svg('svg',{ viewBox:'0 0 200 200', width:200, height:200, role:'img', 'aria-label':'円の軌跡' },
    svg('path',{ class:'axis', d:'M4 100H196M100 4V196' }), svg('circle',{ class:'track', cx:c, cy:c, r:R }),
    svg('path',{ class:'done', d:arc(0,Math.min(t,2*Math.PI)) }), svg('path',{ class:'spread', d:arc(t+r.model.phase[0],t+r.model.phase[1]) }),
    svg('line',{ class:'done', x1:x, x2:x, y1:y, y2:c }), svg('circle',{ class:'exact', cx:x, cy:y, r:3 }))
}
const define=(list,rows)=>list.replaceChildren(...rows.flatMap(([k,v])=>[el('dt',{ textContent:k }),el('dd',{ textContent:v })]))

function renderCompare(){
  const turning=state.formula==='circle', t=Number($('t').value.trim()||NaN)
  $('operands').hidden=turning; $('clock').hidden=!turning; $('partRow').hidden=state.formula!=='product'
  $('scaleNote').textContent=turning ? '時刻は 0〜10 秒。1 秒で 1 ラジアン進み、横の位置（cos）を答えにします。' : 'a と b は −1〜1。電圧では 1 が 10 V です。'
  const r=compare({ ...state, a:$('a').value.trim(), b:$('b').value.trim(), t, arrives:$('arrives').value, fault:$('fault').value })
  $('tubes').replaceChildren(reading('十進の層',r.digital),reading('アナログの層',r.analog))
  const bad=r.verdict!=='agree'
  $('verdict').className=bad?'bad':''
  $('verdict').textContent=r.verdict==='agree' ? (r.k ? `差は誤差の幅に収まっています。アナログの層で信じてよいのは ${r.k} 桁です。` : '差は誤差の幅に収まっていますが、信じてよい桁がないので数字を消しています。')
    : r.verdict==='disagree' ? '差が誤差の幅を超えたので、アナログの層を止めました。' : '比べずに止めました。'+REASONS[r.reason]+'。'
  const known=Boolean(r.model)
  $('gap').hidden=$('side').hidden=!known
  if(!known) return
  $('ruler').replaceChildren(ruler(r))
  $('causes').replaceChildren(...r.causes.map(([name,width])=>el('tr',{},el('td',{ textContent:name }),el('td',{ textContent:'±'+width.toFixed(5) }))),
    el('tr',{},el('td',{ textContent:'合わせた幅' }),el('td',{ textContent:'±'+r.error.toFixed(5) })))
  const used=state.formula==='product' ? [state.part] : ['TL072C']
  $('sources').replaceChildren(...used.map(p=>el('li',{ textContent:p+'： '+PARTS[p].source })))
  $('orbit').hidden=!turning
  $('sideTitle').textContent=turning ? '軌跡と測定記録' : '測定記録'
  if(turning) $('orbit').replaceChildren(circle(r,t))
  const { key, record }=r
  define($('record'),[
    ...(turning ? [['半径のずれ',r.model.radius.map(x=>signed(x,4)).join(' 〜 ')],['位相のずれ',r.model.phase.map(x=>signed(x*180/Math.PI,2)+'°').join(' 〜 ')]] : []),
    ['試行',`世代 ${key.generation}、${key.trial} 回目`],['結果',RECEIVED[r.received]],
    ['変換値',record?.raw==null ? 'なし' : String(record.raw).replace('-','−')],['尺度','1 刻み 5/131072（±12.5 V、仮定）'],['出どころ','模擬'] ])
}

const EXAMPLES=['1 ÷ 3 × 3','1500 + 0.5','99,999,999 + 1','2 + 3 × 4','1 ÷ 99,999,999','1 ÷ 0']
function renderCalculator(){
  const digits=MACHINES[state.machine], value=calculate($('line').value,digits)
  $('machineNote').textContent=`内部は ${digits} 桁（仮）。表示はどの版も 8 桁です。`
  $('answer').replaceChildren(reading('答え',show(value),true))
  $('steps').replaceChildren(...value.steps.map(s=>{
    const view=show(s.value), sign={ '+':'＋','-':'−','*':'×','/':'÷' }[s.op] ?? ''
    return el('tr',{},el('td',{ textContent:(sign+' '+s.text).trim() }),
      el('td',{ textContent:s.value.reason ? REASONS[s.value.reason] : String(s.value.n)+(s.value.d>1n?' / '+s.value.d:'')+(s.value.rounded?'　丸めた':'') }),
      el('td',{ textContent:view.text.replaceAll('_','') }))
  }))
}

choices('formula',Object.entries(FORMULAS).map(([k,f])=>[k,f.label]),'formula',renderCompare)
choices('part',[['AD633','AD633'],['AD734A','AD734A']],'part',renderCompare)
choices('limit',[['typ','代表'],['max','最大']],'limit',renderCompare)
choices('where',[['lo','下の端'],['mid','中央'],['hi','上の端']],'where',renderCompare)
choices('machine',Object.keys(MACHINES).map(k=>[k,k+' 版']),'machine',renderCalculator)
for(const [id,options] of [['arrives',ARRIVES],['fault',FAULTS]]){
  $(id).append(...Object.entries(options).map(([value,label])=>el('option',{ value, textContent:label })))
  $(id).onchange=renderCompare
}
for(const id of ['a','b','t']){
  const text=$(id), slide=$(id+'Slide')
  slide.value=text.value
  text.oninput=()=>{ slide.value=text.value; renderCompare() }
  slide.oninput=()=>{ text.value=slide.value; renderCompare() }
}
$('examples').append(...EXAMPLES.map(text=>el('button',{ type:'button', textContent:text, onclick(){ $('line').value=text; renderCalculator() } })))
$('line').oninput=renderCalculator
renderCompare(); renderCalculator()
