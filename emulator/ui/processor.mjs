import {runCPU,compareCPU,editCPU,extendCPU,verifyAdd4Fault,listing} from '../phase.mjs'
import {elapsed,label,place} from '../elapsed.mjs'
import {runBench,hex as address,decimal} from '../bench.mjs'

const $=id=>document.getElementById(id)
const hex=v=>v.toString(16).padStart(2,'0').toUpperCase()+'h'
const fields=['PC','CF','A','B','OUT']

export function programWave(cpu,previous,action) {
  if (cpu.manifest.format==='bench') {
    if (previous) throw Error('固定試験の履歴は変更できません')
    return runBench(cpu,true)
  }
  if (previous && previous.id!==cpu.manifest.id) throw Error('別機種の履歴は使用できません')
  const wave=!previous?runCPU(cpu,cpu.events,true):action.extend?extendCPU(cpu,previous):
    editCPU(cpu,previous,action.index,action.patch)
  if (wave.status==='unsettled') return {...wave,id:cpu.manifest.id}
  const standard=wave.events.length===cpu.events.length && wave.events.every((row,i)=>
    cpu.inputs.every(n=>row[n]===cpu.events[i][n]))
  if (standard && !wave.comparison) wave.comparison=compareCPU(cpu,wave)
  if (wave.comparison) wave.negative=verifyAdd4Fault(cpu)
  wave.id=cpu.manifest.id
  wave.origin=cpu.manifest.blocks.PC
  wave.revision=cpu.manifest.revision
  wave.taps=cpu.taps
  wave.listing=listing(cpu)
  return wave
}

export function configureProgram(wave,select) {
  const enabled=wave.granularity==='phase'
  for (const id of ['processor','program','advance','elapsed']) $(id).hidden=!enabled
  $('inputs').hidden=$('inspect').hidden=enabled
  $('panelTitle').textContent=enabled?'実行前後':'入力スイッチ'
  const model=enabled && wave.origin==='命令モデル'
  $('circuitTitle').textContent=model?'命令モデル（回路未定義）':enabled?'選択列の回路':'回路'
  $('diagram').setAttribute('aria-label',model?'命令モデルの現在値':'現在の結線と信号値')
  $('scopeHint').textContent=enabled?'ROM は選択列の値、命令は実行前の値です。物理端子は回路未定義です。':'列を選択すると、その時点の回路を表示します。'
  $('panelHint').textContent=enabled?'命令モデル':'0 / 1'
  $('unit').textContent=enabled?'試験行 · CLK 前後　← → で移動':'論理ステップ'
  if (!enabled) return
  $('cpuInputs').hidden=!!wave.isa
  $('bankLabel').hidden=!wave.isa?.fields.FAULT
  $('bank').replaceChildren()
  if (wave.isa) {
    $('scopeHint').textContent='試験表の1行が波形の1列です。命令欄は実行前後、回路は選択行の値です。'
    $('panelHint').textContent='命令の開始 → 終了'
    $('circuitTitle').textContent='選択行の観測点'
    $('diagram').setAttribute('aria-label','選択行の回路と信号値')
  }
  $('inputWord').replaceChildren(...Array.from({length:16},(_,v)=>new Option(v,v)))
  $('cycle').replaceChildren()
  $('branches').replaceChildren()
  listPlaces(wave,select)
  for (let i=0;i<wave.frames.length;i=wave.frames[i].instruction.last) {
    const op=wave.frames[i].instruction
    const pc=op.word===null?'':'PC '+(wave.isa?address(op.before.PC):op.before.PC)+' · '
    const bank=op.before.BANK
    if (bank!==undefined && bank!==wave.frames[i-1]?.data.BANK)
      $('bank').add(new Option(bank,i))
    $('cycle').add(new Option(op.first+'–'+op.last+'　'+pc+op.text,i))
    if (op.when==='CF=0' || wave.isa?.shortcuts?.includes(op.text.split(' ')[0])) {
      const b=document.createElement('button')
      b.textContent=op.text
      b.title='行 '+op.first+'–'+op.last
      b.dataset.index=i
      b.onclick=()=>select(i)
      $('branches').append(b)
    }
  }
  const c=wave.comparison
  $('comparison').classList.toggle('edited',!c || !!c.partial)
  $('comparison').textContent=c?(c.partial?'部分照合（実行後のみ）　':'')+c.rows+' 行 × '+c.columns+' 出力 一致':'入力・実行履歴を変更済み'
  const f=wave.negative
  $('fault').textContent=f?'負例検出　行 '+f.row+' '+f.signal+'　期待 '+f.expected+' → 実際 '+f.actual:''
}

// 番地の一覧。固定試験の機種は、その試験で通る番地だけを並べる。
function listPlaces(wave,select) {
  const rows=new Map((wave.listing??[]).map(op=>[place(op),{...op,columns:[]}]))
  for (let i=0;i<wave.frames.length;i=wave.frames[i].instruction.last) {
    const op=wave.frames[i].instruction
    if (op.word===null || op.execute===false) continue
    const key=place(op.before)
    if (!rows.has(key)) rows.set(key,{PC:op.before.PC,BANK:op.before.BANK,text:op.text,columns:[]})
    rows.get(key).columns.push(i)
  }
  const sorted=[...rows].sort(([,a],[,b])=>(a.BANK??0)-(b.BANK??0) || a.PC-b.PC)
  $('ago').replaceChildren(...sorted.map(([key,{PC,BANK,text,columns}])=>{
    const row=document.createElement('button')
    row.dataset.place=key
    for (const value of [name(wave,PC,BANK),text,'']) {
      const span=document.createElement('span')
      span.textContent=value
      row.append(span)
    }
    // 見ている列までに実行していれば直近の列へ、まだなら最初に実行する列へ移る。
    row.disabled=!columns.length
    row.onclick=()=>select(Number(row.dataset.column ?? columns[0]))
    return row
  }))
}
const name=(wave,PC,BANK)=>(BANK===undefined?'':BANK+':')+(wave.isa?address(PC):PC)

function showElapsed(wave,index) {
  const {n,latest,next,ago}=elapsed(wave.frames,index), {data}=wave.frames[index]
  const show=key=>{
    if (key===null) return 'なし'
    const parts=key.split(':').map(Number)
    return name(wave,parts.at(-1),parts.length>1?parts[0]:undefined)
  }
  $('agoNow').textContent='完了 '+n+' 命令　次の PC '+show(next)+(data.HLT||data.HALT?'（停止中）':'')+'　最後に実行した PC '+show(latest)
  for (const row of $('ago').children) {
    const run=ago.get(row.dataset.place)
    row.lastChild.textContent=label(run)+(run ? ' 命令前' : '')
    row.classList.toggle('ran',!!run)
    row.classList.toggle('next',row.dataset.place===next)
    if (run) row.dataset.column=run.column
    else delete row.dataset.column
  }
}

export function showPhase(wave,index,limit) {
  showElapsed(wave,index)
  const {instruction:op,values:v,data:d}=wave.frames[index]
  const {before,after}=op
  const low=op.first-1
  $('cycle').value=low
  for (const b of $('branches').children) b.setAttribute('aria-pressed',Number(b.dataset.index)===low)
  $('step').textContent='行 '+(index+1)+' / '+wave.frames.length+'　CLK '+v.CLK+' · '+(v.CLK?'実行後':'実行前')
  $('operation').textContent=op.text+(op.word===null?'':'　'+address(op.word,wave.isa?.instructionBytes*2||2))
  const items=[]
  for (const key of wave.isa?.panel??fields) {
    const row=document.createElement('div')
    row.classList.toggle('changed',before[key]!==after[key])
    for (const value of [key,before[key],'→',after[key]]) {
      const span=document.createElement('span')
      span.textContent=wave.isa && typeof value==='number'?display(wave.isa,key,value):value===key?key.replace(/_$/,''):value
      row.append(span)
    }
    items.push(row)
  }
  $('registers').replaceChildren(...items)
  if (wave.isa) {
    const phase=wave.isa.fields.Q?'T'+wave.isa.phases.indexOf(d.Q)+' · ':''
    $('step').textContent='行 '+(index+1)+' / '+wave.frames.length+'　'+phase+'CLK '+v.CLK
    $('advance').disabled=op.last===wave.frames.length
    $('editHint').textContent=wave.isa.assumptions.join(' ')
    $('status').textContent=v.RST?'リセット':d.RUN===0?'RUN 停止':d.HLT?'HLT · PC 保持':
      index===wave.frames.length-1?'試験終了':'整定済み'
    $('note').textContent='行 '+op.first+'–'+op.last+'　'+op.text+'　PC '+address(before.PC)+' → '+address(after.PC)
    if (phase) $('note').textContent+='　WR_n='+d.WRn+'　OSTB_n='+d.OSTBn+'　INRD_n='+d.INRDn
    if (op.text.startsWith('JNZ ')) $('note').textContent+='　直前の ZF='+before.ZF+'、CF='+before.CF+'。ZF=0 で分岐します。'
    if (op.text.startsWith('CALL ') || op.text==='RET')
      $('note').textContent+='　SP '+address(before.SP)+' → '+address(after.SP)
    if (d.BANK!==undefined) {
      $('bank').selectedIndex=d.BANK
      if (!v.RST && d.HALT) $('status').textContent=d.FAULT?'FAULT · 更新禁止':'HLT · 停止'
      $('note').textContent+='　BANK '+d.BANK+'　'+(d.SHOW?'表示 '+decimal(d.OUT)+'　桁上がり '+d.OC:
        '消灯 · 駆動端 '+d.HI+' / '+d.LO+'　保持 '+decimal(d.OUT)+'・OC '+d.OC)
    }
    return
  }
  $('inputWord').value=d.IN
  $('inputWord').disabled=$('rst').disabled=Boolean(v.CLK)
  $('rst').setAttribute('aria-pressed',Boolean(v.RST))
  $('editHint').textContent=v.CLK?'「← 戻る」で実行前の列を選ぶと編集できます。':'入力を変えると、この行から先を再計算します。'
  const end=index===wave.frames.length-1
  $('advance').disabled=end && wave.frames.length>=limit*2
  $('status').textContent=$('advance').disabled?'実行上限':v.RST?'リセット':end?'入力列の末尾':'整定済み'
  const path='PC '+before.PC+' → '+after.PC
  $('note').textContent=op.word===null?'RST でレジスタを 0 に戻します。外部入力 IN は保持します。':
    op.taken===null?op.text+'　'+path+'。色の付いた行は値が変化したレジスタです。':
    op.when==='CF=0'?'直前の CF = '+before.CF+'。'+(op.taken?'分岐成立':'分岐せず次の番地へ')+'　'+path+'。':
    path+'。'+(before.PC===after.PC?'自己分岐です。同じ番地でも 1 命令ずつ進みます。':'指定番地に分岐します。')
}

// Labels use settled nets of this column. The instruction panel uses the pre-edge word.
function display(isa,key,value) {
  if (isa.fields.FAULT && ['A','OUT'].includes(key)) return decimal(value)
  return typeof value==='number' && isa.fields[key]>=4?address(value):String(value)
}

export function processorDiagram(d,origin,{box,text,wire},isa) {
  if (isa) {
    const keys=isa.fields.Q?['PC','A','Q','RUN','WRn','OSTBn','OUT1_','OUT0_']:
      isa.fields.FAULT?['PC','A','OUT','OC','VALID','SHOW','HI','LO']:isa.panel
    const cells=keys.map((key,i)=>box(24+(i%4)*188,38+Math.floor(i/4)*120,168,94,
      key.replace(/_$/,'')+'  '+display(isa,key,d[key]),isa.fields[key]===1?key+'0':key+'0 … '+key+(isa.fields[key]-1)))
    return cells.join('')+text(390,287,'ROM　'+address(d.word,isa.instructionBytes*2),'#64f5be',18)
  }
  const line=(path,value)=>wire(path,Number(value!==0))
  const block=(x,y,label,value,sub)=>box(x,y,140,76,label+'  '+value,sub)
  if (origin==='命令モデル') {
    return block(28,42,'PC',d.PC,'番地')+block(222,42,'ROM',hex(d.word),'命令語')+
      block(414,42,'和',d.sum,d.source+' + '+(d.word&15))+block(610,42,'CF',d.CF,'フラグ')+
      text(390,162,'命令モデルの値を表示中　·　回路未定義','#afc5d5',16)+
      block(28,196,'IN',d.IN,'入力')+block(222,196,'A',d.A,'レジスタ')+
      block(414,196,'B',d.B,'レジスタ')+block(610,196,'OUT',d.OUT,'出力')
  }
  return block(28,42,'PC',d.PC,'pc3 … pc0')+
    line('M168 80H222',d.PC)+block(222,42,'ROM',hex(d.word),'D7 … D0')+
    line('M362 80H414',d.word)+block(414,42,'加算器',d.sum,d.source+' + '+(d.word&15))+
    line('M554 80H610',d.carry)+block(610,42,'CF',d.CF,'加算の桁上げ  '+d.carry)+
    line('M680 118V153H98V118',d.CF)+text(382,145,'CF → PC','#afc5d5',14)+
    block(28,196,'IN',d.IN,'IN3 … IN0')+block(222,196,'A',d.A,'a3 … a0')+
    block(414,196,'B',d.B,'b3 … b0')+block(610,196,'OUT',d.OUT,'o3 … o0')
}
