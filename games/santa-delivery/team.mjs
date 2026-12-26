import {hand} from './route.mjs'
export function grip(s){
 const u=!s.held&&s.t-s.withdrawn<.16?s.pullback*(1-(s.t-s.withdrawn)/.16)**2:s.q
 const g=hand(u)
 if(s.coast){
  const u=Math.min(1,(s.t-s.coast.start)/s.coast.duration)
  // Empty hand reaches into the sack before the parcel appears.
  const f=ease((u-.28)/.72)
  g.x-=66*(1-f);g.y-=23*(1-f)-9*Math.sin(Math.PI*f)
 }
 return g
}
// Atlas coordinates in a 570-unit proof sheet. Local origin is the parcel centre.
export function tile(c,img,[u,v,w,h],x,y,dw,dh){
 const z=img.naturalWidth/570
 c.drawImage(img,u*z,v*z,w*z,h*z,x,y,dw,dh)
}
const {sin,cos,PI,min,max}=Math
const deer=[348,1,209,190],santa=[5,201,253,168]
const gifts=[[27,3,207,232],[259,24,302,205],[8,248,243,301]]
export function parcel(c,art,b,type,t,bias=0){
 const a=b?.angle||0
 c.save()
 if(type===2){
  // A soft balloon and its string carry no collision weight.
  const carry=b?1-ease(b.age/.36):1
  const side=(49-(b?hand(b.q).x:bias)+4*sin(6*t))*carry+
   (b?-20-12*cos(5*t)+min(12,b.ax*.09):0)*(1-carry)
  const dy=(-38+6*sin(3*t))*carry+(-58+sin(6*t)*5)*(1-carry)
  c.beginPath();c.moveTo(0,-12);c.quadraticCurveTo(side*.75-6,-24,side,dy+11)
  c.strokeStyle='#ffda80';c.lineWidth=1.6;c.stroke()
  const g=c.createRadialGradient(side+4,dy-6,1,side,dy,16)
  g.addColorStop(0,'#fff3cb');g.addColorStop(.26,'#ff8661');g.addColorStop(.65,'#f32445');g.addColorStop(1,'#7d143e')
  c.beginPath();c.ellipse(side,dy,13,16,.2,0,PI*2);c.fillStyle=g;c.fill()
  c.strokeStyle='#ffc369';c.stroke()
 }
 const [w,h]=[[34,39],[44,30],[34,43]][type]
 c.rotate(type===2?.19*sin(t*7):type===1?.29*sin(4*a):a)
 c.shadowColor='#180c26';c.shadowBlur=3;c.shadowOffsetY=1
 tile(c,art.cargo,gifts[type],-w/2,(type===1?14:16)-h,w,h)
 c.restore()
}
// Angles measured from vertical, positive toward travel. Reach, plant,
// fold, gather, push, suspension, extend, float. The two sides lead by
// a fraction of a stride, not half a stride as in a trot.
const fore=[
 [55,68,58],[32,49,25],[0,29,-15],[-35,10,-72],
 [-57,-8,-104],[-27,44,-96],[12,68,-39],[44,76,25]]
const hind=[
 [-32,-74,-51],[-9,-59,-43],[36,-26,-9],[68,2,21],
 [54,-16,14],[22,-41,-12],[-21,-63,-45],[-47,-78,-68]]
function stride(keys,u,j){
 const k=Math.floor(u),t=u-k,K=i=>keys[(i+8)%8][j]
 const a=K(k-1),b=K(k),d=K(k+1),e=K(k+2)
 return (b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a))))*PI/180
}
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
function deerRig(c,s,part,sprite){
 const phase=(s.t*1.45+s.x*.0012)%1,p=phase*2*PI
 const x=96+2*sin(p-.4),y=-142-6*cos(p+.47),pitch=.078*sin(p-.3)
 // Attach traces to the moving harness, with lagging silk.
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(28,-61+side*3)
  c.quadraticCurveTo(71,-56+side*6+sin(p-.65)*5,x-6,y+side*4)
  c.lineWidth=4;c.strokeStyle='#542537';c.stroke()
  c.lineWidth=1.8;c.strokeStyle='#ffc96c';c.stroke()
 }
 part(x,y,pitch)
 function leg(front,far){
  const keys=front?fore:hind,u=8*phase+(far?(front?-1.41:-1.18):0)
  const lengths=front?[12,15,15]:[16,16,15]
  let a=(front?18:-26)+(far?4:0)+2*sin(p),b=7+(far?-2:0)
  for(let i=0;i<3;i++){
   const angle=stride(keys,u,i),l=lengths[i]
   part(a,b,-angle)
   if(i===0){
    // Rounded joint carries the animal's own fur texture.
    const w=front?16:23
    c.beginPath();c.ellipse(0,l*.31,w/2,l*.86,0,0,2*PI);c.clip()
    sprite([366,143,36,18],-w*.55,-l*.58,w*1.1,1.8*l)
    const light=c.createLinearGradient(-w/2,0,w/2,0)
    light.addColorStop(0,'#461423aa');light.addColorStop(.6,'#fdad5014');light.addColorStop(1,'#ffe4a9ab')
    c.fillStyle=light;c.fillRect(-w,-l,w*2,l*3)
   }else if(i===1){
    c.beginPath();c.roundRect(-5,-5,10,l+10,5);c.clip()
    sprite([354,257,22,53],-7,-5,15,l+10)
   }else{
    c.save();c.beginPath();c.roundRect(-6,-4,12,22,5);c.clip()
    sprite([346,298,38,61],-7,-4,15,23);c.restore()
   }
   c.restore()
   a+=l*sin(angle);b+=l*cos(angle)
  }
 }
 c.save();c.globalAlpha=.83;leg(true,true);leg(false,true);c.restore()
 part(-36,0,-.58+.32*sin(p-.9))
 sprite([469,263,51,52],-14,-10,21,18);c.restore()
 // Overlap inside the collar to avoid a seam at the moving neck.
 c.save();c.clip(new Path2D('M-50 -17H70V20H18Q-5 25 -36 17L-50 11Z'))
 sprite(deer,-43,-73,107,96);c.restore()
 part(24,-14,.078*sin(p-.8));c.translate(-24,14)
 c.save();c.beginPath();c.rect(-49,-80,122,67);c.clip()
 sprite(deer,-43,-73,107,96);c.restore()
 part(23,-38,.13*sin(p-1.5))
 sprite([443,59,38,30],-17,-5,19,15);c.restore()
 if(s.fever){
  const g=c.createRadialGradient(56,-41,0,56,-41,20)
  g.addColorStop(0,'#ffffae');g.addColorStop(.3,'#ff521aaf');g.addColorStop(1,'#ff491100')
  c.fillStyle=g;c.fillRect(36,-61,40,40)
 }
 c.restore()
 leg(false,false);leg(true,false)
 part(36,1,.41*sin(p-1.15))
 c.beginPath();c.moveTo(0,0);c.lineTo(0,6);c.strokeStyle='#774028';c.lineWidth=2;c.stroke()
 sprite([479,137,18,21],-4,3,9,10);c.restore()
 c.restore()
}
export function team(c,art,s){
 const r=art.crew,p=2*PI*(s.t*1.45+s.x*.0012),bob=sin(p-1.2)
 const prev=s.houses[s.i-1],react=prev?max(0,1-(s.t-prev.when)*1.55):0
 const sad=prev?.status==='miss'?react:0,happy=s.fever?1:react-sad
 function part(x,y,a=0){c.save();c.translate(x,y);c.rotate(a)}
 function sprite(uv,x,y,w,h){tile(c,r,uv,x,y,w,h)}
 function patch(uv,x,y,w,h,d,a,u,v){
  c.save();c.clip(new Path2D(d));c.translate(u,v);c.rotate(a);c.translate(-u,-v)
  sprite(uv,x,y,w,h);c.restore()
 }
 c.lineCap='round'
 deerRig(c,s,part,sprite)
 const t=s.t-s.thrown,wind=s.houses[s.i]?.wind||0
 const follow=ease(t/.16)*(1-ease((t-.16)/.32))
 const charge=s.ball?s.lastQ*(1-ease(t/.15)):s.q
 const lean=-.13*charge+.28*follow+.16*sad-.042*happy+.022*bob
 const pivot=-21-3*charge+5*follow,seat=-66+1.5*bob
 // Use a longer cockpit but keep the bag, front finial and curls round.
 const base=-112+1.5*bob
 part(0,0,.018*cos(p-1.5))
 sprite([9,5,128,184],-138,base,66,92)
 sprite([137,5,87,184],-72,base,80,92)
 sprite([224,5,85,184],8,base,43,92)
 // Bent knees, trousers and fur-lined boots sit behind the near rail.
 function boot(x,y,tilt){
  part(x,y,tilt)
  const cloth=c.createLinearGradient(0,-11,0,12)
  cloth.addColorStop(0,'#ff8352');cloth.addColorStop(.4,'#c72721');cloth.addColorStop(1,'#66142a')
  c.fillStyle=cloth;c.beginPath();c.roundRect(-34,-10,44,24,11);c.fill()
  c.fillStyle='#33182a';c.fill(new Path2D('M-6 0L8 -2L13 7Q26 4 25 15L-1 18Z'))
  c.strokeStyle='#ae6647';c.lineWidth=2;c.stroke(new Path2D('M5 4L10 13L17 11'))
  sprite([270,281,62,29],-10,-4,21,9);c.restore()
 }
 boot(9,-78,.02);boot(-3,-72,.02)
 c.restore()
 part(pivot,seat,lean)
 const torso='M-71 -82H16L23 -51Q23 -43 21 -34L29 4H-73Z'
 c.save();c.clip(new Path2D(torso))
 sprite(santa,-61,-77,114,78)
 patch(santa,-61,-77,114,78,'M-68 -84H-34V-48H-68Z',.1*sin(p)+wind*.032,-37,-58)
 patch(santa,-61,-77,114,78,'M-39 -35Q-7 -45 25 -35L26 -12L-38 -15Z',.042*sin(p+.4)+wind*.018,-3,-34)
 c.restore()
 if(sad||happy>.5){
  c.strokeStyle=sad?'#783828':'#4d2424';c.lineWidth=1.6
  for(const [x,y] of [[0,-49],[9,-52]]){
   c.beginPath();c.moveTo(x-2,y);c.quadraticCurveTo(x,y+(sad?2:-3),x+2,y-.6);c.stroke()
  }
 }
 c.restore()
 part(0,0,.018*cos(p-1.5))
 sprite([78,104,59,60],-102.4,base+49.5,30.4,30)
 sprite([137,104,87,60],-72,base+49.5,80,30)
 sprite([224,104,49,60],8,base+49.5,24.8,30)
 c.restore()
 // Close to the camera the forearm foreshortens in projection. Sleeves
 // are separate cloth cuts. Keep the wrist inside the anatomical reach.
 const ax=pivot-22*cos(lean)+12*sin(lean),ay=seat-22*sin(lean)-12*cos(lean)
 const pose=s.ball?hand(charge):grip(s)
 if(s.coast){
  const pick=ease((s.t-s.coast.start)/(.28*s.coast.duration))
  pose.x=5+(pose.x-5)*pick;pose.y=-64+(pose.y+64)*pick
 }
 let dx=pose.x-12-ax+23*follow,dy=pose.y+9-ay-(15+15*(s.lastQ||0))*follow
 const k=min(1,46/Math.hypot(dx,dy))
 dx*=k;dy*=k
 const bx=ax+dx,by=ay+dy
 // Tuck the elbow towards the back of the sleigh, then lead the flick.
 const d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)
 const theta=min(2.65,max(.12,(dx<0&&dy<0?angle+2*PI:angle)+Math.acos(min(1,d/48))))
 const ex=ax+24*cos(theta),ey=ay+24*sin(theta)
 part(ax,ay,theta-PI/2)
 c.beginPath();c.ellipse(0,10,12,22,0,0,PI*2);c.clip()
 sprite([45,313,71,54],-17,-12,37,45)
 c.restore()
 part(ex,ey,Math.atan2(by-ey,bx-ex)-PI/2-.25)
 const len=min(28,Math.hypot(bx-ex,by-ey))
 sprite([267,235,73,119],-14,-9,25,len+16)
 c.restore()
}
