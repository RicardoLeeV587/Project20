import {colors} from './build.mjs'
import {sweepPhase,cutAngle} from './combat.mjs'
import {orbit} from './flight.mjs'
const {cos,sin,atan2}=Math
import {X,Y,TAU,clamp} from './world.mjs'
const canvas=document.querySelector('#scene'),c=canvas.getContext('2d',{alpha:false})
const cast=new Image(),town=new Image()
cast.src='./cast.webp';town.src='./town.webp'
const gold='#ffd377',cyan='#63ffe8',red='#ff563c'
export let width,height,scale,cx,cy
let ratio,light=false
export function resize(low=light){
 light=low
 width=innerWidth;height=innerHeight
 ratio=Math.min(devicePixelRatio||1,low?1:2,Math.sqrt(3300000/(width*height)))
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
 scale=Math.max(Math.min(width,height)/510,width/1130,height/1130)
}
resize()
addEventListener('resize',()=>resize())
function surface(n){
 const s=document.createElement('canvas');s.width=s.height=n;return s
}
const sprites=[],white=[]
const sheets=[cast,...['hero','lords','spirits'].map(n=>{const img=new Image();img.src='./'+n+'.webp';return img})]
export const loaded=Promise.all([...sheets.map(s=>s.decode()),town.decode()]).then(()=>{
 // Crop the individual ink silhouettes once at startup.
 for(let k=0;k<64;k++){
  const atlas=sheets[k>>4]
  const s=surface(k>=32&&k<48||k===11?224:144),b=s.getContext('2d'),n=atlas.width/4
  b.imageSmoothingQuality='high'
  b.drawImage(atlas,n*(k%4)+2,n*Math.floor(k%16/4)+2,n-4,n-4,0,0,s.width,s.height)
  sprites.push(s)
  const mask=surface(s.width),m=mask.getContext('2d')
  m.drawImage(s,0,0);m.globalCompositeOperation='source-in';m.fillStyle='white';m.fillRect(0,0,s.width,s.height)
  white.push(mask)
 }
})
const textures=new Map()
function glow(x,y,r,color,alpha=1){
 if(!textures.has(color)){
  const s=surface(128),b=s.getContext('2d'),g=b.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,color);g.addColorStop(.36,color+'6e');g.addColorStop(1,color+'00')
  b.fillStyle=g;b.fillRect(0,0,128,128);textures.set(color,s)
 }
 const a=c.globalAlpha;c.globalAlpha*=alpha
 c.drawImage(textures.get(color),x-r,y-r,2*r,2*r);c.globalAlpha=a
}
function ring(x,y,r,color,w=1,fill=false){
 c.beginPath();c.arc(x,y,r,0,TAU)
 if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=w;c.stroke()}
}
function line(x,y,a,b,color,w=1){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function sprite(k,x,y,size,dir=1,tilt=0,flash=false,stretch=1){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(dir,stretch)
 c.drawImage(sprites[k],-size/2,-size/2,size,size)
 if(flash){c.globalAlpha*=k>=9?.21:.62;c.drawImage(white[k],-size/2,-size/2,size,size)}
 c.restore()
}
function magic(x,y,r,angle,col){
 c.save();c.translate(x,y);c.rotate(angle)
 ring(0,0,r,col,1.7);ring(0,0,r*.83,col);ring(0,0,r*.69,col)
 for(let i=0;i<8;i++){
  c.rotate(TAU/8)
  c.strokeStyle=col;c.lineWidth=Math.max(1,r/90)
  if(i<2)c.strokeRect(-r*.48,-r*.48,r*.96,r*.96)
  for(let j=0;j<3;j++){
   let d=(.87+j*.04)*r
   if(i&(1<<j)){line(-.15*r,d,-.03*r,d,col,r*.02);line(.03*r,d,.15*r,d,col,r*.02)}
   else line(-r*.15,d,r*.15,d,col,r*.02)
  }
 }
 c.restore()
}
function rune(x,y,a,w,h,col){
 c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.fillRect(-w/2,-h/2,w,h)
 line(-w*.35,-h*.28,w*.35,-h*.28,'#b73018',w*.2)
 line(0,-h*.3,0,h*.32,'#b73018',w*.16)
 line(-w*.27,h*.12,w*.3,-h*.06,'#b73018',w*.2);c.restore()
}
function grounds(g,t){
 c.fillStyle='#041019';c.fillRect(-1500,-1500,3000,3000)
 c.drawImage(town,-540,-540,1080,1080)
 // Fade into night beyond the eaves.
 for(let i=0;i<4;i++){
  c.save();c.rotate(i*Math.PI/2)
  const grd=c.createLinearGradient(0,439,0,541)
  grd.addColorStop(0,'#03131d00');grd.addColorStop(1,'#041019')
  c.fillStyle=grd;c.fillRect(-540,439,1080,103);c.restore()
 }
 for(const [x,y] of [[-263,-492],[-144,-486],[46,-490],[222,-479],[474,143],[-485,-77],[458,-356],[-204,478],[200,474]]){
  glow(x,y,90,'#ff8926',.28+.12*Math.sin(t*3+x))
 }
 if(!light){
  c.save();c.scale(1,.33)
  for(let j=0;j<7;j++)glow(((t*18+j*437)%1640)-820,Math.sin(j*6.88+t*.18)*1300,360,'#88e6e4',.085)
  c.restore()
 }
 for(let j=0;j<(light?18:40);j++){
  const x=((j*757+t*21)%1080)-540,y=((j*317+t*29)%1080)-540
  c.globalAlpha=.62
  rune(x+10*Math.sin(t*1.6+j),y,t+j,4+2*Math.sin(t*3+j),j%4?7:13,j%4?'#cd4823':'#f4be63')
 }
 c.globalAlpha=1
}
function lanterns(t){
 for(let side=-1;side<=1;side+=2){
  c.save();c.scale(side,1)
  c.lineWidth=2;c.strokeStyle='#1a0c0a';c.beginPath()
  c.moveTo(494,-525);c.quadraticCurveTo(450,-50,495,530);c.stroke()
  for(let j=0;j<7;j++){
   const y=j*150-450,x=470+y*y*.000095
   glow(x,y,96,'#ff8322',.38+.07*Math.sin(t*2+y))
   sprite(15,x,y,51,1,.11*Math.sin(t*2+j))
  }
  c.restore()
 }
}
function danger(e,t){
 if(e.mode==='dash')return
 const p=1-e.timer/e.duration,a=e.a
 c.save();c.translate(e.x,e.y)
 if(e.mode==='jump'){
  c.translate(e.tx-e.x,e.ty-e.y)
  ring(0,0,69,'#f535283c',1,true);ring(0,0,69,'#ff8468',1.5)
  magic(0,0,69*(.3+p*.7),-t,'#ff6848b8')
  for(let j=0;j<9;j++){
   c.rotate(TAU/9)
   const r=66-29*p
   line(67,0,r,4,red,1.8);line(r,4,r-10,-1,'#ffae75',1.1)
   glow(64,-5,12,red,.7)
  }
 }else if(e.mode==='aim'){
  c.rotate(a)
  const d=e.r+9
  const grad=c.createLinearGradient(0,0,355,0)
  grad.addColorStop(0,'#81041673');grad.addColorStop(.75,'#eb211c44');grad.addColorStop(1,'#ff682411')
  c.fillStyle=grad
  c.beginPath();c.moveTo(0,-d);c.lineTo(319,-d);c.lineTo(355,0);c.lineTo(319,d);c.lineTo(0,d);c.fill()
  for(let i=0;i<20;i++){
   const u=(17*i+t*112)%320
   glow(u,sin(i*19)*d,6,red,.4)
  }
  for(const sign of [-1,1]){
   c.save();c.scale(1,sign)
   c.beginPath();c.moveTo(12,d);c.lineTo(351,d);c.quadraticCurveTo(70,d-2,12,d-4)
   c.fillStyle='#ff653ecc';c.fill()
   for(let j=0;j<6;j++){
    const x=(j*59+t*121)%354
    line(x,d-6,x+14,d-11,'#ffbf8199',1.4)
   }
   c.restore()
  }
  glow(31,0,18+28*p,'#ff321c',.85)
 }else if(e.mode==='fan'){
  for(let i=-1;i<=1;i++){
   const u=a+i*.23,r=28+13*p
   c.save();c.rotate(u);glow(r,0,15,red,.88)
   ring(r,0,3+p*2,'#ffd199',1,true)
   for(let j=0;j<5;j++)glow(57+j*15+p*17,0,6-j*.7,red,.86-j*.11)
   c.restore()
  }
 }else{
  magic(0,0,53+p*19,t*.55,'#e5483688')
  for(let j=0;j<(e.n||7);j++){
   const u=a+j*TAU/(e.n||7),x=cos(u)*(50+p*18),y=sin(u)*(50+p*18)
   glow(x,y,12,red,.9);rune(x,y,u+1.57,5,11,'#ff784f')
  }
 }
 c.restore()
}
const sizes=[66,44,35,36,53,52,65,55,55,81,109,135]
function actor(e,t,g){
 const {x,y,k,dir}=e,s=sizes[k],u=e.step+e.id,near=(x-g.x)**2+(y-g.y)**2<57**2
 const p=e.mode?1-e.timer/e.duration:0,step=sin(u),jump=e.mode==='jump'
 let f=k,h=s,w=s,rise=sin(u*.69)*2,tilt=0,mirror=dir
 const air=Math.max(0,sin(e.step))
 switch(k){
  case 1:f=near?49:step<-.58?48:1;rise=sin(u*.67)*4;tilt=sin(u*.37)*.08;break
  case 2:f=step>.42?50:step<-.6?51:2;h*=1+.1*step;tilt=dir*.19;break
  case 3:f=step>.5?53:step<-.68?52:3;rise=Math.max(0,step)*7;tilt=step*.24;w*=.5+.5*Math.abs(cos(u*.48));break
  case 4:f=air>.28?55:step<-.48?54:4;rise=air*12;h*=.94+.1*air;break
  case 5:f=e.mode==='fan'?57:air>.3?56:5;mirror=-dir;rise=air*4;break
  case 6:f=e.mode==='dash'?47:e.mode==='aim'?46:step>0?44:45;tilt=dir*(e.mode==='dash'?.14:step*.045);rise=2*Math.abs(step);break
  case 7:f=e.shield?59:e.step%8<1.3?7:58;tilt=sin(u)*.13;rise+=3*Math.abs(step);break
  case 8:f=e.mode==='summon'?60:step<-.67?61:8;break
  case 9:f=jump?p<.32?34:35:step>0?32:33;rise=jump?Math.max(0,sin((p-.32)*Math.PI/.68))*71:Math.abs(step)*4;break
  case 10:f=e.mode?p<.54?38:39:step<0?36:37;rise=8*sin(u*.42);break
  case 11:f=e.mode?p<.35?40:p<.7?41:e.phase?43:42:e.phase?43:11;rise=sin(u*.33)*6;break
 }
 if(jump&&k>9)rise+=sin(p*Math.PI)*52
 c.save()
 c.globalAlpha=clamp((t-e.born)*4+.23,0,1)
 c.fillStyle='#02070ca8';c.beginPath();c.ellipse(x,y+s*.27,s*.35,s*.14,0,0,TAU);c.fill()
 if(k>=9||k===2||k===1)glow(x,y,s,k>=9?'#dc1a33':cyan,k===1?.19:.38)
 if(e.shield){ring(x,y,s*.52,gold,1.1);glow(x,y,s*.65,gold,.32)}
 if(e.bound>t){ring(x,y,e.r+6,'#e7914b',2);line(x-e.r,y+3,x+e.r,y-5,gold,2)}
 if(e.chill>t)glow(x,y,30,'#81ddff',.8)
 if(e.frozen>t){glow(x,y,s,'#40bfff',.9);magic(x,y,s*.49,.4,'#a6fbff')}
 if(e.slow>t)glow(x,y+s*.23,17,'#ff8a32',.5)
 if(e.burn>t)glow(x,y,25,'#f54f13',.75)
 if(k===11)magic(x,y,s*.56,t*.51,e.phase?'#ff4e38ad':'#e9ad4d99')
 const recoil=Math.max(0,e.flash)* (k>=9?16:61),a=e.recoil||0
 const lift=(s-h)/2
 c.translate(x+cos(a)*recoil,y-s*.12-rise+sin(a)*recoil+lift-(e.stagger>t?3:0))
 if(e.stagger>t)c.rotate(dir*(e.stagger-t)*.86)
 c.rotate(tilt+recoil*.018*dir)
 c.scale(mirror*w/s,h/s)
 if(k===1)c.globalAlpha*=.89
 sprite(f,0,0,s,1,0,e.flash>(k>=9?.05:.019))
 c.restore()
 if(k>=6&&k<10&&e.hp<e.max){
  line(x-15,y-s*.73,x+15,y-s*.73,'#160e0b',4)
  line(x-15,y-s*.73,x-15+30*e.hp/e.max,y-s*.73,'#ff8264',2)
 }
}
const swords=[
 'M1 -2 L28 -2 L34 0 L28 2 L1 2Z',
 'M0 -2 L27 -2 L32 0 L27 2 L0 2Z',
 'M0 -3 L16 -3 L14 -6 L35 -9 L28 -1 L1 3Z',
 'M0 -3 Q25 -3 35 -12 Q32 2 19 3 L15 1 L13 4 L0 3Z',
 'M0 -3 L10 -2 L14 -4 L34 0 L14 4 L10 2 L0 3Z',
 'M0 -2 Q13 -6 20 -2 Q26 1 34 -3 Q27 5 18 3 Q11 1 0 3Z',
 'M0 -2 Q22 0 34 -11 Q30 -2 16 2 L22 2 Q14 6 0 2Z'
].map(d=>new Path2D(d))
function weapon(k,x,y,a,len=34){
 c.save();c.translate(x,y);c.rotate(a);c.scale(len/34,len/34)
 const col=colors[k]
 c.lineJoin='round'
 line(-11,0,3,0,'#251510',4);line(-11,0,1,0,'#98381f',2.7)
 for(let i=-10;i<-2;i+=2)line(i,-1.3,i+.9,1.3,'#e7a255',.48)
 const steel=c.createLinearGradient(0,-4,0,4)
 const wood=k===1
 steel.addColorStop(0,wood?'#6c270f':'#3c5366')
 steel.addColorStop(.39,wood?'#bf5322':col);steel.addColorStop(.65,wood?'#ffd88a':'#fffee7')
 steel.addColorStop(1,wood?'#8e3019':col)
 c.fillStyle=steel;c.lineWidth=1.1;c.strokeStyle='#2e1a19'
 c.stroke(swords[k]);c.fill(swords[k])
 c.save();c.clip(swords[k])
 const drop=k===3||k===2?-3:0
 line(1,-.5,32,drop,'#542618ad',.74);line(4,.1,32,drop,'#fff7d2',.45)
 line(1,2,25,drop+2,'#fff0b5',.55)
 for(let i=4;i<17;i+=3)line(i,-2,i+1,-.4,wood?'#84220f':'#315561',.6)
 c.restore()
 c.beginPath();c.moveTo(-1,-6);c.quadraticCurveTo(3,0,-1,6);c.lineTo(1,5);c.quadraticCurveTo(5,0,1,-5);c.closePath()
 c.lineWidth=1.65;c.strokeStyle='#451909';c.stroke();c.fillStyle=gold;c.fill()
 ring(0,0,2.5,'#652c0f',1,true);ring(0,0,1.9,'#e8b768',.8)
 ring(0,0,.95,col,.5,true)
 ring(-11,0,1.7,'#3a170a',1,true);ring(-11,0,1.05,gold,.7)
 c.restore()
}
function ribbon(a,x,y,t,len){
 const dx=-cos(a)*len,dy=-sin(a)*len*.66-4
 c.beginPath();c.moveTo(x,y)
 c.bezierCurveTo(x+dx*.36,y+dy*.3-9,x+dx*.53,y+dy+9,x+dx,y+dy+sin(t*8)*8)
 c.lineTo(x+dx*.76,y+dy+4+sin(t*8)*5);c.lineTo(x+dx*.92,y+dy+9+sin(t*8)*6)
 c.quadraticCurveTo(x+dx*.45,y+dy+8,x,y+6)
 const silk=c.createLinearGradient(x,y,x+dx,y+dy)
 silk.addColorStop(0,'#451219');silk.addColorStop(.51,'#ca381e');silk.addColorStop(.74,'#8e1710');silk.addColorStop(1,'#ee4424')
 c.fillStyle=silk;c.fill();c.lineWidth=.6;c.strokeStyle='#511611';c.stroke()
 c.save();c.clip()
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(x,y+4+i*2);c.quadraticCurveTo(x+dx*.62,y+dy*.36+4-i*5,x+dx,y+dy+6+sin(t*8)*7)
  c.strokeStyle=i===1?'#701217':'#f886517d';c.lineWidth=.53;c.stroke()
 }
 c.restore()
}
function trailArc(x,y,start,span,r,col,alpha=1){
 c.save();c.translate(x,y);c.rotate(start)
 if(span<0)c.scale(1,-1)
 const end=Math.abs(span)
 for(let i=0;i<16;i++){
  const u=i/16,a=end*u,b=end*(u+.073)
  c.globalAlpha=alpha*(u+.05)*.93
  c.beginPath();c.arc(0,0,r,a,b)
  c.strokeStyle=col;c.lineWidth=1+8*sin(u*2.96);c.stroke()
  c.beginPath();c.arc(0,0,r+3,a,b);c.strokeStyle='#fffbd9';c.lineWidth=1.8;c.stroke()
  c.globalAlpha*=.56;c.beginPath();c.arc(0,0,r*.83,a,b);c.strokeStyle=col;c.lineWidth=2;c.stroke()
 }
 c.restore()
}
const mix=(a,b,p)=>a+(b-a)*p
const turn=(a,b,p)=>a+Math.atan2(sin(b-a),cos(b-a))*p
const ease=p=>{p=clamp(p,0,1);return p*p*(3-2*p)}
// Two-link IK: solve the elbow/knee pole from the two end points.
function joint(x,y,tx,ty,l,side){
 const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy)||1
 const h=side*Math.sqrt(Math.max(0,l*l-d*d*.25))/d
 return [(x+tx)/2-dy*h,(y+ty)/2+dx*h]
}
function wake(s,k,p){
 const alpha=1-ease((s.p-s.wind-s.active)/(1-s.wind-s.active)),col=colors[k]
 c.save();c.rotate(s.a);c.globalAlpha=alpha
 const r=s.r
 if(s.stab||s.chop){
  const tip=r*p,w=s.stab?6:13
  const g=c.createLinearGradient(0,0,Math.max(1,tip),0)
  g.addColorStop(0,col+'00');g.addColorStop(.76,col+'bc');g.addColorStop(1,'#fffbe4')
  c.fillStyle=g;c.beginPath();c.moveTo(0,-w);c.lineTo(tip*.72,-w*.76);c.lineTo(tip,0);c.lineTo(tip*.56,w);c.lineTo(0,w*.6);c.fill()
  line(12,0,tip,0,'#fffad9',1.45)
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(tip*.13,side*w*2)
   c.quadraticCurveTo(tip*.56,side*w*1.7,tip*.99,0)
   c.strokeStyle=col+'9c';c.lineWidth=.93;c.stroke()
  }
  if(s.chop)trailArc(0,0,-s.angle*.5,s.angle,tip,col,alpha*.85)
  glow(tip,0,25,col,.75)
 }else{
  const span=s.angle*s.dir
  // tapered silk stroke with a sharp ivory leading edge
  const start=(Math.max(0,p-.8)-.5)*span,end=(p-.5)*span
  const at=(u,w)=>{const a=mix(start,end,u),d=r-w*Math.pow(sin(u*3.14),.8);c.lineTo(d*cos(a),d*sin(a))}
  for(const [w,color] of [[s.heavy?21:13,col+'a3'],[3,'#fffee1']]){
   c.beginPath()
   for(let j=0;j<=24;j++)at(j/24,0)
   for(let j=24;j>=0;j--)at(j/24,w)
   c.closePath();c.fillStyle=color;c.fill()
  }
  for(let j=0;j<11;j++){
   const a=end-j*.041*s.dir,d=r-4-j*2.9
   glow(cos(a)*d,sin(a)*d,9,col,.53)
  }
  if(k===5||s.heavy)trailArc(0,0,start,end-start,r*.78,col,alpha*.5)
 }
 // Element motifs: forks, embers, shards, drops and wisps.
 for(let j=0;j<9;j++){
  const a=(j/8-.5)*s.angle*(s.stab?.48:s.chop?.84:p)*s.dir-(s.stab||s.chop?0:(1-p)*s.angle*.5*s.dir)
  const d=(s.stab||s.chop?p:1)*(r-11+sin(j*46)*9)+(1-alpha)*15
  c.save();c.rotate(a);c.translate(d,0)
  if(k===2){line(0,0,-6,5,col,1.3);line(-6,5,5,11,'#edffff',1)}
  if(k===3){glow(0,0,17,'#ff4716',alpha);line(0,0,4,-4,gold,2)}
  if(k===4){c.fillStyle='#e4fdff';c.beginPath();c.moveTo(6,0);c.lineTo(-4,-2);c.lineTo(-3,2);c.fill()}
  if(k===5)ring(0,0,1.5+sin(j),col,1.3)
  if(k===6||k===1)line(0,0,1,2+sin(j*17)*2,col,.7)
  c.restore()
 }
 c.restore()
}
function hero(g,t,death,echo=null){
 const x=echo?.x??g.x,y=echo?.y??g.y,look=echo?.a??g.look,dir=echo?Math.sign(cos(look))||1:g.face
 const dash=echo?1:Math.min(1,g.dashLeft/.105),w=echo?.b??g.walk,s=echo?null:g.strike,sw=s?sweepPhase(s):0
 const k=g.hand,run=g.run*(1-dash),a=g.heading
 const view=sin(look)<-.64?3:sin(look)>.78?0:Math.abs(cos(look))>.91?2:1
 const hit=clamp(1-(t-(g.hitAt??-1))/.21,0,1)
 const brace=clamp(1-(t-g.blockAt)/.32,0,1)
 const wind=s?ease(s.p/s.wind):0,rest=s?ease((s.p-s.wind-s.active)/(1-s.wind-s.active)):0
 const weight=wind*(1-rest),load=weight*(1-sw)
 const thrust=s?.stab?sw*weight:0
 const drive=s?weight*(s.stab?sw*11:sin(Math.PI*sw)*(s.heavy?8:4)):0
 const ringTime=t-g.lastRing,ringing=ringTime<.37&&!s
 const cast=k?0:clamp((t-g.lastCast)/.34,0,1)
 const action=sin(cast*Math.PI)
 const breath=sin(t*3.2)*(1-run)
 const tilt=run*.24*cos(a)+dash*.51*cos(look)+g.stand*.18*cos(a)-dir*hit*.26
 const bx=cos(a)*run*2+drive*cos(s?.a||0)-dir*load*2
 const by=1.4+sin(2*w+.4)*run*1.85+dash*6+brace*3+load*2+thrust*2+drive*sin(s?.a||0)*.38
 const twist=tilt+run*cos(w)*.073+(s?s.dir*(sw-.47)*.49*weight:0)+action*dir*.09
 const arc=s?cutAngle(s):look
 c.save();c.translate(x,y)
 if(echo)c.globalAlpha=.22*echo.left/echo.d
 else{
  c.fillStyle='#04081198';c.beginPath();c.ellipse(0,22,19+run*5,5.7,0,0,TAU);c.fill()
  glow(0,-7,47,'#ffa334',.24)
  if(g.shield>.3||g.inv>0||dash){
   ring(0,-4,34,g.shield>.3?gold:'#ffecc48c',1.2)
   if(g.shield>.3)trailArc(0,-4,t*4,1.2,34,gold,.68)
  }
  if(g.stacks)trailArc(0,8,t*4,g.stacks,24,cyan,.6)
  if(sw>0)wake(s,k,sw)
  c.globalAlpha=1-death*.87
 }
 c.translate(0,death*11);c.rotate(death*dir*1.12)
 function bone(n,top,bottom,x1,y1,x2,y2,width,overlap){
  const sp=sprites[n],dy=y2-y1,dx=x2-x1
  c.save();c.translate(x1,y1);c.rotate(Math.atan2(-dx,dy))
  c.drawImage(sp,0,top*144,144,(bottom-top)*144,-width*.5,-overlap,width,Math.hypot(dx,dy)+overlap*2)
  c.restore()
 }
 // During the first half-stride, the supporting foot travels back at ground speed.
 function leg(j){
  const f=(w/TAU+(j>0?.5:0))%1
  const lift=f>.5?sin((f-.5)*TAU):0
  const reach=(f<=.5?.25-f:ease((f-.5)*2)*.5-.25)*58*run
  const lead=j*dir
  const fx=j*7+cos(a)*reach+lead*cos(look)*(thrust*8+dash*9)+j*brace*4
  const fy=23+sin(a)*reach*.67-lift*run*10+lead*2+sin(look)*lead*thrust*4
  const hx=bx*.7+j*4.5,hy=by+1
  const [kx,ky]=joint(hx,hy,fx,fy-2,11,-dir)
  const n=24+view
  bone(n,.02,.53,hx,hy,kx,ky,22,2)
  bone(n,.38,.696,kx,ky,fx,fy-4,22,1.6)
  c.save();c.translate(fx,fy-2);c.scale(dir,1);c.rotate(lift*run*.44)
  c.drawImage(sprites[n],0,97,144,46,-11,-5.5,24,9);c.restore()
 }
 leg(-dir);leg(dir)
 c.translate(bx,by-7+breath*.78);c.rotate(twist)
 const scarf=run>.08?a:dir>0?0:Math.PI
 ribbon(scarf,0,-10,t,22+19*run+dash*13)
 // Split coat tails follow alternate hips.
 for(const j of [-1,1]){
  c.save();c.translate(j*6,5);c.rotate(.14*j+cos(w)*run*.31)
  c.drawImage(sprites[20+view],j===dir?72:0,96,72,48,-10,-3,20,15);c.restore()
 }
 function arm(side,x,y){
  const ax=side*dir*(view===2?-4:view===1?6:9),ay=-6
  const [ex,ey]=joint(ax,ay,x,y,10.1,side*dir)
  bone(28+view,0,.54,ax,ay,ex,ey,25,3)
  bone(28+view,.4,.88,ex,ey,x,y,22,2.7)
 }
 function lantern(){
  const hx=-dir*(16+cos(w)*run*4+weight*2),hy=6+(ringing?-10:sin(w)*run*4)-weight*4
  arm(-1,hx,hy)
  if(ringing)sprite(14,hx,hy+4,29)
  else{
   const lx=hx+sin(t*4)*1.4-cos(w)*run*4
   line(hx,hy,lx,hy+6,gold)
   sprite(15,lx,hy+10,16,1,cos(w)*run*.38)
   glow(lx,hy+10,17,'#ff9a21',.68)
  }
 }
 function blade(){
  const carry=[.34,.49,.64,.72,.39,.46,.26][k]
  const idle=dir>0?carry:Math.PI-carry
  const ready=turn(idle,dir>0?2.72:.42,run*.82+dash)
  let angle=turn(ready,arc-twist,weight)
  const reach=10+weight*(s?.stab?8*sw:6)-load*5
  let px=mix(dir*(15-cos(w)*run*5),dir*6+cos(angle)*reach,weight)
  let py=mix(7+sin(w)*run*4,-3+sin(angle)*reach,weight)
  if(s?.chop){
   angle=turn(angle,-1.58,load)
   py-=load*12;px+=load*dir*7
  }else if(s&&!s.stab){
   const plane=[0,7,14,-16,10,-8,5][k]
   py+=weight*(sw-.5)*s.dir*plane
   if(k===6&&s.heavy)py-=sin(sw*Math.PI)*6
   if(k===5)py+=sin(sw*TAU)*5*weight
  }
  if(brace&&!s){angle=turn(angle,-1.28,brace);py-=brace*6;px+=dir*brace*4}
  if(!k&&action>.001){
   const horiz=ease(cast/.31),vert=ease((cast-.31)/.3),out=ease((cast-.61)/.19)
   px=mix(px,dir*(6+17*horiz-7*vert+10*out),Math.min(1,action*2))
   py=mix(py,-7-10*vert+out*(8+sin(look)*11),Math.min(1,action*2))
   c.save();c.globalAlpha*=action
   const dx=dir*16
   glow(dx,-7,21,gold,.68);line(dx-dir*10,-7,dx+dir*10*horiz,-7,gold,1.7)
   line(dx,-7+10*vert,dx,-7-10*vert,'#fff8bb',1.7);ring(dx,-7,12*action,gold,.7)
   c.restore()
  }
  if(ringing){px=-dir*5;py=-6+sin(ringTime*20)*5;line(px,py,-dir*16,-4,gold,3)}
  arm(1,px,py)
  if(k&&!ringing){
   const len=[0,33,36,38,35,34,31][k]
   weapon(k,px+cos(angle)*5,py+sin(angle)*5,angle,len)
   c.save();c.translate(px,py);c.rotate(angle-1.4)
   c.drawImage(sprites[28+view],38,97,68,47,-5.9,-4,11.8,8.4)
   c.restore()
  }else if(action)glow(px,py,13,gold,action)
 }
 if(view!==0)lantern()
 const behind=view===3&&(!s||sin(arc)<0)
 if(behind)blade()
 sprite(20+view,0,0,37,dir,-cos(w)*run*.08,hit>.52,.92)
 if(view===3)sprite(14,0,0,19)
 if(view===0)lantern()
 sprite(16+view,0,-20+dash*2,39,dir,-tilt*.52+sin(t*3)*.02,hit>.52,.91)
 if(!behind)blade()
 c.restore()
}
// A translucent brush flame with a bright heart. Reuse across all overlapping burns.
const flame=surface(96)
{
 const b=flame.getContext('2d')
 const f=b.createLinearGradient(0,9,0,88)
 f.addColorStop(0,'#ff573300');f.addColorStop(.28,'#ff3a00c0')
 f.addColorStop(.67,'#ffac25ed');f.addColorStop(1,'#ff672200')
 b.fillStyle=f
 b.fill(new Path2D('M43 93 Q17 78 28 46 Q31 58 36 58 C27 34 62 21 46 0 Q72 26 54 48 Q64 42 69 29 C74 56 58 57 67 68 Q71 87 43 93Z'))
 b.fillStyle='#fff8ad'
 b.fill(new Path2D('M46 79 Q34 70 41 51 Q42 61 48 56 L56 39 Q52 53 57 59 Q64 69 46 79Z'))
}
function zone(z,t){
 const fire=z.k===3
 c.save();c.globalAlpha=Math.min(.86,z.left*2)
 if(fire){
  glow(z.x,z.y,z.r*.94,'#fa3217',.41);glow(z.x,z.y,z.r*.6,'#360f09',.72)
  const seed=z.x+z.y*3
  for(let i=0;i<(light?2:4);i++){
   const a=i*2.4+seed,u=(t*1.62+i*.25+Math.abs(seed))%1
   const x=z.x+Math.cos(a)*z.r*.61,y=z.y+Math.sin(a)*z.r*.61
   const h=26+Math.sin(seed+i*4+t*9)*8+12*u
   c.globalAlpha=Math.min(.64,z.left)*(1-.45*u)
   c.drawImage(flame,x-11+Math.cos(a+t*5)*5,y-h+10,22,h)
   c.fillStyle='#ffde59';c.fillRect(x+Math.sin(i+t)*7,y-u*39,2,3)
  }
 }else{
  glow(z.x,z.y,z.r,z.k===6?cyan:'#9438f5',.55)
  for(let j=0;j<3;j++){
   const a=j*TAU/3-t*4
   c.beginPath()
   for(let i=0;i<33;i++)c.lineTo(z.x+z.r*i/33*Math.cos(a+i*.13),z.y+z.r*i/33*Math.sin(a+i*.13))
   c.lineWidth=2;c.strokeStyle=z.k===6?cyan:'#e5b4ff';c.stroke()
  }
 }
 c.restore()
}
function effect(f,t){
 const {x,y,type,r,color,a,b}=f,p=1-f.left/f.d
 c.save();c.globalAlpha=1-p*p
 if(type==='spark'){
  for(let i=0;i<5;i++){
   const u=Math.cos(a+i*2.4)*r,v=Math.sin(a+i*2.4)*r
   line(x+p*u,y+p*v,x+(p+.4)*u,y+(p+.4)*v,color,2)
  }
 }else if(type==='text'){
  c.textAlign='center';c.font='bold '+r+'px Georgia,serif'
  c.strokeStyle='#140f15';c.lineWidth=2.6;c.strokeText(f.label,x,y-27*p)
  c.fillStyle=color;c.fillText(f.label,x,y-27*p)
 }else if(type==='fade'){
  sprite(a,x,y-16*p,sizes[a]*(1-.72*p),b,p*.6)
  if(!light)for(let j=0;j<7;j++)glow(x+r*Math.sin(j*7)*p,y-p*j*6,6,color,.85)
 }else if(type==='gong'||type==='nova'){
  const rad=r*(1-(1-p)**3)
  ring(x,y,rad,color,1.6)
  if(type==='nova'){
   for(let j=0;j<9;j++){
    const q=TAU*j/9+p
    glow(x+cos(q)*rad,y+sin(q)*rad,8,color,.8)
    line(x+cos(q)*rad*.82,y+sin(q)*rad*.82,x+cos(q)*rad*1.11,y+sin(q)*rad*1.11,color,1)
   }
  }
  if(type==='gong'){
   magic(x,y,rad,t*.8,color)
   for(let j=0;j<14;j++)rune(x+rad*Math.cos(j*TAU/14),y+rad*Math.sin(j*TAU/14),j*TAU/14+1.6,10,24,gold)
  }
 }else if(type==='arc'){
  c.beginPath();c.moveTo(x,y)
  for(let j=1;j<9;j++)c.lineTo(x+(a-x)*j/9+Math.sin(j*23+x)*10,y+(b-y)*j/9+Math.sin(y+j*5)*10)
  c.lineTo(a,b);c.strokeStyle='#27a9ffab';c.lineWidth=4;c.stroke()
  c.strokeStyle='#f0ffff';c.lineWidth=1.15;c.stroke()
  glow(a,b,22,cyan,.64)
  for(let j=1;j<=3;j++){
   const t=j*.23,u=x+(a-x)*t,v=y+(b-y)*t
   line(u,v,u+sin(a+j)*14,v+15,'#c2fdffae',.75)
  }
 }
 c.restore()
}
function missiles(g,t){
 const count=g.gear.includes(0)?Math.min(2,g.levels[0]):0
 for(let j=0;j<count;j++){
  const p=orbit(g,j,false)
  if(g.cd[0]>.3&&g.bolts.length>j)continue
  const target=g.nearest(p,270)
  const aim=target&&g.cd[0]<.16?atan2(target.y-p.y,target.x-p.x):p.a
  glow(p.x,p.y,15,gold,.34);weapon(0,p.x,p.y,aim,16)
 }
 if(g.levels[24]){
  const p=orbit(g,0,true)
  rune(p.x,p.y,sin(t*5)*.5,7,16,'#ffcd61')
 }
 for(const b of g.bolts){
  if(b.wait>0)continue
  const col=b.kind===24?'#ff944b':g.evo[0]?cyan:gold
  c.save()
  for(let i=1;i<b.trail.length;i++){
   const p=b.trail[i-1],q=b.trail[i],f=i/b.trail.length
   c.globalAlpha=f*.67;line(p.x,p.y,q.x,q.y,col,3*f)
  }
  c.globalAlpha=1
  if(b.kind===24){
   const h=sin(b.age*19)*7
   glow(b.x,b.y+h,18,col,.43);rune(b.x,b.y+h,b.a+.6*cos(b.age*12),3+6*Math.abs(sin(b.age*13)),17,'#ffda79')
  }else{
   glow(b.x,b.y,17,col,.56)
   weapon(0,b.x,b.y,b.a,19)
   if(g.evo[0])line(b.x,b.y,b.x+cos(b.a)*19,b.y+sin(b.a)*19,cyan,1.8)
  }
  c.restore()
 }
 for(const b of g.labels){
  const y=b.y-b.e.r-4
  glow(b.x,y,24,'#ff4f20',.55+.22*sin(t*9))
  rune(b.x,y,-.17,10,18,'#ffcb80')
  for(let n=0;n<b.layers;n++)ring(b.x+(n-(b.layers-1)*.5)*5,y-12,1.9,'#ffbf61',1,true)
 }
 for(const w of g.waves){
  const col=colors[w.kind]
  trailArc(w.x,w.y,w.a-w.angle/2,w.angle,w.r,col,.74)
  for(let j=0;j<13;j++){
   const a=w.a+w.angle*(j/12-.5)
   glow(w.x+w.r*cos(a),w.y+w.r*sin(a),17,col,.39)
  }
 }
}
export function render(g,stick,death=0){
 const t=g.t,z=ratio*scale
 const offset=matchMedia('(prefers-reduced-motion: reduce)').matches?0:g.shake
 const ax=Math.max(0,571-width/scale/2),ay=Math.max(0,580-height/scale/2)
 cx=width/2-scale*clamp(g.x,-ax,ax);cy=height/2-scale*clamp(g.y,-ay,ay)
 c.setTransform(z,0,0,z,(cx+offset*Math.sin(t*85)*(t-g.impactAt<.15?cos(g.impactDir):1))*ratio,(cy+offset*Math.cos(t*97)*(t-g.impactAt<.15?sin(g.impactDir):1))*ratio)
 grounds(g,t)
 lanterns(t)
 if(g.lamp){
  const {x,y,until}=g.lamp
  glow(x,y,110,'#ff5726',.77)
  ring(x,y,51,gold,1.5)
  c.beginPath();c.arc(x,y,47,-TAU/4,TAU*((until-t)/25-.25))
  c.strokeStyle='#ffce76';c.lineWidth=4;c.stroke()
  sprite(15,x,y-12+5*Math.sin(t*3),72,1,Math.sin(t*2)*.14)
  glow(x,y-15,54,gold,.34)
 }
 for(const s of g.souls){
  const y=s.y+Math.sin(t*5+s.x)*2,col=s.value>2?gold:cyan
  glow(s.x,y,15,col,.72)
  c.fillStyle='#daffef';c.beginPath();c.moveTo(s.x,y-6);c.lineTo(s.x+3,y);c.lineTo(s.x,y+4);c.lineTo(s.x-3,y);c.fill()
 }
 let prev
 for(const v of g.zones)if(v.k===3&&v.d===3){
  if(prev&&Math.hypot(v.x-prev.x,v.y-prev.y)<99){
   c.save();c.globalAlpha=Math.min(.56,prev.left*.54);c.lineCap='round'
   const x=(v.x+prev.x)/2,y=(v.y+prev.y)/2
   for(const [w,col] of [[41,'#2d120ab5'],[25,'#9e2817'],[12,'#f3450a'],[3,'#ff9c34']]){
    c.beginPath();c.moveTo(prev.x,prev.y);c.quadraticCurveTo(x+sin(t*3+x)*7,y+cos(t*4+y)*7,v.x,v.y)
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
   }
   c.restore()
  }
  prev=v
 }
 for(const v of g.zones)zone(v,t)
 for(const e of g.mobs)if(Math.abs(e.x*scale+cx-width/2)<width/2+100&&Math.abs(e.y*scale+cy-height/2)<height/2+150)actor(e,t,g)
 for(const a of g.allies)if(a.wait<=0){
  glow(a.x,a.y,34,a.k===6?cyan:gold,.68)
  if(a.k===7){
   const p=clamp((t-a.cut)/.24,0,1),slash=sin(p*Math.PI),stride=sin(a.stride)
   const ang=a.angle+(p-.5)*1.95*a.dir
   line(a.x-3,a.y,a.x-4-stride*4,a.y+6,gold,3);line(a.x+3,a.y,a.x+4+stride*4,a.y+6,gold,3)
   sprite(62,a.x+cos(a.angle)*slash*4,a.y-7-Math.abs(stride)*2,31,a.dir,stride*.12+slash*.34*a.dir)
   if(slash)trailArc(a.x,a.y-4,a.angle-a.dir,a.dir*2*p,26,gold,slash*.89)
   weapon(1,a.x+cos(ang)*10,a.y-5+sin(ang)*10,ang,16)
   line(a.x-8,a.y+9,a.x+8,a.y+9,'#2b1c18',3);line(a.x-8,a.y+9,a.x-8+16*a.hp/a.max,a.y+9,gold,1.5)
  }else sprite(a.k===6?63:62,a.x,a.y-7,34,a.dir,.15*Math.sin(t*12))
 }
 if(g.levels[2]){
  const col=g.evo[1]?'#ff9138':gold
  for(let j=0;j<=g.levels[2];j++){
   const p=g.mirror(j)
   c.beginPath();c.arc(g.x,g.y,69*Math.sqrt(g.area),p.a-.7,p.a);c.strokeStyle=col+'99';c.lineWidth=3;c.stroke()
   ring(p.x,p.y,11,'#39201b',1,true);magic(p.x,p.y,11,p.a,col);glow(p.x,p.y,21,col,.42)
  }
 }
 missiles(g,t)
 for(const f of g.fx)if(f.type==='echo')hero(g,t,0,f)
 for(const f of g.fx)if(f.type!=='text'&&f.type!=='echo')effect(f,t)
 for(const e of g.mobs)if(e.mode)danger(e,t)
 hero(g,t,death)
 for(const f of g.fx)if(f.type==='text')effect(f,t)
 for(const s of g.shots){
  for(let j=1;j<5;j++)glow(s.x-s.dx*j*.033,s.y-s.dy*j*.033,10-j,'#ff422a',.75-j*.12)
  glow(s.x,s.y,19,'#ff263d');ring(s.x,s.y,7,'#ff2e1a',1,true);ring(s.x,s.y,4,'#fff3af',1,true)
 }
 c.setTransform(ratio,0,0,ratio,0,0)
 const boss=g.boss||g.lamp
 if(boss){
  const x=boss.x*scale+cx,y=boss.y*scale+cy
  const a=clamp(x,25,width-25),b=clamp(y,95,height-35)
  if(Math.abs(a-x)+Math.abs(b-y)>25){
   c.save();c.translate(a,b)
   ring(0,0,19,'#1c0509ea',1,true);ring(0,0,19,'#ffac69',1.5)
   sprite(boss.k||15,0,0,29)
   c.rotate(Math.atan2(y-b,x-a))
   c.fillStyle='#ffb369';c.beginPath();c.moveTo(24,0);c.lineTo(18,5);c.lineTo(18,-5);c.fill()
   c.restore()
  }
 }
 if(stick){
  ring(stick.x,stick.y,46,'#fff6df7d',2);ring(stick.x,stick.y,44,'#122b4052',1,true)
  ring(stick.x+stick.u*37,stick.y+stick.v*37,18,'#ffedcda8',1,true)
 }
}
