import {create,play,forecast,hint,near,x,y,won,completed,londonDay,flavors,GOAL,N,LIMIT,stars,tiers,medal,BELL_GOAL} from './rules.js';
import {icon,logo,scenery,render,bellIcon} from './art.js';

const $ = id => document.getElementById(id);
const board=$('board'), dialog=document.querySelector('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ui={path:[],guide:[],focus:-1,drop:null};
let bellBest,day,seed,s,daily,gesture,frame,timer,tipTimer,record,high;
const memory={};
// Keep comparisons local to this tab and this exact board.
const previous={};
let lastRound, replaceCell=-1;
function boardKey(){return daily?'daily':'practice';}
function stale(){return daily && day!==londonDay();}
function read(key){
  try { return localStorage.getItem('dango1.'+key) ?? memory[key]; }
  catch { return memory[key]; }
}
function write(key,value){
  memory[key]=String(value);
  try {localStorage.setItem('dango1.'+key,String(value));} catch {}
}
let sound=read('sound')!=='off', audio;
$('audio').setAttribute('aria-pressed',sound);
function note(n=0,delay=0) {
  if(!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if(audio.state==='suspended') audio.resume().catch(()=>{});
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime+delay;
  osc.frequency.value=330*Math.pow(2,([0,2,4,7,9][n%5]+12*Math.floor(n/5))/12);
  gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(.065,now+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.22);
  osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+.23);
}
$('audio').onclick=()=>{
  sound=!sound;write('sound',sound?'on':'off');
  $('audio').setAttribute('aria-pressed',sound); note(3);
};
function draw(){render(board,s,ui);}
function bellKey(){return daily?'bells.'+day:'bells.practice';}
function bellText(){return s.bells+' 枚金铃'+(medal(s)?' · 金铃勋章':'');}
function nextGoal(){
  const rating=stars(s);
  if(rating<3)return '订单完成 · 再拿 <b>'+(tiers[rating-1]-s.score)+' 分</b> 升至 '+(rating+1)+' 星';
  if(!medal(s))return '三星达成 · 再收 <b>'+(BELL_GOAL-s.bells)+' 枚金铃</b> 得勋章';
  return '三星和金铃勋章到手！挑战<b>最佳分</b>';
}
function guideTip(){
  const action='从 <i class="origin">起</i> 拖到 <i class="end">终</i>';
  const target=ui.guide.length>=5?'扫掉终点一排':'收下这串团子';
  tip('<span>'+action+'，'+target+'</span><span class="sub">'+
    (s.left===LIMIT?'拖连 3 只同色起步 · '+LIMIT+' 串内交齐订单':'沿高亮拖连，也可逐只点选')+'</span>');
}
function tip(text,hold=0){
  clearTimeout(tipTimer);
  $('tip').innerHTML=text || (s.left===0?'本局结束，<b>点棋盘查看成绩</b>':won(s)?nextGoal(): '拖连 <b>3</b> 只同色 · <b>5</b> 连扫终点行 · <b>7</b> 连扫十字');
  const status=$('tip');
  if(status.firstElementChild?.tagName!=='SPAN'){
    const line=document.createElement('span');
    line.append(...status.childNodes);status.append(line);
  }
  if(hold)tipTimer=setTimeout(()=>tip(),hold);
}
function hud(){
  $('mode').textContent=daily?(stale()?'往日订单':'今日订单'):'练习订单';
  $('bells').textContent=s.bells>=BELL_GOAL?s.bells+' 枚':s.bells+'/'+BELL_GOAL;
  $('mission').classList.toggle('earned',medal(s));
  $('mission').setAttribute('aria-label','金铃挑战，已收集 '+s.bells+' 枚，点击查看规则');
  bellIcon($('bell'),medal(s));
  $('score').textContent=s.score;
  $('best').textContent=high;
  $('left').textContent=s.left;
  $('orders').replaceChildren(...s.orders.map(t=>{
    const el=document.createElement('div'),pic=document.createElement('canvas');
    const done=s.counts[t]>=GOAL;
    el.setAttribute('aria-label',flavors[t]+' '+s.counts[t]+'/'+GOAL);
    el.classList.toggle('done',done);
    icon(pic,t,done);el.append(pic,done?'✓':s.counts[t]+'/'+GOAL);
    return el;
  }));
}
function start(value=seed,isDaily=daily) {
  cancelAnimationFrame(frame);clearTimeout(timer);
  if(dialog.open)dialog.close();
  gesture=null;replaceCell=-1;
  Object.assign(ui,{path:[],guide:[],focus:-1,drop:null});
  daily=isDaily;seed=value;s=create(seed);
  high=Number(read(daily?'daily.'+day:'practice'))||0;
  bellBest=Number(read(bellKey()))||0;
  record=false;
  const recent=previous[boardKey()];
  lastRound=recent?.seed===seed?recent:null;
  $('pop').classList.remove('show');
  const intro=daily && !lastRound && !read('intro');
  if(intro)ui.guide=hint(s,5);
  hud();draw();
  if(intro)guideTip();else tip();
  if(lastRound)tip('上局 <b>'+lastRound.score+' 分 · '+lastRound.bells+' 枚铃</b>，试试换个终点',3000);
}
function dailyGame(){day=londonDay();start(+day,true);}
function practice(){start(Math.floor(Math.random()*4294967296),false);}
function animate(el,cls){
  el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
}
function settle(drops){
  const begin=performance.now();
  function tick(now){
    const u=reduced?1:Math.min(1,(now-begin)/235);
    ui.drop=u===1?null:drops.map(d=>d*(1-u)**3);
    draw();
    if(u<1)frame=requestAnimationFrame(tick);
    else if(!s.left) timer=setTimeout(results,340);
  }
  tick(begin);
}
// A new gesture can finish the visual fall. The rules already committed the refill.
function finishDrop(){
  if(!s.left || !ui.drop)return;
  cancelAnimationFrame(frame);
  ui.drop=null;
  draw();
}
function submit(){
  if(ui.drop)return;
  const length=ui.path.length,hadMedal=medal(s);
  const result=play(s,ui.path);
  if(!result){clearLine();tip('相邻同色至少 <b>3</b> 只，也可以斜着连',2000);return;}
  if(s.left===LIMIT-1 && !read('intro'))write('intro','done');
  ui.path=[]; ui.guide=[];
  const {points,bonus,drops,mixed,collected}=result;
  if(won(s) && s.bells>bellBest){
    bellBest=s.bells;write(bellKey(),bellBest);
  }
  if(s.score>high){
    record=true;high=s.score;write(daily?'daily.'+day:'practice',high);
  }
  hud();
  $('pop').textContent='+'+points;
  animate($('pop'),'show');
  if(bonus || length>=5)animate(document.querySelector('.cat'),'happy');
  note(3);note(5,.06);if(bonus)note(7,.12);
  if(collected){note(8,.16);note(10,.26);}
  if(!s.left){
    previous[boardKey()]={seed,score:s.score,bells:s.bells};
    tip();
  }
  else if(mixed)tip('没有可连的团子，已免费重排',2300);
  else if(medal(s)&&!hadMedal)tip('<b>金铃勋章到手！</b> 余串继续冲分',1800);
  else if(won(s))tip();
  else if(s.left===LIMIT-1)tip((collected?'<b>金铃 +1</b>':'金铃换位了')+' · 每串换位，连到或扫到都算',2300);
  else if(collected)tip('<b>金铃 +1</b> · '+(s.bells>=BELL_GOAL?'交齐订单就能得勋章':'集齐 '+BELL_GOAL+' 枚并交齐订单得勋章'),2200);
  else if(bonus)tip('完成订单 · <b>奖励 '+bonus+' 分</b>',1800);
  else if(length>=5)tip(length+' 连！<b>'+(length>=7?'十字大丰收':'整排打包')+'</b>',1500);
  else tip();
  if(reduced && s.left){
    const status=$('tip');
    const detail=document.createElement('span');
    detail.className='sub';
    detail.append(...status.childNodes);
    const gain=document.createElement('b');
    gain.textContent=length+' 连 · +'+points+' 分';
    status.append(gain,detail);
  }
  settle(drops);
}
function clearLine(){
  ui.path=[];ui.guide=[];gesture=null;replaceCell=-1;tip();draw();
}
function select(i,tap=false,paint=true){
  if(i<0)return false;
  const p=ui.path;
  if(p.length && i===p.at(-1))return false;
  if(p.length>=2 && i===p.at(-2))p.pop();
  else if(!p.length || (near(i,p.at(-1)) && !p.includes(i) && s.board[i]===s.board[p[0]])){
    p.push(i);note(Math.min(10,p.length-1));
  } else if(tap) {
    ui.path=[i];note();
  } else return false;
  if(ui.guide.length){
    if(ui.path[0]===ui.guide.at(-1))ui.guide=ui.guide.slice().reverse();
    if(ui.path.some((cell,index)=>cell!==ui.guide[index]))ui.guide=[];
  }
  replaceCell=-1;
  if(paint)refreshSelection();
  return true;
}
function refreshSelection(){
  if(ui.path.length<3)holdSelection();
  else showPreview();
  draw();
}
function comparison(label,f){
  return '<span data-score="'+f.points+'" data-bell="'+f.collected+'">'+label+' <b>'+f.points+' 分</b> '+(f.collected?'收铃':'无铃')+'</span>';
}
function showPreview(tapped=false){
  const n=ui.path.length,f=forecast(s,ui.path);
  const editing=gesture?.action==='undo';
  const keyboard=!gesture && ui.focus>=0;
  if(n<5){
    const action=editing?'松手保留':keyboard?'回车提交':tapped?'点末尾提交':n===4?'再连 1 只扫排':'松手打包';
    tip('<b>'+n+' 连</b> · '+action+' · +'+f.points+' 分'+(f.collected?' · <b>金铃 +1</b>':''));
    return;
  }
  const reverse=forecast(s,ui.path.slice().reverse());
  const effect=n>=7?'扫终点十字':'扫终点横排';
  const action=tapped?'点起点反向 · 点末尾提交':effect+' · '+(editing?'松手保留':keyboard?'回车提交':'松手提交');
  tip('<span>'+n+' 连 · '+action+'</span><span class="choices">'+comparison('当前',f)+comparison('反向',reverse)+'</span>');
}
function where(e,r){
  return [(e.clientX-r.left)/r.width*N,(e.clientY-r.top)/r.height*N];
}
function cell([a,b],center=false){
  if(a<0||a>=N||b<0||b>=N)return -1;
  // The whole tile accepts a tap. Passing through a corner while dragging
  // should not select the third tile between two diagonal neighbors.
  if(center && Math.hypot(a%1-.5,b%1-.5)>.37)return -1;
  return Math.floor(a)+N*Math.floor(b);
}
function holdSelection(){
  if(ui.path.length>=3)showPreview(true);
  else if(ui.path.length){
    const more=ui.guide.length?'沿虚线到终点':'斜着也可以';
    tip('再连 <b>'+(3-ui.path.length)+'</b> 只同色团子，'+more);
  }
  else if(ui.guide.length)guideTip();
  else tip();
}
function cancelGesture(){
  if(!gesture)return;
  ui.path=gesture.before;
  ui.guide=gesture.guide;
  gesture=null;replaceCell=-1;
  holdSelection();draw();
}
board.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || gesture || dialog.open)return;
  if(!s.left){results();return;}
  e.preventDefault();
  finishDrop();
  $('pop').classList.remove('show');
  const rect=board.getBoundingClientRect();
  const pos=where(e,rect),i=cell(pos);
  if(i<0)return;
  ui.focus=-1;
  board.setPointerCapture(e.pointerId);
  const p=ui.path,same=p.at(-1)===i;
  gesture={id:e.pointerId,pos,rect,same,start:i,before:p.slice(),guide:ui.guide,
    origin:pos,slipped:false,pending:false,outside:false,action:'tap'};
  const replace=replaceCell===i;
  replaceCell=-1;
  if(p.length>=5 && p[0]===i){
    p.reverse();ui.guide=[];note(4);refreshSelection();
  }else if(!same){
    // Keep an established chain until a second tap or valid new drag confirms replacement.
    if(!select(i,p.length<2 || replace))gesture.pending=true;
  }
};
function visitCell(g,i){
  if(i<0)return false;
  if(g.pending){
    if(!near(g.start,i) || s.board[i]!==s.board[g.start])return false;
    ui.path=[g.start];g.pending=false;
  }
  const length=ui.path.length;
  if(!select(i,false,false))return false;
  g.action=ui.path.length<length?'undo':'extend';
  return true;
}
function move(e){
  const g=gesture;
  if(g?.id!==e.pointerId)return;
  const pos=where(e,g.rect),[a,b]=g.pos;
  if(Math.hypot(pos[0]-g.origin[0],pos[1]-g.origin[1])>.30)g.slipped=true;
  if(cell(pos)<0){
    g.slipped=true;
    if(!g.outside)tip('移回棋盘继续，<b>松手撤销本次操作</b>');
    g.outside=true;
    return;
  }
  const dx=pos[0]-a,dy=pos[1]-b;
  // Sample sparse pointer updates in board units and render only once per event.
  const steps=g.outside?1:Math.ceil(Math.hypot(dx,dy)*10);
  let changed=g.outside;
  for(let j=1;j<=steps;j++){
    if(visitCell(g,cell([a+dx*j/steps,b+dy*j/steps],true)))changed=true;
  }
  g.pos=pos;g.outside=false;
  if(changed)refreshSelection();
}
board.onpointermove=move;
board.onpointerup=e=>{
  const g=gesture;
  if(g?.id!==e.pointerId)return;
  move(e);
  if(g.outside){cancelGesture();return;}
  gesture=null;
  if(g.pending){
    if(g.slipped){holdSelection();return;}
    replaceCell=g.start;
    tip('已保留原串，再点同一只可换串');
    return;
  }
  const tail=ui.path.at(-1);
  const distance=Math.hypot(g.pos[0]-x(tail)-.5,g.pos[1]-y(tail)-.5);
  // A retreat edits the selection. Only a forward stroke or explicit tail tap submits.
  const tapTail=g.same && !g.slipped && g.action==='tap' && cell(g.pos)===tail;
  if(ui.path.length>=3 && (tapTail || (g.action==='extend' && distance<=.8)))submit();
  else if(tapTail)clearLine();
  else holdSelection();
};
board.onpointercancel=board.onlostpointercapture=e=>{
  if(gesture?.id===e.pointerId)cancelGesture();
};
window.addEventListener('blur',cancelGesture);
board.onfocus=()=>{ui.focus=0;draw();};
board.onblur=()=>{ui.focus=-1;draw();};
board.onkeydown=e=>{
  if(gesture)return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape','Enter',' '].includes(e.key))finishDrop();
  const i=Math.max(0,ui.focus),a=x(i),b=y(i);
  const keys={ArrowLeft:i-(a>0),ArrowRight:i+(a<N-1),ArrowUp:i-N*(b>0),ArrowDown:i+N*(b<N-1)};
  if(e.key in keys)ui.focus=keys[e.key];
  else if(e.key==='Escape')clearLine();
  else if(e.key==='Enter' || e.key===' '){
    if(!s.left)results();
    else if(e.key==='Enter')submit();
    else select(i,true);
  }else return;
  e.preventDefault();draw();
};
$('hint').onclick=()=>{
  if(gesture)return;
  if(!s.left){results();return;}
  finishDrop();
  replaceCell=-1;ui.path=[];ui.guide=hint(s,5)||hint(s);draw();
  guideTip();
};
function panel(title,html,actions){
  if(dialog.open)dialog.close();
  cancelGesture();replaceCell=-1;
  $('heading').textContent=title;
  $('details').innerHTML=html;
  $('actions').replaceChildren(...actions.map(([name,fn])=>{
    const btn=document.createElement('button');btn.textContent=name;btn.onclick=fn;return btn;
  }));
  dialog.showModal();
}
const close=()=>dialog.close();
const dateText=()=>day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6);
$('mission').onclick=()=>{
  if(!s.left){results();return;}
  panel('金铃挑战',
    '<p class="target">本局 '+s.bells+' 枚 · '+(daily?'今日':'练习')+'通关最佳 '+bellBest+' 枚</p>'+
    '<p>交齐订单并收集 <b>'+BELL_GOAL+' 枚金铃</b>，就能获得金铃勋章。金铃不影响分数和星级。</p>'+
    '<p>每串结束后铃铛会换位置。连到或扫到它就能收集，预览时会变成绿色对勾。</p>'+
    '<p>试试反过来连同一串，让终点对准铃铛所在的那一排。</p>',
    [['继续游戏',close]]);
};
$('help').onclick=()=>{
  if(!s.left){results();return;}
  panel('怎么串团子？',
  '<p><b>'+LIMIT+' 串内</b>各收集 '+GOAL+' 只目标团子。交齐得一星，'+tiers[0]+' 分二星，'+tiers[1]+' 分三星。</p>'+
  '<p>拖连同色 3 只起，可斜连。松手打包，回退后松手保留，拖出棋盘松手撤销。</p>'+
  '<p>逐只点选时，点末只提交，5 连后点首只反向。已有两只时，连点两次异色可换串。</p>'+
  '<p><b>5 连扫终点横排，7 连再扫竖列。</b><br>每只 10 分，长串加分，每项订单奖励 100 分。</p>'+
  '<p>交齐订单并收 '+BELL_GOAL+' 枚铃得勋章。伦敦时间每日换盘，纪录只存本机。</p>',
  [['继续游戏',close],[daily&&!stale()?'换盘练习':'回到今日订单',()=>confirmChange(daily&&!stale()?practice:dailyGame)]]);
};
function confirmChange(fn){
  if(s.left===LIMIT||!s.left){fn();return;}
  panel('放下这盘团子？','<p>本局还剩 '+s.left+' 串。离开后本局进度会清空，最佳分保留。</p>',[['继续游戏',close],['确认换盘',fn]]);
}
$('resetBtn').onclick=()=>{
  if(s.left===LIMIT || !s.left){start();return;}
  panel('重开这盘？','<p>将从相同的棋盘重新开始，最佳分保留。</p>',[['重新开始',()=>start()],['取消',close]]);
};
function difference(value){
  return value>0?'+'+value:String(value);
}
function results(){
  clearTimeout(timer);
  const n=completed(s);
  const rating=stars(s);
  const badge='★'.repeat(rating)+'☆'.repeat(3-rating);
  const label=daily?dateText()+(stale()?' 往日订单':' 今日订单'):'自由练习';
  const comparison=lastRound?'<p class="compare">比上局 '+difference(s.score-lastRound.score)+' 分 · '+difference(s.bells-lastRound.bells)+' 枚铃</p>':'';
  const summary='完成 '+n+'/3 项 · 最长 '+s.longest+' 连';
  const result=s.orders.map(t=>flavors[t]+' '+Math.min(GOAL,s.counts[t])+'/'+GOAL).join('　');
  const trophy=medal(s)?'金铃勋章 · '+s.bells+' 枚':s.bells+' 枚金铃 · '+(won(s)?'再收 '+(BELL_GOAL-s.bells)+' 枚得勋章':'交齐订单才能领奖');
  panel(won(s)?'订单全部完成！':'打烊啦！',
    '<p>'+label+'</p><div class="rating" aria-label="'+rating+' 星">'+badge+'</div><strong style="font-size:32px;color:#d64b32">'+s.score+' 分</strong>'+
    (record?'　新纪录！':'')+'<p>'+summary+'</p>'+comparison+ (rating>0&&rating<3?'<p>再拿 <b>'+(tiers[rating-1]-s.score)+' 分</b> 就能升星</p>':'')+'<p style="font-size:14px">'+result+'</p><p class="target '+(medal(s)?'award':'')+'">'+trophy+'</p>',
    [['再来一局',()=>start()],daily&&!stale()?['换盘练习',practice]:['今日订单',dailyGame],
      ['复制战报',async e=>{
        const btn=e.currentTarget;
        const text=['团子喵铺 · '+label,badge+' '+s.score+' 分 · '+summary,result,bellText(),daily?'同一盘，你能拿几分？':''].join('\n').trim();
        try{await navigator.clipboard.writeText(text);btn.textContent='已复制';}
        catch{
          const area=document.createElement('textarea');area.readOnly=true;area.value=text;
          $('details').replaceChildren(area);area.select();btn.textContent='请手动复制';
        }
      }]]);
}
dailyGame();logo($('logo'));scenery($('bloom'));
window.addEventListener('resize',()=>{
  cancelGesture();
  scenery($('bloom'));
});
for(let i=0;i<18 && !reduced;i++){
  const p=document.createElement('i');
  p.style.left=(i*37%100)+'%';p.style.animationDelay=-(i*7%13)+'s';
  p.style.animationDuration=(9+i%6)+'s';$('petals').append(p);
}
