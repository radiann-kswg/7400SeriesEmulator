import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pins } from './compare.mjs'
import { vectors } from './cases.mjs'
import { patterns } from './patterns.mjs'
import { cpuRegistry } from './cpu/registry.mjs'
import { wiringPage } from './wiring.mjs'

// Cache the checked card for interactive input. Opening or resetting it rechecks Git.
const cards=new Map()

const routes = new Map([
  ['/', 'ui/sandbox.html'], ['/sandbox.css','ui/sandbox.css'],['/terminal.css','ui/terminal.css'], ['/sandbox-ui.mjs','ui/sandbox.mjs'], ['/sandbox.mjs','sandbox.mjs'],
  ...['timed.mjs','observe.mjs','elapsed.mjs','catalog.mjs','inside.mjs','parts.json','timing.json','palette.json'].map(f=>['/'+f,f]),
  // 仮想 IC・端子表・名称はサブモジュールの正本をそのまま渡す。
  ...['structures/js/index.mjs','structures/js/catalog.generated.mjs','structures/families/r48.json','structure4000/families/r48.json','series4000/docs/design/pinouts.json',
    'collection/overview/7400_series_ic_overview.json','series4000/overview/4000_series_ic_overview.json',
    'collection/seriesK1/overview/categories/_unverified.json','collection/seriesVariousDIP/overview/various_dip_series_ic_overview.json'].map(f=>['/'+f,'../'+f]),
  ...['half_adder','ripple','counter','jk_latch','mixed_family'].map(id=>['/sandbox/'+id+'.json','examples/sandbox/'+id+'.json']),
  ...['x12y12pxMaruMinya.woff2','x8y12pxDenkiChip.woff2','x14y24pxHeadUpDaisy.ttf'].map(f=>['/fonts/'+f,'ui/fonts/'+f]),
  ['/examples', 'ui/index.html'], ['/ui.css','ui/style.css'], ['/ui.mjs','ui/app.mjs'],
  ['/emulator/ui/wiring.mjs','ui/wiring.mjs'], ['/emulator/ui/wiring.css','ui/wiring.css'],
  ['/behavior.mjs','behavior.mjs'], ['/behavior.json','behavior.json'],
  ['/timeline.mjs','ui/timeline.mjs'],
  ['/lustroussignal','ui/lustrous.html'], ['/lustrous.css','ui/lustrous.css'], ['/lustrous-ui.mjs','ui/lustrous.mjs'], ['/lustrous.mjs','lustrous.mjs'],
  ['/td4.mjs','td4.mjs'], ['/processor.mjs','ui/processor.mjs'],
  ['/phase.mjs','phase.mjs'], ['/bench.mjs','bench.mjs'],
  ['/engine.mjs','engine.mjs'], ...['nand','bus','ripple','feedback'].map(id=>['/'+id+'.json','examples/'+id+'.json'])
])
const types={html:'text/html',mjs:'text/javascript',css:'text/css',json:'application/json',woff2:'font/woff2',ttf:'font/ttf',svg:'image/svg+xml'}
const port=Number(process.env.PORT || 7457)
const host='127.0.0.1'
const origin='http://'+host+':'+port
const server=createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(req.headers.host!==host+':'+port || (req.headers.origin && req.headers.origin!==origin)) {
    res.writeHead(403).end(); return
  }
  try {
    if(req.method==='GET' && req.url==='/wiring'){
      const page=wiringPage()
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(page)
      return
    }
    // 素子図と教材の図は、両 Structure の families と patterns の SVG だけを渡す。
    const path=routes.get(req.url) ?? (/^\/structure(?:s|4000)\/(?:families|patterns)\/\w+\/svg\/\w+\.svg$/.test(req.url) ? '..'+req.url : null)
    if (path && req.method==='GET') {
      const data=await readFile(new URL(path,import.meta.url))
      res.writeHead(200,{'Content-Type':types[path.split('.').pop()]+'; charset=utf-8'}).end(data)
      return
    }
    const starter=req.url.match(/^\/starter\/((?:card|cpu)-[\w-]+)\.json$/)?.[1]
    if ((req.url==='/starters.json' || starter) && req.method==='GET') {
      const starters=await import('./starter.mjs')
      const data=starter ? await starters.open(starter) : starters.list()
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))
      return
    }
    const match=req.url.match(/^\/cpu\/([a-z0-9][a-z0-9_-]*)\.json(?:\?test=([a-z0-9_-]+))?$/)
    const cpu=match?.[1] ?? (req.url==='/td4.json'?'td4':null)
    if ((req.url==='/cpus.json' || cpu) && req.method==='GET') {
      const registry=cpuRegistry()
      const data=cpu?await registry.open(cpu,match?.[2]):registry.list
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))
      return
    }
    if (req.url==='/4030.json' && req.method==='GET') {
      const versions=pins(['4030'],false)
      const [[{inputs,rows},gates]]=patterns('4030')
      const parts=gates.map(({a,b,y},i)=>({ref:'G'+i,model:'XOR',in:[a,b],out:y}))
      const events=[0,85,170,255].map(i=>Object.fromEntries(inputs.map(n=>[n,rows[i][n]])))
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({inputs,parts,events,versions}))
      return
    }
    const id=req.url.match(/^\/card\/(out|reg8_574)$/)?.[1]
    if (id && req.method==='POST' && req.headers['content-type']==='application/json') {
      let body=''
      for await (const chunk of req) {
        body+=chunk
        if(body.length>50000) throw Error('Input too large')
      }
      const events=JSON.parse(body)
      if (!Array.isArray(events) || events.length>128) throw Error('最大 128 ステップです。')
      if (!events.length || !cards.has(id)) {
        const versions=pins([id],false)
        const {cardFor,traceCard}=await import('./cards.mjs')
        cards.set(id,{card:cardFor(id),inputs:vectors(id).inputs,traceCard,versions})
      }
      const {card,inputs,traceCard,versions}=cards.get(id)
      const bits=(a,p)=>Object.fromEntries(Array.from({length:8},(_,i)=>[p(i),(a>>i)&1]))
      const d=a=>bits(a,i=>'D'+i)
      const a=v=>bits(v,i=>'A'+(i>>2)+'_'+['X0','X1','X2','Y'][i%4])
      const demo=id==='reg8_574' ?
        [{...d(0xa5),CLK:0,OE_n:0},{CLK:1},{CLK:0,...d(0x5a)},{OE_n:1},{OE_n:0},{CLK:1}] :
        [{...a(0x8b),CLK:0,OUTLD_n:0,WINH:0,CLR:0,C:0,SH0_n:1,SH1_n:1},
          {CLK:1},{SH0_n:0,SH1_n:0},{CLK:0,WINH:1,...a(0),C:1},{CLK:1},
          {CLK:0,WINH:0},{CLK:1},{CLR:1,SH0_n:1,SH1_n:1}]
      const rows=[]
      for (const patch of events.length ? events : demo) {
        if (!patch || Array.isArray(patch) || typeof patch!=='object' ||
          Object.entries(patch).some(([k,v])=>!inputs.includes(k) || ![0,1].includes(v)))
          throw Error('Invalid input')
        const row={...rows.at(-1),...patch}
        if(inputs.some(k=>!Object.hasOwn(row,k))) throw Error('Missing input')
        rows.push(row)
      }
      const result=traceCard({id,inputs,outputs:[],rows},card,true)
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({...result,inputs,events:rows,versions}))
      return
    }
    res.writeHead(404).end()
  } catch(e) {
    console.error(e.message)
    if(req.url==='/wiring'){
      res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'}).end('基準版 df2dcd7 の配線を照合できません。processor または隣の 7400SeriesProcessor の履歴と端末のログを確認してください。')
      return
    }
    const detail=e.code==='ERR_ASSERTION' || /^(Missing, dirty|Upstream pin|No pinned|未登録の CPU|開けない回路です|(?:manifest|isa|program\/demo|circuit\/(?:taps|logic)|tests\/demo)\.json)/.test(e.message)
      ? e.message.split('\n')[0] : e.code==='ENOENT' ? '参照ファイルがありません。' : '入力または参照版を確認してください。'
    res.writeHead(400,{'Content-Type':'text/plain; charset=utf-8'}).end(req.url.split('?')[0]+'　'+detail)
  }
})
server.listen(port,host,()=>console.log('7400SeriesEmulator  '+origin))
