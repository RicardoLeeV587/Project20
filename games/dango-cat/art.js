import {N, x, y, preview, bellCell} from './rules.js';

const ink = '#61342d';
const palettes = [
  ['#ffbdc7','#ff8d9f','#e65570','#923e48'],
  ['#d2f18b','#9dd865','#6ab458','#436332'],
  ['#ffe88d','#ffc74a','#ef8c31','#934a20'],
  ['#e5c3ff','#c999f6','#a573db','#67408a'],
  ['#fffef4','#fff5d9','#ebc595','#865139']
];
function path(c, d, color, outline, width=3) {
  const shape = new Path2D(d);
  if(color) { c.fillStyle=color; c.fill(shape); }
  if(outline){ c.lineWidth=width; c.strokeStyle=outline; c.stroke(shape); }
}
function oval(c,a,b,w,h,color) {
  c.beginPath();c.ellipse(a,b,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function flower(c, a,b,r, color, stroke) {
  c.save(); c.translate(a,b); c.scale(r/20,r/20);
  for(let i=0;i<5;i++){
    c.rotate(Math.PI*.4);
    path(c,'M0 1 Q-14-10-6-19 Q-3-21 0-16 Q5-23 8-16 Q12-8 0 1',color,stroke,2);
  }
  oval(c,0,0,5,5,'#ffbd39'); c.restore();
}

// Design space: each mochi has a 100 × 100 cell. Cache its normal and happy poses.
function paint(c,t,happy) {
  c.lineJoin=c.lineCap='round';
  const [hi,base,shade,edge]=palettes[t];
  const g=c.createLinearGradient(0,18,0,87);
  g.addColorStop(0,hi);g.addColorStop(.75,base);g.addColorStop(1,shade);
  const body='M8 62 Q8 49 15 39 Q14 9 23 12 Q29 12 40 22 Q50 19 60 22 Q73 9 78 12 Q86 13 85 39 Q93 50 92 64 Q91 90 50 90 Q8 90 8 62Z';
  oval(c,50,83,39,10,'#a05b393a');
  path(c,body,g);
  c.save();c.clip(new Path2D(body));
  path(c,'M5 57Q13 80 51 80 Q88 80 96 54L92 91H7Z',shade);
  path(c,'M11 46 Q13 32 16 12 Q20 2 41 23 Q51 21 60 21 Q82 5 84 18 L85 42 Q80 16 77 17 L60 29 Q48 26 37 30 L23 18 Q19 17 11 46','#ffffff6b');
  if(t===2) path(c,'M32 19L40 35Q46 37 42 20M49 18Q51 49 56 18M63 18Q54 49 72 21M6 48L22 54L6 56M94 46L78 53L94 55','#e68128');
  if(t===4){
    path(c,'M7 10H47Q41 41 10 48Z','#f6a252');
    path(c,'M56 14Q59 42 90 44V7Z','#77615b');
  }
  c.restore();
  path(c,body,null,edge,3.8);
  path(c,'M21 34 Q20 13 32 27L23 35M68 27Q80 13 79 34L76 35','#ef8a87');
  oval(c,24,63,8,5,'#f77978ac');oval(c,76,63,8,5,'#f77978ac');
  if(happy) {
    path(c,'M23 55q6-12 13 0M64 55q6-12 13 0',null,ink,4.6);
    path(c,'M42 60Q50 63 58 60Q51 83 42 60','#fc7b72',ink);
  } else {
    for(const a of [31,69]){
      if(t===3)path(c,'M'+(a-6)+' 51q5 8 12 0',null,ink,4.4);
      else if(t===2) path(c,'M'+(a-6)+' 54q6-10 12 0',null,ink,4.7);
      else {oval(c,a,53,4.1,5.7,ink);oval(c,a-1,51,1.35,1.6,'white');}
    }
    if(t===1) oval(c,50,61,3.6,4.6,ink);
    else if(t===2)path(c,'M43 58H57Q50 76 43 58','#fc8170',ink,3.2);
    else path(c,'M41 59Q45 66 50 59Q55 66 59 59',null,ink,3.6);
  }
  path(c,'M18 47L21 42M27 39L28 38',null,'#fffef39e',4);
  if(t===0)flower(c,72,28,14,'#fff3dd','#c74a5a');
  if(t===1){
    path(c,'M49 25Q30 28 29 10Q48 6 49 25M49 25Q47 5 68 6 Q66 27 49 25','#68bd57','#3e6a32',3.3);
    path(c,'M50 25L57 16',null,'#437635',2.6);
  }
  if(t===3){
    path(c,'M33 21Q30 13 41 13Q41 4 50 10Q65 6 62 21','#abd26a','#704480',3);
    oval(c,50,23,13,9,'#704480');oval(c,50,21,10,7,'#9162c8');oval(c,46,19,3,2,'#ffd0f3');
  }
}
const sprites = Array.from({length:10},(_,i) => {
  const el=document.createElement('canvas');el.width=el.height=300;
  const c=el.getContext('2d');c.scale(3,3);paint(c,i%5,i>=5);return el;
});
export function icon(el,t,happy=false){
  el.width=el.height=144;
  el.getContext('2d').drawImage(sprites[t+(happy?5:0)],0,0,144,144);
}
export function logo(el) {
  const c=el.getContext('2d');c.lineCap='round';c.translate(100,84);c.rotate(.7);
  path(c,'M0 -72V99',null,'#fff7db',28);
  path(c,'M0 -72V99',null,ink,17);
  path(c,'M0 -72V99',null,'#ebb052',8);
  for(const [i,t] of [1,4,0].entries()){
    c.save();c.translate(0,41-i*48);c.rotate(-.4);
    oval(c,0,0,39,37,'#fff7db');c.drawImage(sprites[t],-40,-40,80,80);c.restore();
  }
}
export function scenery(el) {
  const w=innerWidth,h=innerHeight, d=Math.min(2,devicePixelRatio);
  el.width=w*d;el.height=h*d;
  const c=el.getContext('2d');c.scale(d,d);
  let seed=123;
  const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  for(let side=0;side<2;side++){
    c.save();
    if(side){c.translate(w,0);c.scale(-1,1);}
    const scale=Math.min(w/1260,h/780);
    c.scale(scale,scale);
    c.lineCap='round';
    path(c,'M-30 360Q27 241 164 203L326 128M65 245L221 253L275 224M150 202L173 131',null,'#8a5343',18);
    path(c,'M-30 350Q27 231 164 196L326 123M65 238L221 248L275 218',null,'#bc725a',8);
    for(const [a,b,r] of [[5,210,111],[70,150,98],[128,132,86],[199,172,62],[261,120,84],[349,99,57],[108,276,46],[7,303,68],[231,254,39]]){
      for(let j=0;j<42;j++){
        const px=a+(rand()-.5)*1.8*r,py=b+(rand()-.5)*r,sz=r*(.13+.21*rand());
        oval(c,px,py,sz*1.15,sz,['#f18691','#ffacaf','#ffc1c2','#ffd6cd'][Math.floor(j/11)]);
      }
      for(let j=0;j<12;j++)flower(c,a+(rand()-.5)*r*2,b+(rand()-.5)*r*1.42,6+rand()*13,j%2?'#fff2dc':'#ff97aa');
    }
    c.restore();
  }
}
// Trace the outside of the affected row or cross, including selected tiles.
function sweepBorder(c,active){
  const last=active.at(-1), row=y(last), col=x(last);
  const inside=(a,b)=>a>=0 && a<N && b>=0 && b<N && (b===row || (active.length>=7 && a===col));
  c.save();c.beginPath();
  for(let a=0;a<N;a++)for(let b=0;b<N;b++){
    if(!inside(a,b))continue;
    const l=100*a+3,t=100*b+3,r=l+94,d=t+94;
    if(!inside(a,b-1)){c.moveTo(l-3,t);c.lineTo(r+3,t);}
    if(!inside(a,b+1)){c.moveTo(l-3,d);c.lineTo(r+3,d);}
    if(!inside(a-1,b)){c.moveTo(l,t-3);c.lineTo(l,d+3);}
    if(!inside(a+1,b)){c.moveTo(r,t-3);c.lineTo(r,d+3);}
  }
  c.lineWidth=6;c.strokeStyle='#cb4a25';c.stroke();c.restore();
}
function marker(c,i,start){
  c.save();
  c.translate(x(i)*100+50,y(i)*100+77);
  oval(c,0,0,21,21,'#fff7dd');
  oval(c,0,0,18,18,start?'#127460':'#bf3c27');
  c.fillStyle='#fffef1';
  c.font='900 25px "PingFang SC",sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillText(start?'起':'终',0,1);
  c.restore();
}
export function render(el,s,ui) {
  const c=el.getContext('2d'), step=100;
  c.setTransform(el.width/600,0,0,el.height/600,0,0);
  c.lineJoin=c.lineCap='round';
  const {path:line,guide,drop,focus}=ui;
  const active=line.length?line:guide, chosen=new Set(active);
  const clear=preview(active).cleared;
  const following=line.length>0 && line.length<guide.length;
  for(let i=0;i<N*N;i++){
    const a=x(i)*step,b=y(i)*step;
    c.fillStyle=(x(i)+y(i))%2?'#ffedc9':'#fff5d9';
    if(following && guide.includes(i))c.fillStyle='#ffe298';
    if(clear.has(i))c.fillStyle='#ffbf73';
    if(chosen.has(i))c.fillStyle=line.length?'#ffc047':'#ffdc84';
    c.fillRect(a,b,101,101);
    if(focus===i || chosen.has(i)){
      c.beginPath();c.roundRect(a+3,b+3,94,94,20);
      c.lineWidth=5;c.strokeStyle=focus===i?'#297c85':'#ed8722';c.stroke();
    }
  }
  for(let i=0;i<N*N;i++){
    const a=x(i)*step,b=y(i)*step - (drop?.[i]||0)*step;
    const hot=chosen.has(i);
    const inset=hot?-2:2;
    c.drawImage(sprites[s.board[i]+(hot?5:0)],a+inset,b+inset,100-2*inset,100-2*inset);
  }
  if(active.length>=5)sweepBorder(c,active);
  // The unfinished hint starts at the last selected node, never behind the solid path.
  if(following){
    c.save();c.setLineDash([9,14]);c.beginPath();
    for(const i of guide.slice(line.length-1))c.lineTo(x(i)*step+50,y(i)*step+79);
    c.strokeStyle='#a5572f';c.lineWidth=10;c.stroke();
    c.strokeStyle='#fff9d5';c.lineWidth=5;c.stroke();c.restore();
  }
  if(active.length>1){
    c.beginPath();
    for(const i of active)c.lineTo(x(i)*step+50,y(i)*step+79);
    c.lineWidth=13;c.strokeStyle='#9a4522';c.stroke();
    c.lineWidth=7;c.strokeStyle='#ffec8d';c.stroke();
  }
  for(const i of active){
    const a=x(i)*step+50,b=y(i)*step+79;
    oval(c,a,b,8,8,'#9a4522');oval(c,a,b,5,5,'#fff5c0');
  }
  if(active.length>=2){
    for(let j=1;j<active.length;j++){
      const a=active[j-1],b=active[j];
      c.save();c.translate((x(a)+x(b)+1)*50,(y(a)+y(b))*50+79);
      c.rotate(Math.atan2(y(b)-y(a),x(b)-x(a)));
      path(c,'M-6 -10L7 0L-6 10',null,'#923915',6);
      c.restore();
    }
  }
  if(active.length)marker(c,active[0],true);
  if(following || active.length>=2)marker(c,following?guide.at(-1):active.at(-1),false);
  const bell=bellCell(s);
  if(bell!==undefined && !drop){
    c.save();
    c.translate(x(bell)*step+78,y(bell)*step+21);
    paintBell(c,line.length>0 && clear.has(bell));
    c.restore();
  }
  const g=c.createLinearGradient(0,0,0,16);g.addColorStop(0,'#9841163d');g.addColorStop(1,'#98411600');c.fillStyle=g;c.fillRect(0,0,600,16);
}

function paintBell(c,hit) {
  c.lineJoin=c.lineCap='round';
  oval(c,0,0,21,21,hit?'#147864':'#99451d');
  oval(c,0,0,18,18,hit?'#41b98d':'#fff3c3');
  if(hit){
    path(c,'M-10 0L-3 7L10-7',null,'#fffeeb',5);
    return;
  }
  oval(c,0,-11,4,4,'#a7481f');
  oval(c,0,9,5,5,'#99451d');
  path(c,'M-13 7Q-9 2-9-3C-9-14 9-14 9-3Q9 2 13 7Z','#ffbf18','#94401b',2.8);
  path(c,'M-5-2L-3-5',null,'#ffffbc',3.7);
}
export function bellIcon(el,hit){
  el.width=el.height=96;
  const c=el.getContext('2d');c.translate(48,48);c.scale(2.25,2.25);paintBell(c,hit);
}
