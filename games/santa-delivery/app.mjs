import {create,press,release,advance,target,cancel,ready,skies,areas,N,parcels,types,services,day,dailySeed} from './route.mjs'
import {load,paint,resize,badge} from './scene.mjs'
import {audio,tick,cue} from './music.mjs'
const $=id=>document.getElementById(id)
const key='project20.delivery.v3.6'
let muted=false,mode='menu',s,last,control,impact,record={},area=0,daily=false,date=''
try{
 const data=JSON.parse(localStorage.getItem(key))
 muted=!!(data??JSON.parse(localStorage.getItem('project20.delivery.v3.5'))??JSON.parse(localStorage.getItem('project20.delivery.v3.1'))??JSON.parse(localStorage.getItem('project20.delivery.v3'))??JSON.parse(localStorage.getItem('project20.delivery.v2'))??JSON.parse(localStorage.getItem('project20.delivery.v1')))?.muted
 if(data?.record)record=data.record
}catch{}
function store(){try{localStorage.setItem(key,JSON.stringify({record,muted}))}catch{}}
function settings(){
 $('sound').setAttribute('aria-label',muted?'开启声音':'静音')
 $('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
}
function show(name){
 mode=document.body.dataset.mode=name;control=null
 if(s)cancel(s)
 if(name!=='end')audio(!muted&&name==='play')
 document.activeElement.blur()
 last=performance.now()
}
function stats(i,d){
 const r=record[i]||{}
 return d?(r.daily?.date===d?r.daily:{}):r
}
function map(){
 show('map')
 const today=daily?day():''
 $('normal').setAttribute('aria-pressed',String(!daily))
 $('daily').setAttribute('aria-pressed',String(daily))
 $('date').textContent=daily?today+'　北京时间 · 同一天，同一路线':'选择天气出发　·　每趟 12 单'
 $('routes').textContent=''
 areas.forEach((name,i)=>{
  const el=document.createElement('article')
  el.className='ticket';el.style.setProperty('--a',[-1.5,1.5,1,-1.5][i]+'deg')
  const src=['sky','city','alps','port'][i]
  el.innerHTML='<span class="photo"><b>'+name+'</b><i>0'+(i+1)+'</i></span><span class="info"><canvas></canvas>'+parcels[types[i]].name+'</span>'
  const photo=el.querySelector('.photo')
  photo.style.backgroundImage=(i===0?'url(./town.webp),':'')+'url(./'+src+'.webp)'
  if(!i){photo.style.backgroundSize='auto 72%,cover';photo.style.backgroundPosition='30% bottom,68% center';photo.style.backgroundRepeat='no-repeat'}
  badge(el.querySelector('canvas'),types[i])
  for(const level of [2*i,2*i+1]){
   const r=stats(level,today),btn=document.createElement('button')
   btn.className='weather';btn.dataset.area=level
   btn.innerHTML='<span>'+skies[level]+'</span><strong>'+(Number.isFinite(r.best)?r.best:'出发')+' ›</strong>'
   btn.onclick=()=>start(level)
   el.append(btn)
  }
  $('routes').append(el)
 })
}
function start(i=area){
 area=i;date=daily?day():''
 s=create(daily?dailySeed(date,area):Math.random()*4294967296>>>0,area)
 impact=null;show('play');update()
}
function pause(){if(mode==='play')show('pause')}
function resume(){if(mode==='pause')show('play')}
function finish(){
 const r={...stats(area,date)},best=Math.max(r.best||0,s.score),rate=Math.round(100*s.hits/N)
 const save={best,rate:Math.max(rate,r.rate||0),perfect:Math.max(s.perfect,r.perfect||0),max:Math.max(r.max||0,s.max)}
 const all=record[area]||(record[area]={})
 if(date)all.daily={date,...save}
 else Object.assign(all,save)
 store();cue({type:'end'})
 $('rank').textContent=s.tipCount===3?'小费大亨':s.rings===2?'穿环魔术师':s.perfect>=10?'北极神射手':s.hits===12?'零差评骑手':s.hits>=10?'北极金牌骑手':s.hits>=7?'驯鹿合伙人':s.hits>=4?'屋顶试飞员':'屋顶拆迁队'
 $('total').textContent=s.score
 $('peak').textContent=s.score>(r.best||0)?'新纪录！':'最高 '+best
 $('trip').textContent=areas[s.area]+' · '+skies[area]+(date?'　'+date:'')
 $('review').textContent=s.rings===2?'“你是来送货，还是来参加冬奥会的？”':s.hits===12?'“孩子还没许完愿，礼物就到了。”':s.hits>=9?'“总部奖励你明年优先排班。”':s.area===3?'“请通知鳕鱼，签收后记得给好评。”':s.hits>=6?'“礼物收到了。请问瓦片怎么报销？”':'“驯鹿已申请与你解除劳动关系。”'
 $('report').querySelector('.grid').innerHTML=[['送达',s.hits+'/12'],['客户小费','+'+s.tips],['完美',s.perfect],['最大连击',s.max],['穿环签收',s.rings+'/2'],['准确率',rate+'%']].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
 show('end')
}
function text(id,v){if($(id).textContent!==String(v))$(id).textContent=v}
function update(){
 for(const e of s.events){
  cue(e)
  if(e.type==='bump')impact={x:e.x,y:e.y}
  if(e.h){
   const {h,...effect}=e
   h.effect={...effect,impact};impact=null
  }
 }
 s.events.length=0
 if(control!=null&&!s.held&&ready(s)){press(s);buffer=false}
 if(control!=null&&!s.held&&s.coast&&!buffer)control=null
 const h=target(s),w=h?.wind
 text('score',s.score);text('count',h?(s.i+1)+' / 12 单':'已收工')
 text('place',areas[s.area]);text('wind',w?(w>0?'顺风 → ':'逆风 ← ')+Math.abs(w)+' 级':'无风')
 text('fever',!h?'':s.fever?'奇迹 × '+s.fever:s.streak?'完美 '+s.streak+' / 3':s.combo>1?s.combo+' 连击':'')
 $('fever').classList.toggle('hot',!!s.fever)
 let hint=''
 if(ready(s)){
  if(h.service){
   const task=h.sky?'蓄力高抛':'蓄力追投'
   hint=services[h.service]+'  ·  '+(h.whistle?'正在离开，抓紧追投':task+(h.goals.length>1?'  ·  金篮 ×2':''))
   $('hint').style.setProperty('--left',Math.max(0,100*(h.end-s.x)/(h.end-h.entry))+'%')
  }
  else if(h.ring)hint='高抛穿环  ·  签收再赚 180'
  else if(!s.i)hint=s.held?'松手投掷　·　下滑取消':'按住蓄力　·　松手投掷'
  else if(s.i===1)hint=['近处轻投  ·  远处多蓄力','瞄准伸出的阳台和篮子','重箱抛得低  ·  多留一点力','气球飘得远  ·  留意海风'][s.area]
  if(h.cloud&&s.i===1)hint="云会遮住轨迹  ·  等云散或换个力度"
  if(s.t-s.withdrawn<.68&&!s.held)hint='已收回礼物，按住重新蓄力'
  if(gesture?.edge&&s.held&&!s.i)hint='松手投掷　·　左右滑动取消'
 }else if(s.coast&&s.t-s.coast.start>.65)hint='下一单装车中…'
 $('hint').classList.toggle('express',!!h?.service&&ready(s))
 text('hint',hint)
 paint(s)
 if(s.done)finish()
}
function sync(now){
 if(now>last){advance(s,Math.min((now-last)/1000,.2));last=now}
}
function frame(now){
 if(mode==='play'){
  sync(now)
  tick(s);update()
 }
 if(mode!=='play')last=now;requestAnimationFrame(frame)
}
function down(id){
 if(mode!=='play'||control!=null||!target(s))return
 sync(performance.now())
 buffer=!!s.coast&&s.t-s.coast.start>s.coast.duration-.32
 if(!ready(s)&&!buffer)return
 control=id;press(s)
}
function up(id){
 if(mode!=='play'||id!==control)return
 sync(performance.now());control=null;release(s)
}
const stage=$('stage')
let gesture,buffer=false,wide=false,turned=false
function abort(feedback=true){
 const active=control!=null&&s?.held
 control=null;gesture=null
 if(!active)return
 sync(performance.now())
 s.pullback=s.q;cancel(s)
 if(feedback){s.withdrawn=s.t;cue({type:'cancel'})}
}
function point(e){
 return turned?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}
}
function layout(){
 turned=wide&&innerHeight>innerWidth
 // Embedded browser bars can make 100vh taller than the usable viewport.
 if(turned){
  document.body.style.setProperty('--wide-width',innerHeight+'px')
  document.body.style.setProperty('--wide-height',innerWidth+'px')
 }
 document.body.classList.toggle('turned',turned)
 const btn=$('expand')
 btn.setAttribute('aria-pressed',String(wide))
 btn.title=wide?'退出全屏':innerHeight>innerWidth?'横屏全屏':'全屏'
 btn.setAttribute('aria-label',btn.title)
 btn.querySelector('span').textContent=wide?'退出':'横屏'
 $('corners').setAttribute('d',wide?'M9 3V9H3M15 3V9H21M21 15H15V21M3 15H9V21':'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
 if(stage.width){resize();if(s)paint(s)}
}
const fullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement
function restored(){
 if(!fullscreen()){
  wide=false
  try{screen.orientation?.unlock?.()}catch{}
 }
 layout()
}
document.addEventListener('fullscreenchange',restored)
document.addEventListener('webkitfullscreenchange',restored)
$('expand').onclick=async()=>{
 abort(false)
 wide=!wide
 layout()
 try{
  if(wide){
   const page=document.documentElement
   await (page.requestFullscreen?.()??page.webkitRequestFullscreen?.())
   if(wide&&fullscreen())await screen.orientation?.lock?.('landscape')
  }else if(fullscreen()){
   if(document.exitFullscreen)await document.exitFullscreen()
   else document.webkitExitFullscreen?.()
  }
 }catch{/* The rotated layout also works without native fullscreen. */}
 layout()
}
stage.onpointerdown=e=>{
 if(e.button===2){abort();return}
 if(!e.isPrimary||e.button!==0||control!=null)return
 e.preventDefault()
 try{stage.setPointerCapture?.(e.pointerId)}catch{}
 down(e.pointerId)
 if(control==null)return
 const pt=point(e),height=stage.clientHeight,threshold=Math.min(64,Math.max(44,height*.1))
 gesture={...pt,threshold,edge:height-pt.y<threshold+24}
}
stage.onpointermove=e=>{
 if(e.pointerType==='mouse'&&(e.buttons&2)){abort();return}
 if(control!==e.pointerId||!gesture)return
 const pt=point(e),{x,y,threshold,edge}=gesture
 if(pt.y-y>=threshold||edge&&Math.abs(pt.x-x)>=threshold)abort()
}
stage.onpointerup=e=>{
 if(control!==e.pointerId)return
 stage.onpointermove(e);gesture=null;up(e.pointerId)
}
stage.onpointercancel=stage.onlostpointercapture=e=>{if(control===e.pointerId)abort(false)}
// Keep releases outside the canvas working when pointer capture is unavailable.
addEventListener('pointerup',e=>{if(e.target!==stage)stage.onpointerup(e)})
addEventListener('pointercancel',stage.onpointercancel)
stage.oncontextmenu=e=>{e.preventDefault();if(e.pointerType==='mouse'||e.button===2&&e.pointerType!=='touch')abort()}
addEventListener('keydown',e=>{
 if(e.code==='Space'&&mode==='play'){
  e.preventDefault();if(!e.repeat)down('space')
 }else if(!e.repeat){
  if(e.code==='KeyC'&&mode==='play')abort()
  if(e.key==='Escape'||e.code==='KeyP')mode==='pause'?resume():pause()
  if(e.code==='KeyR'&&(mode==='play'||mode==='pause'||mode==='end'))start()
  if(e.key==='Enter'&&mode==='menu'&&!$('start').disabled&&e.target===document.body)map()
 }
})
addEventListener('keyup',e=>{if(e.code==='Space')up('space')})
addEventListener('blur',pause)
addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
$('sound').onclick=()=>{
 muted=!muted;store();settings();audio(!muted&&mode==='play')
 $('sound').blur()
}
$('start').onclick=map
$('direct').onclick=()=>{daily=false;start(0)}
$('back').onclick=()=>show('menu')
$('normal').onclick=()=>{daily=false;map()}
$('daily').onclick=()=>{daily=true;map()}
$('next').onclick=()=>start((area+1)%8)
$('retry').onclick=$('reset').onclick=()=>start()
$('resume').onclick=resume;$('pause').onclick=pause
document.querySelectorAll('.home').forEach(btn=>btn.onclick=map)
settings()
load(stage,(done,total)=>{
 if($('start').disabled)$('start').textContent='装车 '+Math.floor(100*done/total)+'%'
}).then(()=>{
 $('direct').disabled=$('start').disabled=false;$('start').textContent='选择路线'
 layout()
 addEventListener('resize',()=>{if(control!=null)abort(false);layout()})
 requestAnimationFrame(frame)
}).catch(()=>{$('start').textContent='重新装车';$('start').disabled=false;$('start').onclick=()=>location.reload()})
