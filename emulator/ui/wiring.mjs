'use strict'
const byId=id=>document.getElementById(id)
const node=(tag,text,cls='')=>{
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  return el
}
const {revision,cards,wave}=JSON.parse(byId('snapshot').textContent)
const board=byId('board'),filter=byId('filter'),target=byId('comparePin')
const all=new Map(),groups=new Map()
for(const [id,card] of Object.entries(cards)){
  board.add(new Option(id+'　'+card.title,id))
  for(const pin of card.pins){
    pin.card=id
    all.set(pin.key.toLowerCase(),pin)
    if(!groups.has(pin.group))groups.set(pin.group,[])
    groups.get(pin.group).push(pin)
  }
}
const pins=[...all.values()]
byId('home').hidden=location.protocol==='file:'
byId('edition').textContent='配線 '+revision.slice(0,7)+'　/　'+Object.keys(cards).length+' 定義・'+all.size.toLocaleString('ja-JP')+' 端子を配線表と照合　/　波形 '+wave+' は別版'
byId('wave').textContent=wave
let selected,item
function choose(pin){
  const query=new URLSearchParams({pin:pin.key})
  if(item)query.set('item',item)
  location.hash=query.toString()
}
function button(pin){
  const b=node('button','')
  b.append(node('b',pin.ref+'.'+pin.num),node('span',pin.name||pin.device))
  b.title=pin.key+'　'+pin.device+'　'+pin.note
  b.setAttribute('aria-label',pin.key+'　'+pin.net+'　'+(pin.name||pin.device))
  if(pin===selected)b.setAttribute('aria-current','true')
  b.onclick=()=>choose(pin)
  return b
}
function list(){
  const q=filter.value.trim().toLowerCase()
  const names=p=>[p.card,p.key,p.ref+'.'+p.num,p.ref,p.net,p.device,p.name]
  const includes=(p,exact)=>names(p).some(s=>exact?s.toLowerCase()===q:s.toLowerCase().includes(q))
  const pool=board.value?cards[board.value].pins:pins
  const exact=q && pool.some(p=>includes(p,true))
  const matches=pool.filter(p=>!q||includes(p,exact))
  byId('hits').textContent=matches.length+' 端子'+(exact?' · 完全一致':'')
  const rows=matches.map(pin=>{
    const b=button(pin)
    b.replaceChildren(node('b',pin.key),node('span',pin.net))
    return b
  })
  const box=byId('pins')
  box.replaceChildren(...rows)
  const here=box.querySelector('[aria-current]')
  box.scrollTop=here?here.offsetTop-box.clientHeight/2:0
}
function compare(){
  const q=target.value.trim().toLowerCase()
  const other=all.get(q),result=byId('answer')
  byId('suggest').replaceChildren(...(q?pins.filter(p=>p.key.toLowerCase().includes(q)).slice(0,24).map(p=>new Option(p.net,p.key)):[]))
  result.textContent=!q?'カード名.部品番号.端子番号 で指定':!other?'該当する端子がありません':other===selected?'起点と同じ端子です':
    [selected,other].some(p=>p.net==='NC')?'NC は個別に開放されています':
    (other.group===selected.group?'同じ配線':'別の配線')+'　'+selected.net+' ／ '+other.net
}
function sources(pin){
  const root='https://github.com/radiann-kswg/7400SeriesProcessor/blob/'+revision+'/hw/'
  const folder='cards/'+pin.card+'/'
  const refs=[['配線表 L'+pin.line,folder+'WIRING.md#L'+pin.line],['カード定義',folder+'card.json'],['接続口の定義','system.json']]
  if(['io','reg8_574'].includes(pin.card))refs.push(['io の設計','cards/io/DESIGN.md'])
  byId('links').replaceChildren(...refs.map(([label,path])=>{
    const a=node('a',label+' ↗')
    a.href=root+path
    a.target='_blank'
    a.rel='noopener noreferrer'
    return a
  }))
}
function trace(pin){
  const group=groups.get(pin.group)
  byId('selected').textContent=pin.key+'　·　'+pin.net
  byId('status').textContent=cards[pin.card].status+'　'+cards[pin.card].title
  byId('description').textContent=[pin.device,pin.name,pin.dir,pin.note].filter(Boolean).join('　／　')
  sources(pin)
  byId('net').textContent=pin.net==='NC'?'独立した開放端子':'接続先　'+pin.net
  byId('total').textContent='起点を含む '+group.length+' 端子'
  const byCard=new Map([[pin.card,[]]])
  for(const p of group){
    if(!byCard.has(p.card))byCard.set(p.card,[])
    byCard.get(p.card).push(p)
  }
  const trace=byId('trace')
  trace.replaceChildren()
  for(const [card,list] of byCard){
    const row=node('div','','branch'),name=node('div','','name'),ends=node('div','','ends')
    name.append(node('b',card),node('span',[...new Set(list.map(p=>p.net))].join(' / ')))
    for(const p of list){
      const b=button(p)
      if(p.mate)b.lastChild.textContent='↔ '+p.mate
      ends.append(b)
    }
    row.append(name,ends)
    trace.append(row)
  }
}
function show(){
  const hash=new URLSearchParams(location.hash.slice(1))
  item=hash.get('item')
  if(!/^(A(?:[1-9]|1[0-2])|D(?:[1-9]|[1-9]\d|1[0-3]\d|14[0-2])|X[1-3])$/.test(item))item=''
  byId('item').textContent=item?'設問 '+item:''
  const key=hash.get('pin')??'acc.U1.2'
  const pin=all.get(key.toLowerCase())
  if(!pin){
    byId('edition').textContent='基準版に該当端子がありません。配線確認の初期画面に戻ります。'
    location.replace(location.href.split('#')[0])
    return
  }
  const initial=!selected
  selected=pin
  if(initial||board.value && board.value!==pin.card){board.value=pin.card;filter.value=''}
  list()
  trace(pin)
  compare()
  if(!initial)byId('selected').scrollIntoView({block:'nearest'})
}
filter.oninput=list
board.onchange=()=>{filter.value='';list()}
target.oninput=compare
document.querySelector('main').hidden=false
window.addEventListener('hashchange',show)
show()
