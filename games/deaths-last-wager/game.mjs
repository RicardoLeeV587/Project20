import {items,stages,types,bets,goal,outcome,betProgress,create,newStage,deal,roll,score,cast,blocked,price,settle,rescue,revive,shop,buy} from './rules.mjs'
import {wake,mute,muted,sound} from './sound.mjs'
const $=q=>document.querySelector(q), root=$('#root'), modal=$('dialog')
const key='project20.deathsLastWager.v1'
let s,home=true,busy=false,record={runs:0,wins:0,best:0}
try{
  const save=JSON.parse(localStorage.getItem(key))
  if(save){s=save.s;record=save.record;mute(save.muted)}
}catch{}
function persist(){
  try{localStorage.setItem(key,JSON.stringify({s,record,muted}))}catch{}
}
const roman=['I','II','III','IV','V','VI','VII']
const pick=a=>a[Math.floor(Math.random()*a.length)]
const paths={
  audio:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  silent:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  menu:'M3 6h18M3 12h18M3 18h18',
  reroll:'M3 11A9 9 0 0 1 19 6l2 3m0-6v6h-6m6 4A9 9 0 0 1 5 18l-2-3m0 6v-6h6',
  check:'M12 2 21 12l-9 10-9-10z M8 12l3 3 5-6',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  close:'M5 5l14 14M5 19 19 5',
  next:'M4 12h16m-6-6 6 6-6 6',
  back:'M20 12H4m6-6-6 6 6 6'
}
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="${paths[id]}"/></svg>`
const coin=`<i class="coin" aria-label="灵魂">✦</i>`
const art=id=>`<i class="art" style="--x:${id%4*100/3}%;--y:${Math.floor(id/4)*100/3}%"></i>`
const line=`<div class="flourish" aria-hidden="true">◆ ✦ ◆</div>`
const btn=(act,label,cls='',disabled=false,title='')=>`<button data-a="${act}" class="${cls}" ${disabled?'disabled':''} ${title?'aria-label="'+title+'" title="'+title+'"':''}>${label}</button>`
const audio=()=>btn('sound',icon(muted?'silent':'audio'),'circle audio',false,muted?'开启声音':'关闭声音')
const toolbar=()=>`<nav>${audio()}${btn('guide',icon('book'),'circle',false,'玩法与骰型')}${!home?btn('menu',icon('menu'),'circle',false,'菜单'):''}</nav>`
const header=(sub,title)=>`<div class="kicker">${sub}</div><h2>${title}</h2>${line}`
const quote=q=>`<div class="quote">“ ${q} ”</div>`
const primary=(act,label,d=false)=>btn(act,label,'btn red',d)
const second=(act,label,d=false)=>btn(act,label,'btn',d)
const info=(a,b)=>`<div class="row"><span>${a}</span><b>${b}</b></div>`
const wait=t=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?t*.27:t))
const name=id=>id===-2?'献祭':id===-1?stages[s.level][0]:items[id][0]
const live=()=>s&&!['won','lost'].includes(s.phase)
const stageName=n=>`第${'一二三四五六七'[n]}场 · ${stages[n][0]}`
$('#sparks').innerHTML=Array.from({length:42},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:-${Math.random()*14}s;animation-duration:${6+Math.random()*9}s;--drift:${Math.random()*120-60}px"></i>`).join('')
$('#trim').innerHTML=`<svg width="0" height="0"><defs><g id="vine" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M1 91V1H91M6 54V6H54 M1 32Q23 26 30 10Q22 8 16 15Q8 22 10 30Q26 23 32 1 M39 6q22 9 29-5M6 39q9 22-5 29"/><path d="M1 78L5 83L1 88 M78 1L83 5L88 1 M9 9L19 13L13 19Z M22 22L38 38L32 22Z" fill="currentColor"/></g></defs></svg>`+Array.from({length:4},()=>'<svg class="corner" viewBox="0 0 94 94"><use href="#vine"/></svg>').join('')
function draw(){
  persist()
  if(home){
    root.innerHTML=`<main class="cover">${toolbar()}
      <div class="title"><div class="english">DEATH’S LAST WAGER</div>
      <h1>死神的赌桌</h1>${line}
      ${quote(live()?'你的椅子还热着。':'你已经死了。赢下七场，我就把命还你。')}
      ${primary('start',live()?'继续赌局':'入 座 赴 赌')}
      <div class="links">${btn('guide',icon('book')+' 玩法说明')}${live()?btn('restart','重新开始'):record.runs?btn('record','往日赌局'):''}</div></div></main>`
    return
  }
  if(s.phase==='play')board()
  else {
    let content=''
    switch(s.phase){
      case 'origin':
        content=header('THE FIRST GIFT','挑一件随葬品')+quote('头一件免费。往后，我们拿灵魂结账。')+
          offers(s.offer,true)+'<p>遗物自动生效，伴随你到第七场。另赠「背面镜」。</p>'
        break
      case 'shop': content=market();break
      case 'bet': {
        const b=bets[s.nextBet]
        content=header('A PRIVATE AGREEMENT','死神契约')+quote('小赌怡情。至于大赌……你还剩几条命？')+
        `<div class="contract">${art(4)}<h3>${b[0]}</h3><p>${stageName(s.level+1)} · ${goal({level:s.level+1})} 分</p>${stages[s.level+1][2]}<hr>下场过关时，${b[1]}<p>成功 <b>+4 ${coin}</b>　失败 <em>−4 ${coin}</em></p></div>
        <p>现有 ${s.souls} 枚。先履约，后领奖。灵魂归零即败。</p>
        <div class="actions">${second('decline','婉拒')}${primary('accept','签下契约')}</div>`
        break
      }
      case 'rescue':
        content=header('ONE MORE BREATH','再借一口气')+quote('气息按口卖。恕不找零。')+
          `<h3>${stageName(s.level)} · 还差 ${goal(s)-s.score} 分</h3>
          <p>花 ${rescue} 枚灵魂换最后一手，用过的牌不会恢复。<br>现有 ${s.souls} ${coin}${s.bet!==null?' · 契约仍有效':''}</p>
          <div class="actions">${second('quit','认输')}${primary('revive','续命 −5 '+coin)}</div>`
        break
      default: content=ending()
    }
    root.innerHTML=`<main class="scene">${toolbar()}<section class="panel ${s.phase}">${content}</section></main>`
  }
}
function offers(ids,first=false){
  return `<div class="offers">${ids.map(id=>{
    const [n,desc,cost]=items[id]
    const poor=!first&&s.souls<=cost
    return btn((first?'origin:':'buy:')+id,`${art(id)}<div class="details"><small>${id>6?'遗 物':'秘 牌 · 每场一次'}</small><h3>${n}</h3><span>${desc}${id===10?' 每手可付 1 灵魂，最终倍率 ×1.5。':''}</span></div>
      <strong>${first?'选取':cost+' '+coin}</strong>`,'offer',poor)
  }).join('')}</div>`
}
function market(){
  const n=s.level+1
  return header('WAGER '+roman[s.level]+'  /  '+s.score+' 分','渡口商店')+
  quote(s.last.points>=500?'我得查查是谁把这几样东西摆在一起的。':s.betWon===true?'你连我的私房钱也赢走了。':'恭喜。你又买得起一些坏习惯了。')+
  `<p>过关 +${s.bonus} ${s.betWon===null?'':' · 契约 '+(s.betWon?'+4':'−4')}　余额 <b>${s.souls} ${coin}</b>　${btn('inventory','查看持有','link')}</p>
  ${s.bought?`<div class="purchase">${art(s.purchase)}<h3>已获得 · ${name(s.purchase)}</h3>${items[s.purchase][1]}</div>`:offers(s.offers)}
  <p>下场 · ${stages[n][0]}　<b>${stages[n][1]} 分</b><br>${stages[n][2]}</p>
  <div class="actions">${s.bought?'':second('shuffle',icon('reroll')+' 换一批 −1 '+coin,s.souls<=1)}${primary('proceed',(s.bought?'继续':'跳过购买')+' '+icon('next'))}</div>
  <small>限购一件 · 留 6 枚可续命 · 秘牌最多 4 张</small>`
}
function ending(){
  const win=s.phase==='won'
  return header(win?'MEMENTO VIVERE':'MEMENTO MORI',win?'重返人间':'长眠于此')+
  quote(win?'收好你的心跳。下次来，请先敲门。':!s.souls?'契约上写得很清楚。用小字写的。':'椅子可以带走，反正你要坐很久。')+
  `<h3>${win?'七场全胜 · 你赢回了生命':!s.souls?'违约扣除 4 枚灵魂，筹码耗尽':stageName(s.level)+' · 还差 '+(goal(s)-s.score)+' 分'}</h3>
  <div class="stats">${info('本场',s.score+' / '+goal(s))}${info('总得分',s.total)}${info('最高一手',s.best)}${info('履约成功',s.wonBets+' 次')}${info('剩余灵魂',s.souls+' '+coin)}</div>
  <div class="collection">${[...s.relics,...s.cards].map(id=>btn('inventory',art(id),'mini',false,name(id))).join('')}</div>
  <div class="actions">${second('home','回到标题')}${primary('again','再赌一局')}</div>`
}
function diceFace(n){
  const spots=[[4],[2,6],[2,4,6],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1]
  return `<i class="face v${n}">${spots.map(i=>`<i style="grid-area:${1+Math.floor(i/3)}/${1+i%3}"></i>`).join('')}</i>`
}
function cube(n){
  const side=[1,2,3].filter(x=>x!==n&&x!==7-n)
  return `<span class="cube">${[n,side[0],side[1],7-n,7-side[0],7-side[1]].map(diceFace).join('')}</span>`
}
function dieBtn(n,i){
  const lock=s.held.includes(i),ice=i===s.ice
  return btn('hold:'+i,`${cube(n)}<span>${ice?'冻结':lock?icon('lock')+' 保留':''}</span>`,'die '+(ice?'ice':lock?'held':''),ice,n+'点'+(lock?' 已保留':ice?' 已冻结':' 点击保留'))
}
function gear(){
  return `<div class="rack"><div class="cards">${s.cards.map(id=>btn('card:'+id,art(id)+'<span>'+name(id)+'</span>','card '+(s.used.includes(id)?'used':''),false,name(id)+' '+items[id][1])).join('')}</div>
    <div class="rackLine"></div>
    <div class="relics">${s.relics.map(id=>btn('relic:'+id,art(id),'relic '+(id===10&&!s.paid?'pay':''),false,name(id)+' '+items[id][1])).join('')}</div></div>`
}
function contractNotice(o){
  if(o.fatal)return '违约 −4 · 灵魂归零，本局失败'
  if(o.betWon===false)return '违约 −4 · 扣款后剩 '+o.souls+' 枚灵魂，可过关'
  return o.betWon?'履约 +4 · 可过关':''
}
function tableHint(o=outcome(s)){
  if(o.betWon!==null)return contractNotice(o)
  const prev=s.history.at(-1)
  if(s.level===2&&prev!=null)return '上一手 · '+types[prev][0]+'（再用减半）'
  if(s.level===6&&prev!=null)return '减半 · '+[...new Set(s.history)].map(t=>types[t][0]).join('、')
  if(s.ice>=0)return '冻结骰无法重投或改点'
  if(!s.rolls)return s.cards.every(id=>s.used.includes(id))?'重投与秘牌均已用完':'重投已用完，仍可用牌'
  if(s.held.length)return '已保留 '+s.held.length+' 颗 · 再点可放开'
  return s.level===0&&!s.history.length?'点骰子保留，再重投其余骰子':'点击骰子保留或放开'
}
function board(){
  const r=score(s),o=outcome(s,r),last=s.history.length>=2
  const hint=tableHint(o)
  root.innerHTML=`<main class="board">
  <header>${toolbar()}
    <div class="ledger"><h3>${stageName(s.level)}</h3>
    <div class="meter"><b>${s.score}</b> / ${goal(s)}</div><div class="track"><i style="width:${100*s.score/goal(s)}%"></i></div>
    <small>${last?(s.revived?'续命一手':'最后一手'):'第 '+(s.history.length+1)+'/3 手'} · 差 ${goal(s)-s.score} 分</small></div>
    <div class="purse">${btn('soul',coin+' '+s.souls+' <small>灵魂</small>')}${s.bet!==null?btn('bet','契约 · '+bets[s.bet][0],'link'):''}</div>
    ${quote(s.quote)}
  </header>
  <div class="felt">
    <div class="rule">${stages[s.level][2]}</div>
    <div class="dice">${s.dice.map(dieBtn).join('')}</div>
    <div class="hint" role="status">${o.fatal?'<em>'+hint+'</em>':hint}</div>
    ${btn('detail',`<strong>${types[r.t][0]}</strong><span>${r.base} × <b>${r.mult}</b> = </span><em>${r.points}</em>${icon('book')}`,'formula',false,'计分明细')}
    <div class="actions">${second('roll',icon('reroll')+' 重投 · '+s.rolls,!s.rolls||s.held.length+(s.ice>=0?1:0)===5)}${primary('settle',o.fatal?'结算即败':icon('check')+(o.reached?' 结算过关':' 结算得分'))}</div>
    <div class="tray">${gear()}${btn('inventory','秘牌 · 每场一次　 /　遗物 · 自动生效','caption')}</div>
  </div></main>`
}
function openBox(content,wide=false){
  modal.innerHTML=btn('close',icon('close'),'circle close',false,'关闭')+content
  modal.className=wide?'wide':''
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function guide(){
  openBox(header('RULES OF THE HOUSE','赌桌手册')+`<div class="manual">
  <p><b>七场全胜，赢回生命。</b>每场从零计分，三手内累计达标即可过关。每提前一手过关，多得 1 灵魂。</p>
  <p>每手自动掷出五骰。<b>点骰子保留，再点放开</b>。可重投其余骰子，或随时结算。点算式看明细。</p>
  <p>底分为五骰点数之和，只取最高一种骰型。先加底分和倍率，再连乘，最后向下取整。</p>
  <div class="typeList">${types.map(([n,m,d])=>info(n+' · '+d,'×'+m)).join('')}</div>
  <p><b>秘牌</b>每张每场限用一次，下一场自动恢复。<b>遗物</b>始终生效，殉道杯可额外点按献祭。变点不影响保留状态。</p>
  <p><b>灵魂</b>只在本局有效。过关得 4 枚，可买一件藏品。每场失败可付 5 枚续一手，须留下最后一枚。契约自愿签订，违约耗尽灵魂会直接出局。</p>
  </div>${primary('close','回到桌边')}`,true)
}
function inventory(){
  openBox(header('MEMENTOS','随身藏品')+`<div class="manual">${[...s.cards,...s.relics].map(id=>`<div class="owned">${art(id)}<div><b>${name(id)}</b> · ${id>6?'遗物':s.used.includes(id)?'下场恢复':'秘牌'}<br>${items[id][1]}${id===10?' 每手可付 1 灵魂，最终倍率 ×1.5。':''}</div></div>`).join('')}</div>${second('close','返回')}`)
}
function breakdown(){
  const r=score(s),{t,raw,steps,points,base,mult}=r
  openBox(header('THE RECKONING','计分明细')+
    info(types[t][0]+' · 点数总和',raw+' × '+types[t][1])+
    steps.map(x=>info(name(x.id)+' · '+x.desc,x.base+' × '+x.mult)).join('')+
    `<h3>${base} × ${mult} → ${points} 分</h3><p>${contractNotice(outcome(s,r))||'离达标还需 '+(goal(s)-s.score)+' 分'}</p>${second('guide','查看全部骰型')}`)
}
let preview
function cardBox(id,a,b){
  const item=id===-2?10:id
  const why=blocked(s,id),v=preview=cast(s,id,a,b)
  const target=id>=0&&id<=2,copy=id===2,selected=copy?b:a
  const showSample=copy&&a!=null
  let select=''
  if(target&&!why){
    select=`<p>${copy?(showSample?'再选要改写的骰子':'先选一颗作为样本'):'选择要改点的骰子'}</p><div class="targets">${s.dice.map((x,i)=>btn('select:'+id+':'+(showSample?a+':':'')+i,diceFace(x),'target '+(i===selected||copy&&i===a?'chosen':''),i===s.ice&&(!copy||showSample)||showSample&&x===s.dice[a],x+' 点 · 第'+(i+1)+'颗')).join('')}</div>`
    if(showSample)select+=btn('card:2','重选样本','link')
    if(id===0&&a!=null)select+=`<div class="actions">${[-1,1].map(j=>btn('select:0:'+a+':'+j,j===1?'＋ 1':'− 1',b===j?'btn red':'btn',!cast(s,id,a,j))).join('')}</div>`
  }
  const r=v&&score(v),notice=v&&contractNotice(outcome(v,r))
  openBox(art(item)+`<h2>${name(id)}</h2><p>${id===-2?'付 1 灵魂，本手最终倍率 ×1.5，每手限一次。':items[id][1]}</p>
    ${select}${why?'<p>'+why+'</p>':v?`<div class="preview">${target||id===3||id===6?v.dice.join('　')+'<br>':''}${types[r.t][0]} · ${score(s).points} → <b>${r.points} 分</b>${price(id)?'　余 '+v.souls+' '+coin:''}${notice?'<br>若立即结算，'+notice:''}</div>`:!target?'冻结阻止了这次改点':'<p>选好后可预览得分</p>'}
    <div class="actions">${second('close','返回')}${primary('apply',id===-2?'献祭':'使用秘牌',!v)}</div>`)
}
async function tumble(ids=[0,1,2,3,4]){
  busy=true
  draw()
  sound('roll',ids.length)
  ids.forEach((i,j)=>{
    let el=document.querySelectorAll('.die')[i]
    el.style.setProperty('--delay',j*32+'ms')
    el.style.setProperty('--turn',i%2?'1':'-1')
    el.classList.add('rolling')
  })
  await wait(530+ids.length*32)
  document.querySelectorAll('.rolling').forEach(el=>el.classList.remove('rolling'))
  busy=false
}
function reaction(r){
  if(r.t===7)return '五条？来人，称一称这副骰子。'
  if(r.points>=650)return '够了。再赢下去，我得把镰刀典当了。'
  if(r.steps.length>=3)return '这几件东西，原来还能这么用。'
  if(r.steps.some(x=>x.id===-1&&x.desc==='得分减半'))return '旧把戏，只值一半的掌声。'
  if(s.souls<=2)return '你的灵魂，薄得能透光了。'
  if(r.points>=220)return pick(['漂亮。我差点鼓了掌。','慢点，我的算盘有些年头了。'])
  if(r.points<45)return pick(['别泄气，至少你的葬礼很体面。','要我替你把灯调亮一点吗？'])
  return pick(['别急，永恒最不缺的就是时间。','你生前也这么谨慎吗？','我喜欢你以为自己有选择的样子。','再来。墓园还没打烊。'])
}
function finish(){
  record.runs++
  if(s.phase==='won')record.wins++
  record.best=Math.max(record.best,s.best)
  sound(s.phase==='won'?'score':'lost',1)
}
async function count(){
  busy=true
  const r=score(s),o=outcome(s,r), big=r.points>=300||r.t>=6
  const el=$('.formula'),msg=$('.hint')
  el.classList.add('counting')
  const seq=[{id:null,desc:types[r.t][0],base:r.raw,mult:types[r.t][1]},...r.steps]
  let k=0
  for(const x of seq){
    sound('chain',k++)
    msg.innerHTML=x.id===null?'清点赌注':name(x.id)+' · '+x.desc
    const obj=$('[data-a="relic:'+x.id+'"]')||$('[data-a="card:'+x.id+'"]')
    obj?.classList.add('active')
    el.innerHTML=`<strong>${x.base}</strong> × <em>${x.mult}</em>`
    await wait(x.id===null?240:405)
  }
  sound('score',big)
  el.innerHTML=`<strong>${types[r.t][0]}</strong><em class="reward">+${r.points}</em>`
  if(big)root.classList.add('boom')
  const say=o.fatal?'分数够了。可惜，灵魂不够。':reaction(r)
  msg.textContent=contractNotice(o)||(o.reached?'达 标':r.income?'窃魂鸦 · 灵魂 +1':'')
  $('.quote').textContent='“ '+say+' ”'
  $('.ledger small').textContent=o.fatal?'违约出局':o.reached?'目标达成':'还差 '+(goal(s)-s.score-r.points)+' 分'
  $('.track i').style.width=Math.min(100,100*(s.score+r.points)/goal(s))+'%'
  const meter=$('.meter b'),start=performance.now(),old=s.score
  function climb(){
    const p=Math.min((performance.now()-start)/420,1)
    meter.textContent=old+Math.round(r.points*(1-(1-p)**3))
    if(p<1)requestAnimationFrame(climb)
  }
  climb()
  settle(s)
  if(s.phase==='next'){deal(s);s.quote=say}
  if(!live())finish()
  persist()
  await wait(big||s.phase!=='play'?1440:860)
  root.classList.remove('boom')
  if(s.phase==='play')await tumble()
  else{draw();busy=false}
}
function advance(takeBet){
  s.pending=takeBet?s.nextBet:null
  s.level++
  newStage(s)
  tumble()
}
function start(){
  home=false
  if(!live())s=create()
  draw()
}
function action(code){
  if(busy)return
  wake()
  const [act,...args]=code.split(':'),[id,a,b]=args.map(Number)
  if(!['sound','settle','roll','hold'].includes(act))sound('tap')
  switch(act){
    case 'sound':
      mute(!muted);persist()
      document.querySelectorAll('.audio').forEach(el=>el.outerHTML=audio())
      if(!muted)sound('coin')
      return
    case 'guide':return guide()
    case 'detail':return breakdown()
    case 'inventory':return inventory()
    case 'record':return openBox(header('THE LEDGER','往日赌局')+info('终局',record.runs)+info('重生',record.wins)+info('最高一手',record.best))
    case 'soul':return openBox(header('SOULS','灵魂筹码')+`<h3>${coin} ${s.souls}</h3><p>过关收入 4 枚，每省一手额外 +1。可购买藏品或支付特殊代价。留足 6 枚，失手时就能花 5 枚换最后一手。</p><p>只有违约能扣掉最后一枚灵魂。归零即败。</p>`)
    case 'bet':return openBox(header('THE PACT',bets[s.bet][0])+`<p>本场过关时，${bets[s.bet][1]}。<br>成功 +4 灵魂，失败 −4。归零即败。</p>`+info('已结算',s.history.length+' 手')+info('已用牌',s.cardsPlayed+' 张')+info('契约进度',betProgress(s))+(outcome(s).reached?info('现在结算',contractNotice(outcome(s))):''))
    case 'menu':return openBox(header('INTERLUDE','暂歇片刻')+`<div class="options">${primary('close','继续')}${second('guide','赌桌手册')}${second('home','保存并回到标题')}${btn('restart','放弃本局','link')}</div>`)
    case 'restart':return openBox(header('FAREWELL','放弃当前进度？')+'<p>重新入座将从第一场开始。</p><div class="actions">'+second('close','返回')+primary('again','重新开始')+'</div>')
    case 'card':case 'select':return cardBox(id,a,b)
    case 'relic':
      return openBox(art(id)+`<h2>${name(id)}</h2><p>${items[id][1]}</p>`+(id===10?`<p>已花 ${s.spent} 枚，倍率 +${s.spent}。每手可额外献祭 1 枚，本手最终倍率 ×1.5。</p>${primary('card:-2',blocked(s,-2)||'献祭一枚',!!blocked(s,-2))}`:second('close','知道了')))
  }
  modal.close()
  switch(act){
    case 'home':home=true;break
    case 'again':s=null;return start()
    case 'start':return start()
    case 'origin':s.relics.push(id);newStage(s);return tumble()
    case 'roll':{
      const ids=roll(s)
      if(!ids.length)return
      s.quote=score(s).t>=6?'你确定还需要我发牌？':s.rolled>=9?'如此嫌弃我送你的点数？':s.level===4?'霜会挑中一颗。记得保留你喜欢的。':pick(['你看，命运也会反悔。','再掷一次，还是就此收手？','我可没碰过骰子。'])
      return tumble(ids)
    }
    case 'hold':{
      const held=s.held.includes(id)
      s.held=held?s.held.filter(i=>i!==id):[...s.held,id]
      sound('lock',!held)
      const el=$('[data-a="hold:'+id+'"]')
      el.outerHTML=dieBtn(s.dice[id],id)
      $('[data-a="roll"]').disabled=!s.rolls||s.held.length+(s.ice>=0?1:0)===5
      $('.hint').textContent=tableHint()
      persist();return
    }
    case 'apply':{
      if(!preview)return
      const before=s;s=preview;preview=null
      s.quote=s.souls<before.souls?'谢谢惠顾。灵魂概不退换。':'纸牌改命。你比我还像个骗子。'
      sound('card');draw()
      const changed=Array.from(document.querySelectorAll('.die')).filter((el,i)=>before.dice[i]!==s.dice[i])
      changed.forEach(el=>el.classList.add('changed'))
      setTimeout(()=>changed.forEach(el=>el.classList.remove('changed')),450)
      return
    }
    case 'settle':return count()
    case 'revive':revive(s);s.quote='吸气。现在，别浪费它。';return tumble()
    case 'quit':s.phase='lost';finish();break
    case 'buy':buy(s,id);s.purchase=id;sound('coin');break
    case 'shuffle':if(s.souls>1){s.souls--;shop(s);sound('card')}break
    case 'proceed':if(s.nextBet===null)return advance(false)
      s.phase='bet';break
    case 'accept':case 'decline':return advance(act==='accept')
    default:return
  }
  draw()
}
document.addEventListener('click',event=>{
  const el=event.target.closest('button')
  if(el&&!el.disabled)action(el.dataset.a)
  else if(event.target===modal&&event.clientX>0){
    const r=modal.getBoundingClientRect()
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close()
  }
})
draw()
