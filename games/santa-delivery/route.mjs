// Positions are world units. Input is clocked in real ticks, flight in world ticks.
export const DT=1/120,N=12,LIP=8,HALF=132
export const areas=['姜饼镇','钟楼闹市','雪松山谷','极光港']
export const skies=['晴朗圣诞夜','轻柔飘雪','繁星夜空','月下流云','晴朗月夜','山间暴风雪','极光海风','海风与浓雾']
export const parcels=[
 {name:'经典礼盒',rx:16,ry:16,push:251,up:360,drag:.28,air:.14,wind:29,lift:0,spin:3.9},
 {name:'重型玩具箱',rx:21,ry:14,push:207,up:302,drag:.34,air:.06,wind:16,lift:0,spin:.79},
 {name:'气球礼物',rx:16,ry:16,push:218,up:275,drag:.34,air:.46,wind:20,lift:350,spin:.45}
]
export const types=[0,0,1,2]
export const services={balloon:'热气球',cable:'山间缆车',train:'圣诞列车',boat:'海上渔船'}
const {abs,min,max,round}=Math
export function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function day(now=Date.now()){return new Date(now+28800000).toISOString().slice(0,10)}
export function dailySeed(date,level){return Math.imul(Number(date.replace(/-/g,''))*8+level,2654435761)>>>0}
export function target(s){return s.houses[s.i]}
export function power(ticks){
 const u=1-abs(ticks%(2*HALF)/HALF-1)
 return u<=.056?0:(u-.056)/.944
}
export function hand(q){return {x:5-53*q,y:-64+9*Math.sin(Math.PI*q)-23*q*q}}
export function launch(h,x,q){
 const p=parcels[h.type],o=hand(q),eff=q+.4*q*(1-q)
 return {x:x+o.x,y:o.y,vx:h.pace+p.push*eff,vy:-p.up*eff,ax:h.wind*p.wind,p,
    startShift:shiftAt(h,x),origin:x,age:0,angle:0,spin:p.spin,trail:[],ring:false,closest:Infinity,q}
}
function fly(b){
 const p=b.p
 b.vx+=(b.ax-p.drag*b.vx)*DT;b.vy+=(804-p.lift-p.air*b.vy)*DT
 b.x+=b.vx*DT;b.y+=b.vy*DT;b.age+=DT;b.angle+=b.spin*DT
}
function at(b,x,y,line){return x+(b.x-x)*(line-y)/(b.y-y)}
function cross(b,x,y,r){
 return r&&y<r.y&&b.y>=r.y&&abs(at(b,x,y,r.y)-r.x)<=r.inner-b.p.rx
}
// Predict free flight, never query hits. Fade before the region's reference
// height. Nearby releases give the width; they never perturb the real gift.
export const visibility=[.91,.70,.89,.92,.85,.68,.81,.78]
export function guide(h,x,q){
 const b=launch(h,x,q),samples=[]
 const error=[.047,.084,.05,.061,.056,.135,.071,.106][h.level]
 const early=launch(h,x,max(0,q-error)),late=launch(h,x,min(1,q+error))
 const floor=h.sky&&h.goals.length===1?h.last.y:h.goals[0].y
 for(let j=0;j<360;j++){
  if(j%3===0)samples.push([b.x,b.y,early.x,early.y,late.x,late.y])
  fly(b);fly(early);fly(late)
  if(b.vy>0&&b.y+b.p.ry>=floor)break
 }
 return samples.slice(0,Math.floor(samples.length*visibility[h.level]))
}
export function range(h,q,line,velocity=0,flight){
 const b=launch(h,0,q)
 for(let j=0;j<360;j++){
  const a=b.x,y=b.y;fly(b)
  if(y<line&&b.y>=line){
   const time=b.age-DT+DT*(line-y)/(b.y-y)
   if(flight)flight.time=time
   return at(b,a,y,line)-velocity*time
  }
  if(b.vy>=0&&y>=line)return NaN
 }
 throw Error('No descending crossing')
}
// Axis-aligned receiver rims. Terrain is the same ordered row of sloping snow
// segments as the painting. Sweep the bottom corners over each clipped segment.
function contact(b,x,y,h,shift=0,tick=0,lift=0,rise=0){
 const {rx,ry}=b.p
 let first=2,collision
 function save(t,g,kind,dx){
  if(t<first){first=t;collision={g,kind,dx,t}}
 }
 for(const g of h.goals){
  // A platform or pier stays ashore. Sweep its opening and its deck in
  // world coordinates, competing for the same earliest collision time.
  const fixed=h.service&&!g.special
  const left=fixed?x+shift:x,right=fixed?b.x+shift+tick:b.x
  const up=fixed?y+lift:y,down=fixed?b.y+lift+rise:b.y
  // In the basket frame, u runs along the lip and v points into the basket.
  // A rounded parcel has half-depth ry and half-width rx in this frame.
  const a=g.half+LIP,cs=g.cs??1,sn=g.sn??0
  const u=(left-g.x)*cs-(up-g.y)*sn,v=(left-g.x)*sn+(up-g.y)*cs
  const U=(right-g.x)*cs-(down-g.y)*sn,V=(right-g.x)*sn+(down-g.y)*cs
  const depth=g.depth??g.floor-g.y
  if(v+ry<0&&V+ry>=0){
   const t=(-ry-v)/(V-v),dx=u+(U-u)*t
   if(abs(dx)<b.closest){b.closest=abs(dx);b.near=g;b.dx=dx}
   if(abs(dx)<=a+rx)save(t,g,abs(dx)<=g.half-rx?'in':'rim',dx)
  }
  if(h.sky&&g.special&&v-ry>depth&&V-ry<=depth){
   const f=(depth+ry-v)/(V-v),dx=u+(U-u)*f
   if(abs(dx)<=a+rx)save(f,g,'wall',dx)
  }
  const dir=U>=u?1:-1,wall=-dir*(a+rx)
  if((wall-u)*dir>0&&(U-wall)*dir>=0){
   const f=(wall-u)/(U-u),z=v+(V-v)*f
   if(z+ry>=0&&z-ry<=depth)save(f,g,'wall',wall)
  }
 }
 if(b.y+ry>=h.roofMin){
  for(const r of h.roofs){
   const fromY=r.fixed?y+lift:y,toY=r.fixed?b.y+lift+rise:b.y
   const start=r.fixed?x+shift:x,finish=r.fixed?b.x+shift+tick:b.x
   if(max(finish,start)+rx<r.x||min(finish,start)-rx>r.end)continue
   const du=finish-start,enter=du?(r.x-rx-start)/du:0,leave=du?(r.end+rx-start)/du:1
   const u=max(0,min(enter,leave)),v=min(1,max(enter,leave))
   if(r.base!=null&&min(fromY,toY)-ry>r.base)continue
   const gap=t=>fromY+(toY-fromY)*t+ry-r.y-r.slope*(min(r.end,max(r.x,start+du*t+(r.slope<0?rx:-rx)))-r.x)
   if(r.base!=null&&fromY+(toY-fromY)*u-ry>r.base){
    if(toY<fromY&&toY-ry<=r.base){
     const f=(r.base+ry-fromY)/(toY-fromY)
     if(f<=v)save(f,r.g,'wall',start+du*f-r.g.x)
    }
    continue
   }
   const a=gap(u),d=gap(v)
   if(a>=0||d>=0){
    const t=a>=0?u:u+(v-u)*a/(a-d),px=start+du*t
    const g=r.g||b.near||nearest(h,px)
    save(t,g,'roof',px-g.x)
   }
  }
 }
 if(collision){
  b.x=x+(b.x-x)*first;b.y=y+(b.y-y)*first
  return collision
 }
 if(b.y+lift+rise>h.bottom||b.x>max(h.last.r,h.last.x+(h.service?252:172))&&b.vy>0){
  const g=b.near||nearest(h,b.x)
  return {g,kind:'gap',dx:b.dx??b.x-g.x}
 }
}
function nearest(h,x){return h.goals.reduce((a,b)=>abs(x-b.x)<abs(x-a.x)?b:a)}
function move(h,b){
 const x=b.x,y=b.y;fly(b)
 if(!b.ring&&cross(b,x,y,h.ring))b.ring=true
 if(!h.service)return contact(b,x,y,h)
 // Transform both ends of each world tick, including during acceleration.
 const end=b.origin+h.pace*b.age,start=end-h.pace*DT
 const shift=shiftAt(h,start),tick=shiftAt(h,end)-shift
 const lift=liftAt(h,start),rise=liftAt(h,end)-lift
 b.x-=shift+tick;b.y-=lift+rise
 const c=contact(b,x-shift,y-lift,h,shift,tick,lift,rise)
 b.x+=shift+tick*(c?.t??1);b.y+=lift+rise*(c?.t??1)
 return c
}
export function trial(h,x,q){
 const b=launch(h,x,q)
 for(let i=0;i<390;i++){
  const hit=move(h,b)
  if(hit)return {...hit,ring:b.ring,flight:b.age}
 }
 throw Error('Flight timeout')
}
const layouts=[
 // [receiver, opening height, ledge offset]. Positive y is down.
 [[0,134,46],[1,299,-48],[2,183,36],[0,308,-41],[1,153,47],[2,261,-34]],
 [[7,110,0],[3,193,0],[0,95,43],[4,163,-33],[3,140,0],[7,217,0]],
 [[0,134,-41],[5,312,0],[4,170,37],[3,274,-32],[5,126,0],[0,255,29]],
 [[6,306,0],[4,272,-36],[8,225,34],[6,305,0],[4,280,25],[8,230,-40]]
]
function terrain(h,prev){
 h.roofs=[]
 function line(g,x,y,end,last=y){
  if(end>x)h.roofs.push({x,y,end,last,g,slope:(last-y)/(end-x)})
 }
 const [a,b]=h.goals,mid=b?(a.x+b.x)/2:0
 for(const g of h.goals){
  const {x,floor:y,kind}=g
  const dual=!!b,l=g===b?mid:x-119-g.offset,r=dual&&g===a?mid:x+119-g.offset
  g.l=min(l,x-g.half-LIP);g.r=max(r,x+g.half+LIP)
  if(h.area===0){
   const ridge=x+(g.offset<0?1:-1)*min(60,g.half+6)
   g.ridge=ridge;g.rise=kind===0?48:28
   const roofY=y+g.rise*min(1,abs(ridge-x)/max(1,ridge<x?g.r-ridge:ridge-g.l))
   g.floor=roofY
   line(g,g.l,y+g.rise,ridge,y);line(g,ridge,y,g.r,y+g.rise)
  }else if(h.area===1&&(kind===3||kind===7)){
   // A bracket on the left face of a taller apartment.
   const edge=x+g.half+12
   g.ledge=true;g.l=x-g.half-16;g.r=edge+(dual&&g===a?19:132)
   g.tower=max(74,g.y-53)
   line(g,g.l,y,edge);line(g,edge,g.tower,g.r)
  }else{
   line(g,g.l,y,g.r)
  }
 }
 // Fill the launch corridor with real roofs, shared with the renderer.
 h.street=[]
 const start=prev?.service?prev.exit+105:prev?.last.r??-520,end=a.l
 if(h.area<=1){
  const n=max(1,round((end-start)/188)),span=(end-start)/n
  for(let j=0;j<n;j++){
   const x=start+span*j,top=max(prev?.service?310:prev?.last.floor??345,a.floor)+24+(h.seed+j*71)%68
   h.street.push({x,y:top,w:span,style:(h.seed+j)%6})
   line(null,x,top,x+span)
  }
 }
 h.ceiling=min(...h.goals.map(g=>g.y),...h.roofs.map(r=>min(r.y,r.last)))
 h.roofMin=min(...h.roofs.map(r=>min(r.y,r.last)))
 h.bottom=h.area===3?430:max(...h.goals.map(g=>g.floor),...h.street.map(a=>a.y))+18
}
// All departure motion is a function of elapsed world time. The carrier
// accelerates through cruising speed and then draws clear of the rider.
export function shiftAt(h,x){
 if(!h.service)return 0
 const u=max(0,(x-h.depart)/h.pace),r=min(u,1.45)
 return (x-h.entry)*h.velocity/h.pace+h.accel*r*(u-r*.5)
}
export function liftAt(h,x){
 if(h.service!=='balloon')return 0
 const u=max(0,(x-h.depart)/h.pace-.96)
 return -min(210,82*u*u)
}
export function carriage(s,h){
 const age=h.status?max(0,s.t-h.when):0
 const x=h.status?h.docked+h.pace*age:max(s.x,h.entry)
 const exit=h.status&&h.sky?s.x-x+370*age*age:0
 return {dx:shiftAt(h,x)+exit,dy:liftAt(h,x)-(h.service==='balloon'?115*max(0,age-.42)**2:0)}
}
export function offset(h,g,q){
 const speed=g.special?h.velocity:0,f={}
 const ry=parcels[h.type].ry
 const d=range(h,q,g.y-ry*(g.cs??1),speed,f)+ry*(g.sn??0)
 const base=h.entry+(g.x-h.entry-d)*h.pace/(h.pace-speed)
 if(!g.special||!Number.isFinite(base))return base
 // Solve for a centred delivery while the vehicle accelerates away. This
 // inverse is used only to certify layouts, never to adjust player input.
 let x=base
 for(let k=0;k<7;k++){
  const u=(x-h.depart)/h.pace+f.time
  if(u<=0)break
  const den=h.pace-speed,delta=x-base-h.pace*h.accel*u*u/(2*den)
  const rate=1-h.accel*u/den
  if(rate<=0)return NaN
  x-=delta/rate
  if(abs(delta)<.01)break
 }
 return x
}
// Invert a ballistic shot to build a horizontal ring in the descending arc.
function makeGate(h,g,q){
 const x=offset(h,g,q),b=launch(h,x,q)
 const y=-70
 for(let j=0;j<210;j++){
  const u=b.x,v=b.y;fly(b)
  if(v<y&&b.y>=y)return {x:at(b,u,v,y),y,inner:43}
 }
}
function* edges(n){yield 0;for(let i=n;i>0;i--){yield i;yield -i}}
// Certify a continuous real-time release window, not just a single exact shot.
export function witness(h,g,ring=false,descending=false){
 const qs=g.special?(h.sky?(g.tip?[.79,.83,.88,.73,.94,.98]:[.62,.68,.74,.78,.57,.82,.88,.95,.99]):[.77,.86,.67,.94,.57,1,.47,.4,.33,.28,.23,.18,.13,.09,.98,.91,.72,.51]):ring?[.82,.8,.84,.78,.86]:[.54,.38,.7,.25,.82,.14,.92,.06,.1,.04,.97,0]
 const ticks=g.special?10:ring?7:12
 for(const q of qs){
  const up=round(HALF*(.056+.944*q))
  for(const hold of descending?[2*HALF-up]:[2*HALF-up,up]){
   const wait=round((offset(h,g,power(hold))-h.entry-travel(h,hold))/(DT*h.pace))
   if(!Number.isFinite(wait)||wait<12||hold<ticks)continue
   let ok=true
   for(const d of edges(ticks)){
    const n=hold+d,x=h.entry+wait*h.pace*DT+travel(h,n)
    if(x>h.end){ok=false;break}
    const t=trial(h,x,power(n))
    if(t.g!==g||t.kind!=='in'||t.ring!==ring){ok=false;break}
   }
   if(ok)return {wait,hold,ticks}
  }
 }
}
// Express stops use physical openings and ordinary parcel flight. No charge
// threshold, auto-catch or steering. The interval [entry,end] is world distance.
function express(level,i,between,wind,prev,dual,sky){
 const area=level>>1,type=types[area],entry=prev.exit+256
 const service=sky?(area===2?'cable':'balloon'):(area===3?'boat':'train')
 const pace=(sky?[124,131,127,138]:[137,152,132,166])[area]+between(-7,7)
 const h={i,level,area,type,wind,pace,entry,service,sky,seed:between(1,99999),goals:[],roofs:[],street:[]}
 const p=parcels[type]
 const half=(dual?49:56)+(type===1?4:0)+(!sky&&type===2?9:0)
 const y=sky?between(dual?14:31,dual?27:44):area===3?291:between(192,278)
 const floor=y+(sky?64:68)
 const g=h.last={kind:sky?3:area===3?6:4,tip:dual,special:true,half,y,floor,seed:h.seed}
 if(sky){
  g.angle=(dual?12:22)*Math.PI/180;g.cs=Math.cos(g.angle);g.sn=Math.sin(g.angle)
  g.depth=57
  g.x=entry+min(542,round(pace*(dual?3.86:3.44))+between(18,38))
  h.velocity=0
  h.depart=g.x-108
  h.accel=pace*pace/(2*37)
  h.end=h.depart+pace*2.56
  h.bottom=dual?315:170
  h.exit=h.end+230
  if(dual){
   const ny=area===1?145:area===3?271:215
   const mid=entry+(area===3&&wind>1?between(337,385):between(287,328))
   const normal={kind:[2,7,4,8][area],x:mid,y:ny,half:60,floor:ny+71,seed:h.seed+1}
   h.goals.push(normal)
   h.roofs.push({x:mid-91,end:mid+91,y:normal.floor,last:normal.floor,slope:0,g:normal,fixed:true})
   h.bottom=normal.floor+15
  }
 }else{
  // Faster closing on exposed headwind legs keeps a chase physically possible.
  const closing=(dual?(type===2&&wind<0?107:81):type===2?wind<0?60-wind*11:48:type===1?44:58)+between(-3,3)
  h.velocity=pace-closing
  const loose=range(h,0,y-p.ry,h.velocity)
  const spacing=between(170,179)
  const drift={}
  range(h,0,y-p.ry,h.velocity,drift)
  // Minimum separation occurs when vehicle and team speeds match. Even
  // the fastest downwind drop must still be short of the inside lip.
  const guard=max(13,loose-closing*drift.time+half-p.rx+12)+closing*closing/(2*151)
  const bank=dual?max(224,range(h,0,y-p.ry)+110):0
  const travelSpan=max(closing*(dual?3.7:3.1),dual?spacing+bank-guard:0)
  g.x=entry+guard+travelSpan+between(1,15)
  h.depart=entry+(g.x-entry-guard)*pace/closing
  h.accel=151
  h.end=h.depart+pace*3.81
  h.bottom=area===3?430:floor+43
  h.exit=h.end+215
  if(dual){
   const a={kind:area===3?8:2,x:g.x-spacing,y,half:67,floor,seed:h.seed+1}
   h.goals.push(a)
   h.roofs.push({x:a.x-85,end:a.x+85,y:floor,last:floor,slope:0,g:a,fixed:true})
  }
  h.roofs.push({x:g.x-75,end:g.x+86,y:floor,last:floor,slope:0,g})
 }
 h.goals.push(g)
 for(const a of h.goals){a.l=a.x-a.half-9;a.r=a.x+a.half+9}
 // Solid cabin/engine immediately beyond the open cargo compartment.
 const side=g.x+(sky?124:88)
 const top=sky?y-7:area===3?y+2:y-10
 h.roofs.push({x:side,end:side+(sky?126:152),y:top,last:top,slope:0,g,base:sky?floor+16:undefined})
 if(sky){
  h.roofs.push({x:g.x-66,end:g.x+128,y:y+79,last:y+79,slope:0,g,base:y+93})
  const high=service==='balloon'?y-205:y-156
  h.roofs.push({x:g.x+141,end:g.x+241,y:high,last:high,slope:0,g,base:top})
 }
 h.roofMin=min(...h.roofs.map(r=>r.y))
 h.ceiling=sky?(dual?h.goals[0].y:155):min(y,top)
 if(!h.goals.every(a=>witness(h,a)))return
 return h
}
function build(level,i,between,wind,prev,hoop,pattern,attempt){
 const area=level>>1,type=types[area]
 // Alternate sheltered alleys with longer, faster runs. Pace is constant
 // throughout an address, including the entire flight.
 // A tailwind can put the ring beyond the visible launch corridor on
 // fast harbor legs. After one set of six layouts also try the other pace.
 const fast=((pattern+Math.floor(attempt/6))%2===1)!==(Math.floor(i/4)%2===1)
 const pace=between(-8,8)+(fast?[152,158,148,144]:[118,123,116,121])[area]
 const h={i,level,area,type,pace,wind,goals:[],seed:between(1,99999)}
 const origin=prev?prev.exit+256:0
 let [kind,y,off]=layouts[area][(pattern+attempt)%6]
 const half=(area===0?62:57)+between(-2,4)+(type===1?4:0)+(i<2?6:0)
 if(area!==3)y+=between(-16,16)
 const floor=y+[74,85,74,68,65,107,68,63,70][kind]
 const g=h.last={kind,tip:false,y,floor,half,style:between(0,area===0?5:2),offset:off,seed:between(1,99999)}
 h.goals.push(g)
 const reach=hoop?range(h,.82,g.y-parcels[type].ry):0
 const approach=min(hoop?596:547,max(hoop?round(reach+101):0,round(pace*(hoop?3.87:3.34))+between(-14,31)))
 h.entry=origin
 g.x=origin+approach
 // Wait for physical passage, with extra allowance for headwind drift.
 // Zero throw is the lower envelope of possible forward travel.
 h.end=g.x+g.half+LIP+max(0,-range(h,0,g.y-parcels[type].ry))
 h.exit=h.last.x
 terrain(h,prev)
 if(hoop){
  h.ring=makeGate(h,g,.82)
  if(!h.ring||!witness(h,g,true))return
 }
 if(!h.goals.every(a=>witness(h,a)))return
 return h
}
export function create(seed,level=0){
 const rand=random(seed),between=(a,b)=>Math.floor(a+rand()*(b-a+1))
 const area=level>>1,type=types[area],houses=[]
 const side=rand()>.5?1:-1,phase=between(0,5)
 const strength=[0,2,0,0,2,4,2,4][level]
 for(let i=0;i<N;i++){
  const dual=[3,7,11].includes(i),hoop=i===4||i===10
  const sky=[2,3,8,11].includes(i),moving=i===6||i===7
  let h
  for(let k=0;!h&&k<90;k++){
   h=sky||moving
    ?express(level,i,between,strength?side*strength:0,houses[houses.length-1],dual,sky)
    :build(level,i,between,strength?side*strength:0,houses[houses.length-1],hoop,(phase+i)%6,k)
  }
  if(!h)throw Error('Unplayable route '+[level,seed,i,side*strength])
  forecast(h)
  houses.push(h)
 }
 return {seed,level,area,type,houses,t:0,x:0,y:0,vy:0,v:houses[0].pace,drift:0,i:0,score:0,hits:0,perfect:0,
  combo:0,max:0,tips:0,tipCount:0,rings:0,fever:0,streak:0,bursts:0,held:false,aim:0,q:0,ball:null,falls:[],
  events:[],thrown:-2,done:false,finish:0,rate:1,acc:0,rest:0}
}
export function ready(s){return !s.ball&&!s.coast&&!!target(s)}
export function press(s){
 if(ready(s)&&!s.held){s.held=true;s.aim=0}
}
export function cancel(s){s.held=false;s.aim=s.q=0}
export function release(s){
 if(!s.held)return
 if(ready(s)){
  s.ball=launch(target(s),s.x,s.q);s.thrown=s.t;s.lastQ=s.q
  s.events.push({type:'drop',gift:s.type})
 }
 cancel(s)
}
function settle(s,g,why,dx){
 const h=target(s),hit=why==='in',perfect=hit&&abs(dx)<=(g.half-parcels[s.type].rx)*.42
 const ring=hit&&s.ball.ring,fever=s.fever>0
 h.docked=s.x
 h.shift=shiftAt(h,s.x)
 g.status=h.status=hit?'hit':'miss';g.when=h.when=s.t
 s.combo=hit?s.combo+1:0;s.max=max(s.combo,s.max)
 // Extra mileage pay on long forward throws. Only the distance still
 // ahead of the sleigh at catch counts, not its natural cruising speed.
 const distance=hit?min(75,max(0,Math.floor((g.x+(g.special?h.shift:0)-s.x-38)/26)*15)):0
 const fare=100+distance+min(max(0,s.combo-1),5)*10+(perfect?60:0)+(fever?65:0)
 const tip=hit&&g.tip?fare:0
 const points=hit?fare+tip+(ring?180:0):0
 if(hit){s.hits++;s.score+=points;if(perfect)s.perfect++;if(tip){s.tips+=tip;s.tipCount++}if(ring)s.rings++}
 if(fever)s.fever--
 else{
  s.streak=perfect?s.streak+1:0
  if(s.streak===3&&s.i<N-1){s.fever=min(3,N-1-s.i);s.streak=0;s.bursts++;s.events.push({type:'fever'})}
 }
 s.events.push({type:g.status,h:g,service:h.service,points,distance,perfect,tip,combo:s.combo,dx,why,ring,fever})
 s.i++;s.ball=null;cancel(s)
 const next=target(s)
 if(next){
  const duration=min(1.12,max(.57,(next.entry-s.x)/357))
  s.coast={from:s.x,duration,start:s.t}
 }
}
function world(s){
 const h=target(s)
 s.t+=DT;s.drift+=(h?.wind||0)*38*DT
 if(s.falls.length)s.falls=s.falls.filter(b=>{fly(b);return b.age-b.since<.31})
 if(!h){s.finish+=DT;if(s.finish>=1.35)s.done=true;return}
 if(s.coast){
  const {from,duration,start}=s.coast,u=min(1,(s.t-start)/duration)
  s.x=from+(h.entry-from)*(u-.54*Math.sin(2*Math.PI*u)/(2*Math.PI))
  if(u>=1){s.coast=null;s.v=h.pace}
  return
 }
 s.x+=h.pace*DT
 if(h.service&&!h.whistle&&s.x>=h.depart){
  h.whistle=true;s.events.push({type:'depart',service:h.service})
 }
 const b=s.ball
 if(b){
  if(round(b.age/DT)%3===0){b.trail.push([b.x,b.y]);if(b.trail.length>9)b.trail.shift()}
  const ring=b.ring,c=move(h,b)
  if(b.ring&&!ring){h.ring.when=s.t;s.events.push({type:'ring'})}
  if(c){
   if(c.kind!=='in'){
    s.events.push({type:'bump',x:b.x,y:b.y,kind:c.g.kind})
    b.since=b.age;b.vy=-abs(b.vy)*.42;b.vx=c.kind==='wall'?(c.dx>0?85:-85):b.vx*.24;b.spin=-6
    s.falls.push(b)
   }
   settle(s,c.g,c.kind,c.dx)
  }
 }else if(s.x>h.end){s.x=h.end;settle(s,h.last,'pass',0)}
}
function speed(v,held){return held?max(.34,v-.05):min(1,v+.055)}
export function travel(h,ticks){
 let v=1,sum=0
 for(let j=0;j<ticks;j++){v=speed(v,true);sum+=v}
 return Math.floor(sum+1e-8)*DT*h.pace
}
export function step(s){
 if(s.done)return
 if(s.held){
  s.q=power(++s.aim)
  if(s.aim%(2*HALF)===HALF)s.events.push({type:'peak'})
 }
 s.rate=speed(s.rate,s.held);s.acc+=s.rate
 if(s.acc>=1-1e-9){s.acc-=1;world(s)}
}
export function advance(s,elapsed){
 s.rest+=elapsed
 while(s.rest>=DT-1e-10){s.rest-=DT;step(s)}
}

// Plan once against a reference arc, not the player's current input. Each
// bank sweeps through the decision corridor and clears before departure.
const fronts={3:[0,1,3,4,5,6,9,10],5:[1,4,9,10],7:[0,1,3,4,5,6,9,10]}
function forecast(h){
 if(!fronts[h.level]?.includes(h.i))return
 const snow=h.level===5,fog=h.level===7,k=h.seed%5
 const arc=guide(h,0,h.ring?.82:.62+(k-2)*.045)
 const [x,y]=arc[Math.floor(arc.length*(snow?.72:fog?.68:.64))]
 const v=h.wind?(snow?64:54)*h.wind:[-157,0,163,-183,147][k]
 // Use distance travelled for phase, so a slow-mo hold also slows clouds.
 const peak=(snow?(h.ring?1.53:1.31):h.ring?.54:h.service?1.08:.91)+(h.seed%19)*.015
 h.cloud={x:max(snow?158:190,x+22),y:y+(fog?21:3),w:fog?95:snow?67:76,h:fog?61:54,
  v,peak,dy:v?(k-2)*18:-146}
}
export function bank(h,x){
 const b=h.cloud
 if(!b)return
 const age=(x-h.entry)/h.pace,t=age-b.peak
 const alpha=min(1,max(0,(1.36-abs(t))*3),max(0,age*5+1))
 if(!alpha)return
 return {x:b.x+t*b.v,y:b.y+t*b.dy+7*Math.sin(3*t),w:b.w,h:b.h,alpha}
}
export function prediction(h,x,q,t,info){
 const dots=guide(h,x,q),cloud=bank(h,x)
 if(info)info.length=dots.length
 if(cloud&&cloud.alpha>.55){
  // Thin edges soften the continuation before the dense core cuts it.
  let edge=Infinity
  for(let i=0;i<dots.length;i++){
   const [u,v]=dots[i]
   if(u-x<=(h.level===5?77:86))continue
   const d=((u-x-cloud.x)/cloud.w)**2+((v-cloud.y)/cloud.h)**2
   if(d<.94){dots.length=i+1;break}
   if(info&&d<edge){edge=d;info.edge=i}
  }
  if(info&&edge<1.5&&dots.length===info.length)info.veil=(1.5-edge)/.56
 }
 return dots
}
