// README の「画面」の画像を撮る。先に npm run gui を起動しておく。
//   node docs/design/images/shoot.mjs <出力フォルダ> [名前の一部]
// Chrome の場所は CHROME_PATH、画面の番号は PORT で変えられる。普段のプロファイルには触れない。
import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const [out='.temp/shots',only='']=process.argv.slice(2)
const site='http://127.0.0.1:'+(process.env.PORT ?? 7457)
const example=name=>`{const e=document.getElementById('example');e.value='${name}';e.dispatchEvent(new Event('change'))}`
const click=selector=>`document.querySelector('${selector}').click()`
// スイッチの行を名前で探し、0・1・Z・1 回打つの何番目かを押す
const press=(net,nth)=>`[...document.querySelectorAll('#inputs > *')].find(row=>row.textContent.trim().startsWith('${net}')).querySelectorAll('button')[${nth}].click()`
const enter=ref=>`document.querySelector('[data-part="${ref}"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`
const SHOTS=[
  // 名前、番地、高さ、撮る前の操作
  ['sandbox_counter','/',860,[example('counter')]],
  ['sandbox_ripple','/',860,[example('ripple'),click('#back'),click('#back')]],
  ['sandbox_jk','/',860,[example('jk_latch')]],
  ['sandbox_mixed','/',860,[example('mixed_family'),click('#diagnostics button')]],
  ['sandbox_symbol','/',860,[example('card-7400sCCP8-acc'),click('#look [data-v=symbol]'),...['R7','R5','R2','R0'].map(net=>press(net,1)),press('ACK',3),click('#fit')]],
  ['sandbox_inside','/',860,[example('half_adder'),enter('U1'),click('#selected .actions:last-child button'),click('#figure figcaption button:nth-child(3)'),`document.querySelector('#figure').scrollTop=110`]],
  ['sandbox_cpu','/',860,[example('cpu-td4')]],
  ['lustroussignal','/lustroussignal',860,[click('#where [data-v=hi]')]],
  ['cpu_elapsed','/examples',965,[`[...document.querySelectorAll('#profiles button')].find(b=>b.textContent.startsWith('TD4')).click()`,`[...document.querySelectorAll('#branches button')].find(b=>b.textContent.includes('14')).click()`]],
]

mkdirSync(out,{recursive:true})
const wait=ms=>new Promise(done=>setTimeout(done,ms))
const chrome=spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--remote-debugging-port=9333','--user-data-dir='+mkdtempSync(join(tmpdir(),'shoot-')),'--hide-scrollbars','about:blank'],{stdio:'ignore'})
let failed=false
try {
  let pages
  for (let i=0;i<40 && !pages;i++) { await wait(250); pages=await fetch('http://127.0.0.1:9333/json').then(r=>r.json()).catch(()=>null) }
  const socket=new WebSocket(pages.find(page=>page.type==='page').webSocketDebuggerUrl)
  await new Promise(done=>socket.onopen=done)
  let id=0
  const pending=new Map()
  socket.onmessage=event=>{
    const message=JSON.parse(event.data)
    if (message.id) pending.get(message.id)(message.result)
    else if (message.method==='Runtime.exceptionThrown') { failed=true; console.error(message.params.exceptionDetails.exception?.description) }
  }
  const send=(method,params={})=>new Promise(done=>{ pending.set(++id,done); socket.send(JSON.stringify({id,method,params})) })
  await send('Page.enable'); await send('Runtime.enable')
  for (const [name,path,height,steps] of SHOTS.filter(([name])=>name.includes(only))) {
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height,deviceScaleFactor:2,mobile:false})
    await send('Page.navigate',{url:site+path}); await wait(1500)
    for (const expression of steps) { await send('Runtime.evaluate',{expression}); await wait(500) }
    const {data}=await send('Page.captureScreenshot',{format:'png'})
    writeFileSync(join(out,name+'.png'),Buffer.from(data,'base64'))
    console.log(name)
  }
  await send('Browser.close')
} finally { chrome.kill() }
process.exit(failed ? 1 : 0)
