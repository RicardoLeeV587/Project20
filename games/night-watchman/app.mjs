import {blades} from './build.mjs'
import {asleep,isForm,isWeapon,isTrait,hands,colors,kind,handInfo,isInstant,isArt} from './build.mjs'
import {Run,arts,pairs,secrets,names,lore,titles,description,PERIOD,clamp} from './world.mjs'
import {render,loaded,resize,cx,cy,scale} from './paint.mjs'
import {icon} from './icons.mjs'
import {play,unlock,music} from './sound.mjs'
const $=id=>document.getElementById(id),sheet=$('sheet')
const key='project20.nightwatch.v1'
const save={kills:0,time:0,wins:0,seen:[],arts:[],pairs:[],volume:.6}
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{}
function store(){
 try{localStorage.setItem(key,JSON.stringify(save))}catch{}
}
const touch=()=>matchMedia('(pointer:coarse)').matches
const format=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const period=g=>'一二三四五'[g.stage]+'更'
const controls=()=>touch()?'拖动移动 · 缩地避险 · 鸣锣破围':innerWidth<680?'方向键移动 · Shift 缩地 · 空格鸣锣':'WASD / 方向键 / 按住鼠标移动 · Shift 缩地 · 空格鸣锣'
const button=(id,label,cls='secondary')=>'<button id="'+id+'" class="'+cls+'">'+label+'</button>'
const badge=k=>'<span class="badge">'+icon(k)+'</span>'
const heading=(small,title)=>'<small>'+small+'</small><h2>'+title+'</h2>'
const actions=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>'
let g,state='menu',last=0,elapsed=0,stick,mouse,finishAt=0,keys=new Set(),slow=0,low=false
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(+el.dataset.icon)
for(let i=0;i<31;i++){
 const ember=document.createElement('i')
 ember.style.left=Math.random()*94+'%'
 ember.style.animationDuration=7+Math.random()*11+'s'
 ember.style.animationDelay=-Math.random()*17+'s'
 $('ash').append(ember)
}
function soundUI(){
 $('volume').innerHTML=icon(save.volume?22:23)
 $('mute').innerHTML=save.volume?'静音':'启声'
 document.querySelector('input').value=Math.round(save.volume*100)
}
function setSound(v){save.volume=v;unlock(v);soundUI();store();play('bell')}
soundUI()
$('volume').onclick=()=>{$('mixer').hidden=!$('mixer').hidden}
$('mute').onclick=()=>setSound(save.volume?0:.6)
document.querySelector('input').oninput=e=>setSound(e.target.value/100)
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#mixer,#volume'))$('mixer').hidden=true
 unlock(save.volume)
})
function clear(){keys.clear();stick=mouse=null}
function screen(next,html=''){
 clear();state=next;elapsed=0
 $('menu').hidden=!['menu','book','style'].includes(next)
 $('menu').inert=next!=='menu'
 $('hud').hidden=!['playing','ending','cards'].includes(next)
 $('volume').hidden=!['menu','pause'].includes(next)
 $('mixer').hidden=true
 $('overlay').hidden=!html
 $('overlay').className=next==='result'?'result'+(g.won?' victory':''):''
 sheet.innerHTML=html;sheet.scrollTop=0
 if(html)sheet.animate?.([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:160})
}
function record(){
 save.seen=[...new Set([...save.seen,...g.seen])]
 save.arts=[...new Set([...save.arts,...g.gear])]
 save.pairs=[...new Set([...save.pairs,...g.evo.flatMap((a,i)=>a?[i]:[])])]
 store()
}
function home(){if(g)record();g=null;screen('menu')}
function book(tab=0){
 const page=[]
 if(!tab)[...arts, titles[24]].forEach((a,j)=>{
  const i=j===8?24:j
  page.push([badge(glyph(i)),a,save.arts.includes(i)?description(i,0):'尚未携带 · '+description(i,0)])
 })
 if(tab===1)names.forEach((n,i)=>{
  if(!i)return
  const found=save.seen.includes(i)
  page.push(['<span class="mob '+(found?'':'unknown')+'" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></span>',found?n:'未曾相遇',found?lore[i]:'夜雾深处，尚有异动。'])
 })
 if(tab===3)hands.forEach((n,i)=>{
  page.push([handBadge(i),n,handInfo[i]+'。'+titles.slice(40+i*4,44+i*4).join(' · ')])
 })
 if(tab===2)pairs.forEach((a,i)=>{
  const found=save.pairs.includes(i)
  page.push([badge(i*2),found?a:'未悟 · '+arts[i*2]+' × '+arts[i*2+1],found?secrets[i]:'两件法器合计五级，自动合契。'])
 })
 screen('book',heading('斩妖最高 '+save.kills+' · 最长 '+format(save.time)+' · 破晓 '+save.wins+' 次','夜巡图鉴')+
  '<div class="tabs">'+['法器 '+save.arts.length+'/9','妖录 '+save.seen.length+'/11','合契 '+save.pairs.length+'/4','兵器'].map((x,i)=>button('tab'+i,x,tab===i?'on':'')).join('')+'</div>'+
  '<div id="pages">'+page.map(([img,n,d])=>'<article>'+img+'<div><b>'+n+'</b>'+d+'</div></article>').join('')+'</div>'+actions(button('back','返回主页')))
 for(let i=0;i<4;i++)$('tab'+i).onclick=()=>book(i)
 $('back').onclick=home
}
const glyph=k=>k>=68?(isForm(k)?[14,0,13,1,10][k-76]:kind(k)==='纸兵'?7:kind(k)==='符咒'?26:[14,10,8,0,12,15,2,11][k%8]):k===24?26:k<20?k:k>=40?[0,0,1,3,2,18,10][Math.floor((k-40)/4)]:[17,16,15,2,1,0,14,7,8,2,10,2,4,10,11,13,15,18,8,15][k-20]
const rank=k=>'<sup>'+g.levels[k]+'</sup>'
const handBadge=h=>'<span class="badge" style="color:'+colors[h]+'">'+(h===0?'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2"><path d="M24 3L27 12L24 36L21 12ZM18 29H30M24 36V43M6 10L12 16L17 35L10 22ZM9 30L20 26M17 35L19 41M42 10L36 16L31 35L38 22ZM39 30L28 26M31 35L29 41"/></svg>':icon([0,0,1,3,2,18,10][h]))+'</span>'
function selectStyle(){
 screen('style',heading('今夜 · 选一门起手式','提灯出巡')+
  '<div class="styles">'+[1,0].map(h=>'<button class="choice '+(save.style===h?'rare':'')+'" id="style'+h+'">'+handBadge(h)+'<strong>'+['御剑术','更人剑术'][h]+'</strong><span>'+['飞剑追敌 · 保持距离','桃木三连斩 · 近身强攻'][h]+'</span></button>').join('')+'</div>'+
  '<p>升阶四选一，抽到兵器可换装。每级可换一批。</p>'+actions(button('back','返回主页'),button('flick',save.flick?'甩动闪避 · 开':'甩动闪避 · 关')))
 for(const h of [0,1])$('style'+h).onclick=()=>{save.style=h;store();start()}
 $('flick').onclick=()=>{save.flick=!save.flick;store();selectStyle()}
 $('back').onclick=home
}
function start(){
 unlock(save.volume);g=new Run(Math.random,save.style??1);g.sound=play
 screen('playing');play('gong');updateGear();hud();render(g)
}
$('start').onclick=selectStyle;$('book').onclick=()=>book()
loaded.then(()=>{$('start').disabled=false;$('start').textContent='开始游戏'}).catch(()=>{$('start').textContent='请刷新重试'})
const dormant=k=>asleep(g,k)
const describe=(k,l)=>k===28&&g.form===1&&g.hand?'双扫伤害 +13%':description(k,l)
function updateGear(){
 $('load').innerHTML=(g.hand?handBadge(g.hand):'')+g.gear.map(k=>'<span class="'+(g.evo[k>>1]&&(k>1||g.gear.includes(0))?'evo':'')+'">'+icon(glyph(k))+rank(k)+'</span>').join('')
 $('traits').innerHTML=g.perks.map(k=>'<span class="'+(dormant(k)?'sleep':'')+'">'+titles[k].slice(0,2)+rank(k)+'</span>').join('')
}
function inventory(){
 return '<div class="gear"><span style="color:'+colors[g.hand]+'">'+hands[g.hand]+(g.hand&&g.form?' · '+titles[75+g.form]:'')+'</span>'+g.gear.filter(k=>k!==0||g.hand).map(k=>'<span>'+icon(glyph(k))+titles[k]+' '+g.levels[k]+'</span>').join('')+'</div>'+
  '<div class="evolved">'+pairs.filter((_,i)=>g.evo[i]&&(i||g.gear.includes(0))).join(' · ')+'</div>'
}
function detail(){
 const percent=v=>Math.round(v*100)+'%'
 const metrics=['生命 '+g.hp+'/'+g.max,'护盾 '+Math.ceil(g.shield),'全伤 '+percent(g.damage),'暴击 '+percent(g.crit)+' ×2','基础主攻 '+(1/g.cadence).toFixed(2)+' 次/秒','移速 '+Math.round(g.speed*(g.stacks>=2?1.1:g.stacks?1.05:1)),'拾取 '+((g.lv===1?190:92)+45*g.levels[16])+' 步','缩地 '+(3-.45*g.levels[36]).toFixed(2)+' 秒']
 if(g.hand)metrics.push('斩击 '+Math.round(g.power*g.damage),'半径 '+g.range+' 步',g.form===2?'仅终结技':'横扫 '+Math.min(328,g.sector+15+22*g.levels[68])+'°')
 if(!g.hand)metrics.push('单剑 '+Math.round((14+(g.levels[0]-1)*2.4+(g.has(0)?5:0))*g.damage))
 if(g.levels[24])metrics.push('朱砂符 '+(g.levels[24]+g.levels[101])+' 张')
 if(g.gear.includes(0))metrics.push('飞剑 '+(g.levels[0]+g.levels[13]+Number(!g.hand&&g.has(1)))+' 把')
 const total=Object.values(g.recorded).reduce((s,v)=>s+v,0)
 const damage=Object.entries(g.recorded).sort((a,b)=>b[1]-a[1]).map(([n,v])=>'<div class="source"><span>'+n+'</span><i><u style="width:'+percent(v/total)+'"></u></i>'+Math.round(v)+' · '+percent(v/total)+'</div>').join('')
 const spells=[...g.gear,...g.perks,...g.levels.flatMap((n,k)=>n&&(isTrait(k)||isForm(k))?[k]:[])]
 return '<div class="details"><div class="metrics">'+metrics.map(s=>'<span>'+s+'</span>').join('')+'</div>'+
 spells.map(k=>{
  const asleep=dormant(k)
  return '<div class="trait '+(asleep?'sleep':'')+'"><b>'+titles[k]+' '+g.levels[k]+'</b><span>'+(asleep?'休眠 · ':'')+kind(k)+' · '+describe(k,g.levels[k]-1)+'</span></div>'
 }).join('')+'<h3>实际伤害占比</h3>'+damage+'</div>'
}
$('pause').onclick=pause
function pause(){
 if(state!=='playing')return
 screen('pause',heading(period(g)+' · '+format(g.t)+' · 斩妖 '+g.kills,'暂歇片刻')+
  inventory()+'<p>'+controls()+'</p>'+detail()+
  actions(button('resume','继续夜巡','primary'),button('quit','结束本局')))
 $('resume').onclick=()=>{screen('playing');unlock(save.volume)}
 $('quit').onclick=()=>{$('quit').textContent='确认回主页';$('quit').onclick=home}
 record()
}
function armory(index=-1){
 const reclaim=index!==-1
 screen('rack',heading(reclaim?'本次升阶 · 选择一件旧兵':'本局所得 · 专属强化随兵器保留',reclaim?'故兵重拾':'兵器录')+
 '<div class="arsenal">'+g.rack.map(h=>{
  const specs=g.levels.flatMap((n,k)=>isTrait(k)&&Math.floor((k-40)/4)===h&&n?[titles[k]]:[])
  return '<button id="equip'+h+'" '+(!reclaim||h===g.hand?'disabled':'')+' class="'+(h===g.hand?'held':'')+'">'+handBadge(h)+'<span><strong>'+hands[h]+(h===g.hand?' · 手持':reclaim?' · 取回':' · 收藏')+'</strong><br>'+handInfo[h]+(specs.length?'<br>'+specs.join(' · '):'')+'</span></button>'
 }).join('')+'</div><p>抽到兵器可换装，抽到「故兵重拾」可取回旧兵。</p>'+actions(button('back','返回升阶')))
 if(reclaim)for(const h of g.rack)if(h!==g.hand)$('equip'+h).onclick=()=>preview(index,h)
 $('back').onclick=options
}
function preview(i,h){
 const k=g.cards[i].k,form=isForm(k)?k-75:g.form,hand=h??g.hand
 const sleeping=[],waking=[]
 for(let j=0;j<g.levels.length;j++)if(g.levels[j]&&!isArt(j)&&!isForm(j)){
  const off=asleep(g,j,form,hand)
  if(off!==dormant(j))(off?sleeping:waking).push(titles[j])
 }
 if(isWeapon(k)&&hand===0&&g.form)sleeping.push(titles[75+g.form])
 if(isWeapon(k)&&!g.hand&&g.form)waking.push(titles[75+g.form])
 const prev=isForm(k)?g.form?titles[75+g.form]:'基础三连':hands[g.hand]
 const next=isForm(k)?titles[k]:hands[hand]
 const stats=h=>h?('基础斩击 '+Math.round(blades[h][0]*(1+.043*(g.lv-1))*(h===1&&g.levels[44]?1.25:1)*g.damage)+' · 距离 '+(blades[h][2]+16*g.levels[26]+(h===6&&g.levels[65]?32:0))):'单剑 '+Math.round((14+(g.flightRank-1)*2.4+(g.levels[40]?5:0))*g.damage)+' · 索敌 233'
 const after=!hand?'御剑追敌':form?titles[75+form]:'双斩 · 终结技'
 const change=isForm(k)?description(k):handInfo[hand]
 const bonus=isWeapon(k)&&k!==100&&g.lv>=13?'另获专属 · '+titles[40+4*hand]:''
 const support=hand&&!g.hand?g.escort&&g.gear.length<=3?'飞剑保留，转为辅助法器':'飞剑收起，等级保留':''
 screen('review',heading('消耗本次升阶 · '+(isForm(k)?'替换招式':'更换兵器'),prev+' → '+next)+
 '<p>'+change+'</p>'+(isWeapon(k)?'<p>'+stats(g.hand)+' → '+stats(hand)+'</p>':'')+'<p>'+after+(bonus?'<br>'+bonus:'')+(support?'<br>'+support:'')+'</p>'+
 (sleeping.length?'<p>暂时休眠 · '+sleeping.join('、')+'</p>':'')+
 (waking.length?'<p>重新生效 · '+waking.join('、')+'</p>':'')+
 actions(button('back','返回升阶'),button('confirm','习得并装备','primary')))
 $('back').onclick=options
 $('confirm').onclick=()=>choose(i,h)
}
function select(i){
 const k=g.cards[i].k
 if(k===100)armory(i)
 else if(isWeapon(k))preview(i,k-93)
 else if(isForm(k))preview(i)
 else choose(i)
}
function options(){
 const html=g.cards.map(({k,l},i)=>{
  const match=k<8&&g.gear.includes(k^1),done=k<8&&g.evo[k>>1]&&(k>1||g.gear.includes(0))
  const level=k===0&&!l?g.flightRank:l+1
  const evolve=match&&!done&&g.levels[k^1]+level>=5
  const rare=evolve||isWeapon(k)||isForm(k)||isTrait(k)||[19,13,29,37].includes(k)?2:match||[11,18,5,6,24,30].includes(k)?1:0
  const tag=isWeapon(k)?'奇遇':isForm(k)?'秘传':evolve?'合契':rare===2?'珍品':rare?'稀有':'凡品'
  let note=kind(k)+(isArt(k)||isInstant(k)||isTrait(k)?'':'被动')
  if(isWeapon(k))note=k===100?'选择曾持有的兵器':'预览换装 ›'
  else if(isForm(k))note='替换现有招式 ›'
  else if(done)note='已悟 · '+pairs[k>>1]
  else if(evolve)note='即刻进化 · '+pairs[k>>1]
  else if(k<8&&(match||g.aux<3))note='与'+arts[k^1]+'合计五级可合契'
  const rank=isWeapon(k)||isForm(k)?kind(k):isInstant(k)?'即时':isTrait(k)?'专属':!l?'新得 · '+level+' 级':l+' 级 → '+(l+1)+' 级'
  const art=isWeapon(k)&&k!==100?handBadge(k-93):badge(glyph(k))
  return '<button id="pick'+i+'" class="choice '+['','rare','myth'][rare]+'"><span class="num">'+(i+1)+'</span>'+art+'<em>'+tag+'　'+rank+'</em><strong>'+titles[k]+'</strong><span class="desc">'+describe(k,level-1)+'</span><span class="note">'+note+'</span></button>'
 }).join('')
 screen('cards',heading('第 '+g.lv+' 级　·　法器 '+g.aux+'/3　被动 '+g.perks.length+'/5','灵火升阶')+
  '<button id="rack">'+hands[g.hand]+(g.form&&g.hand?' · '+titles[75+g.form]:'')+'　兵器录 ›</button>'+
  '<div id="choices">'+html+'</div>'+actions(button('reroll',(touch()?'':'R · ')+'换一批　'+g.rolls+' / 1'),button('review','查看构筑')))
 $('review').onclick=()=>{
  screen('review',heading('第 '+g.lv+' 级 · '+period(g),'本局构筑')+inventory()+detail()+actions(button('back','返回升阶','primary')))
  $('back').onclick=options
 }
 $('rack').onclick=()=>armory()
 for(let i=0;i<4;i++)$('pick'+i).onclick=()=>select(i)
 $('reroll').disabled=!g.rolls;$('reroll').onclick=()=>{g.reroll();options()}
 record()
}
function choose(i,h){
 if(!g.cards)return
 g.choose(i,h);updateGear();screen('playing');play('bell');record()
}
function end(){
 screen('ending');finishAt=performance.now()
 save.kills=Math.max(g.kills,save.kills);save.time=Math.max(save.time,Math.floor(g.t));if(g.won)save.wins++
 record();play(g.won?'won':'dead')
}
function result(){
 screen('result',heading('百鬼夜行　·　最后的打更人',g.won?'天光破晓':'长夜未尽')+
  '<p>'+(g.won?'第一扇门开了。有人喊你去喝碗热粥。<br>你收起铜锣，终于敢回头了。':'你守到'+period(g)+'天，斩妖 '+g.kills+' 只。<br>巷口那盏灯，还在等你。')+'</p>'+
  '<div class="stats">'+['更次','生存','斩妖','等级'].map((x,i)=>'<div>'+x+'<strong>'+[period(g),format(g.t),g.kills,g.lv][i]+'</strong></div>').join('')+'</div>'+
  inventory()+'<p class="records"><span>点灯 '+g.lit+'/4</span><span>最高 '+save.kills+' 斩</span><span>最长 '+format(save.time)+'</span><span>破晓 '+save.wins+' 次</span></p>'+
  actions(button('again','再来一局','primary'),button('back','返回主页')))
 $('again').onclick=start;$('back').onclick=home
}
function put(id,txt){if($(id).textContent!==txt)$(id).textContent=txt}
function hud(){
 $('hp').style.width=g.hp/g.max*100+'%';$('exp').style.width=Math.min(100,g.xp/g.need*100)+'%'
 $('hud').classList.toggle('low',g.hp<g.max*.28)
 put('life',g.hp+' / '+g.max+(g.shield>.2?' +'+Math.ceil(g.shield):''));put('lvl','Lv. '+g.lv+'  '+hands[g.hand])
 put('buffs',[g.form&&g.hand?titles[75+g.form]:'',g.stacks?'游身×'+g.stacks:'',g.lucky?'必暴':'',g.fervor>g.t?'乘胜':'',g.shield>.2?'罡气':''].filter(Boolean).join(' · '))
 put('dashtime',g.dashCD>0?g.dashCD.toFixed(1):'')
 $('dash').classList.toggle('cool',g.dashCD>0);put('period',period(g))
 put('clock',g.stage===4?'决战':format(Math.ceil(PERIOD-g.t%PERIOD)))
 if($('score').dataset.n!==String(g.kills)){$('score').dataset.n=g.kills;$('score').innerHTML=icon(0)+g.kills}
 put('gongtime',g.gong>0?String(Math.ceil(g.gong)):'');$('ring').classList.toggle('cool',g.gong>0)
 const boss=g.boss
 $('boss').hidden=!boss
 if(boss){
  $('boss').firstElementChild.textContent=names[boss.k]
  $('boss').lastElementChild.firstElementChild.style.width=boss.hp/boss.max*100+'%'
 }
 put('tell',g.t-g.perfectAt<.68?'完美闪避':g.t<3?'一更天 · 小心火烛':g.t<6?'今夜，怎么没有一个活人？':g.t<g.until?g.notice:'')
 put('help',g.t<9?controls():g.t<14?'自动攻击 · 靠近青色灵火升级':g.lamp?'引魂灯　'+Math.ceil(g.lamp.until-g.t)+' 秒':'')
 $('help').hidden=g.t>=14&&!g.lamp
}
const field=$('scene')
field.onpointerdown=e=>{
 if(state!=='playing'||stick||mouse)return
 field.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse')mouse={id:e.pointerId,x:e.clientX,y:e.clientY}
 else stick={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0,since:performance.now()}
}
field.onpointermove=e=>{
 if(mouse?.id===e.pointerId){mouse.x=e.clientX;mouse.y=e.clientY}
 if(stick?.id===e.pointerId){
  const x=e.clientX-stick.x,y=e.clientY-stick.y,d=Math.max(37,Math.hypot(x,y))
  stick.u=x/d;stick.v=y/d
 }
}
field.onlostpointercapture=field.onpointercancel=field.onpointerup=e=>{
 if(stick?.id===e.pointerId){
  const x=e.clientX-stick.x,y=e.clientY-stick.y
  if(save.flick&&e.type==='pointerup'&&performance.now()-stick.since<165&&Math.hypot(x,y)>82)g.dash(x,y)
  stick=null
 }
 if(mouse?.id===e.pointerId)mouse=null
}
$('dash').onpointerdown=e=>{if(state==='playing'){g.dash(...movement())}}
$('dash').onclick=e=>{if(!e.detail&&state==='playing')g.dash(...movement())}
$('ring').onpointerdown=e=>{if(state==='playing'){g.ring()}}
$('ring').onclick=e=>{if(!e.detail&&state==='playing')g.ring()}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(k==='escape'&&!e.repeat){
  if(state==='playing')pause()
  else if(state==='pause')$('resume').click()
  else if(state==='rack'||state==='review')options()
  else if(state==='book'||state==='style')home()
  return
 }
 if(e.repeat||e.metaKey||e.altKey||e.ctrlKey)return
 if(state==='cards'&&k==='r'){$('reroll').click();return}
 if(state==='cards'&&/^[1-4]$/.test(k)){select(Number(k)-1);return}
 if(state!=='playing')return
 if(k==='shift')g.dash(...movement())
 if(k===' '){e.preventDefault();g.ring()}
 keys.add(k)
})
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('contextmenu',e=>e.preventDefault())
function movement(){
 let x=+!!(keys.has('d')||keys.has('arrowright'))-!!(keys.has('a')||keys.has('arrowleft'))
 let y=+!!(keys.has('s')||keys.has('arrowdown'))-!!(keys.has('w')||keys.has('arrowup'))
 if(stick){x=stick.u;y=stick.v}
 if(mouse){x=(mouse.x-cx-g.x*scale)/16;y=(mouse.y-cy-g.y*scale)/16}
 return [x,y]
}
function frame(now){
 const dt=Math.min((now-last)/1000,.12);last=now
 if(state==='playing'){
  if(!low){
   slow=Math.max(0,slow+(dt>.029?1:-.22))
   if(slow>60){low=true;resize(true)}
  }
  elapsed+=dt*(g.t-g.perfectAt<.11?.52:1)
  while(elapsed>=1/60){g.tick(1/60,...movement());elapsed-=1/60}
  render(g,stick);hud()
  if(g.dead||g.won)end()
  else if(g.cards)options()
  else music(g.stage,!!g.boss)
 }else if(state==='ending'){
  const p=clamp((now-finishAt)/900,0,1)
  if(g.dead)render(g,null,p)
  else field.style.filter='brightness('+(1+p*2)+') sepia('+p+')'
  if(p>=1){field.style.filter='';result()}
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
