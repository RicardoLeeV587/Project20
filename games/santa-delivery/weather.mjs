// Deterministic scenery. Never consume a route generator draw, or change flight.
import {random,bank} from './route.mjs'
const {abs,sin,cos,PI,min,max,floor}=Math
const clamp=x=>max(0,min(x,1))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const wrap=(x,w)=>((x%w)+w)%w
const hash=(seed,index)=>Math.imul((seed^Math.imul(index+1,0x9e3779b9))>>>0,0x85ebca6b)>>>0

// A sign describes one turn, relative to travel. A reflected canvas
// reverses the entire gesture in a headwind, not alternate curls.
const motifs=[
 [[.30,'+'],[.50,'-'],[.60,'++'],[.75,'+-'],[.85,'+-+'],[1,'']],
 [[.40,'+'],[.65,'++'],[.80,'-'],[.90,'+-'],[1,'']],
 [[.45,'+'],[.80,'++'],[.95,'+++'],[1,'']]
]
export function breeze(seed,lane,cycle,strong){
 const randomLane=random(hash(seed,lane)),rng=random(hash(hash(seed,lane),cycle))
 const sizeRoll=(randomLane()+.27182818*cycle)%1
 const size=lane===0?(strong||sizeRoll<.44?2:1):lane===1&&strong?1:
  sizeRoll<(strong?.46:.68)?0:1
 const roll=(randomLane()+cycle*.618034)%1
 const turns=motifs[size].find(([p])=>roll<p)[1]
 const scale=rng(),r=[16,31,55][size]+[11,18,29][size]*scale
 const gap=[5,9,15][size]+[3,5,7][size]*scale
 const pens=size===0?(rng()<.6?2:3):size===1?3:rng()<.52?3:4
 const duration=([.96,1.52,2.33][size]+rng()*[.64,.84,1.13][size])*(strong?.89:1)
 const length=[140,251,411][size]+[64,111,186][size]*rng()
 return {size,r,gap,pens,turns,duration,length,seed:hash(lane+seed,cycle)}
}

// Sample a continuous sweep. The last loop tightens to a comma. Earlier
// turns open out into the next. The joins share a horizontal tangent.
export function windPath(m){
 const rng=random(m.seed),spine=[],n=m.turns.length
 const add=(x,y)=>spine.push({x,y})
 const run=(x,y,w,h,bow)=>{
  for(let i=1,k=Math.ceil(w/5);i<=k;i++){
   const t=i/k
   add(x+w*t,y+h*smooth(t)+bow*sin(PI*t)**2)
  }
 }
 add(0,0)
 const lead=n?m.length*(n===1?.66:n===2?.42:.31):m.length
 run(0,0,lead,(rng()-.55)*m.r*1.46,m.r*(rng()<.4?-1:1)*(.18+rng()*.42))
 for(let i=0;i<n;i++){
  const dir=m.turns[i]==='+'?1:-1,last=i===n-1
  const radius=m.r*(1-i*.135)*(.85+rng()*.26)
  const start=spine[spine.length-1],sweep=last?1.14+rng()*.15:1
  // Loop in local coordinates. Use a smooth ease on radial contraction
  // so the tangent stays continuous when it leaves the straight segment.
  const steps=60+12*m.size
  for(let k=1;k<=steps;k++){
   const t=k/steps,a=t*PI*2*sweep
   const r=radius*(1-(last?.78:.22)*smooth(t))
   add(start.x+sin(a)*r+radius*t*(last?.15:1.14),start.y+dir*(radius-cos(a)*r))
  }
  if(!last){
   const end=spine[spine.length-1]
   const span=max(radius*1.32,(m.length-lead)/(n-1)-radius*1.14)
   run(end.x,end.y,span,-dir*radius*(.22+rng()*.48),radius*(rng()-.5)*.33)
  }
 }
 let distance=0
 for(let i=0;i<spine.length;i++){
  const a=spine[max(0,i-1)],b=spine[min(i+1,spine.length-1)],p=spine[i]
  const l=Math.hypot(b.x-a.x,b.y-a.y)||1
  p.nx=(a.y-b.y)/l;p.ny=(b.x-a.x)/l
  distance+=Math.hypot(p.x-a.x,p.y-a.y);p.d=distance
 }
 // Arc length parametrisation keeps the tips moving through tight turns.
 // Bound the offset by local curvature, avoiding cusps at the inner lip.
 for(let i=0;i<spine.length;i++){
  const a=spine[max(0,i-2)],b=spine[min(i+2,spine.length-1)],p=spine[i]
  const bend=Math.hypot(b.nx-a.nx,b.ny-a.ny)
  p.d/=distance
  p.space=min(m.gap,.36*Math.hypot(b.x-a.x,b.y-a.y)/max(.001,bend))
 }
 return spine
}

const banks=new WeakMap()
function gusts(s,strong){
 if(!banks.has(s))banks.set(s,[])
 const lanes=banks.get(s)
 const count=strong?7:4
 for(let i=0;i<count;i++){
  let m=lanes[i]
  while(!m||s.t>=m.start+m.duration){
   const cycle=m?m.cycle+1:0
   const spec=breeze(s.seed,i,cycle,strong)
   const rng=random(spec.seed)
   const start=m?m.start+m.duration:-spec.duration*((.27+i*.417+random(s.seed+i*79)()*.13)%1)
   m=lanes[i]={...spec,start,cycle,spine:windPath(spec),
    drift:(strong?142:71)+rng()*81,roll:(rng()-.5)*.33,
    dx:rng()-.5,dy:rng()-.5}
  }
 }
 return lanes
}

const slots=[[.68,.17],[.28,.64],[.22,.33],[.77,.55],[.92,.36],[.55,.78],[.43,.46]]
export function windLines(c,s,wind,W,H,X,Y){
 if(!wind)return
 const strong=abs(wind)===4,storm=s.level===5,dir=Math.sign(wind)
 const lanes=gusts(s,strong)
 const span=min(H,Y+438)
 for(let i=0;i<lanes.length;i++){
  const m=lanes[i],u=(s.t-m.start)/m.duration
  const big=m.size===2
  const [sx,sy]=slots[i]
  const length=m.length,scale=min(1,W/(big?1230:1030))
  const x=(sx+m.dx*(big?.33:.27))*W+dir*(u-.5)*m.drift*scale
  // On narrow screens the wind readout wraps onto a second line.
  const ceiling=i===0?(W<1090?210:146):0
  const y=max(ceiling,(sy+(big?.036:0)+m.dy*(big?.12:.148))*span)+sin(u*PI*2+i)*11
  // Protect Santa and the start of the arc. The trail sits behind the
  // recipients, parcels and interface even in a blizzard.
  const quiet=smooth((abs(x-X)-.22*length*scale)/220)
  const safe=1-.77*(1-quiet)*(1-smooth((y-Y)/115))
  const opacity=safe*smooth(u*6)*smooth((1-u)*4.6)*(strong?.83:.72)
  if(opacity<.01)continue
  c.save()
  c.translate(x,y);c.scale(scale*dir,scale);c.rotate(m.roll)
  c.translate(-length*.45,-m.r*.45)
  const head=u*(big?1.6:1.48),tail=max(0,1-(1-u)*(big?2.6:2.18))
  const offsets=[0,1,-1,2]
  for(let j=0;j<m.pens;j++){
   const end=min(1-j*.048,head-j*.039),begin=tail+j*.032
   if(end<=begin)continue
   const weight=[1,.66,.43,.30][j]
   const half=[1.02,1.25,1.49][m.size]*(j?.7:1)
   c.fillStyle=j?'#b8e5ff':'#effcff'
   c.globalAlpha=opacity*weight
   c.beginPath()
   // Taper both ends along the curve rather than across its bounding box.
   for(const side of [1,-1]){
    for(let k=0;k<m.spine.length;k++){
     const p=m.spine[side>0?k:m.spine.length-1-k]
     if(p.d<begin||p.d>end)continue
     const width=half*(.12+.88*smooth((p.d-begin)*7)*smooth((end-p.d)*13))
     const shift=side*width+offsets[j]*p.space*(.97+.045*sin(p.d*10+u*4))
     c.lineTo(p.x+shift*p.nx,p.y+shift*p.ny)
    }
   }
   c.fill('nonzero')
  }
  // Snow clings to the outer edge of the current instead of crossing it.
  if(storm||big){
   c.fillStyle='#f3fbff'
   for(let j=0;j<(storm?18:5);j++){
    const f=(j*.618+u*.48)%1
    if(f<tail||f>head)continue
    const p=m.spine[floor(f*(m.spine.length-1))]
    const side=(j%2?1:-1)*p.space*(2+.75*sin(3*j+u*7))
    c.globalAlpha=opacity*.82*sin(PI*f)
    c.beginPath();c.arc(p.x+p.nx*side,p.y+p.ny*side,1+j%4*.43,0,2*PI);c.fill()
   }
  }
  c.restore()
 }
}

// Source rectangles in the local cloud atlas. The centre of a dense
// sprite corresponds to the same ellipse used by the forecast.
function volume(type,variant,dense=false){
 return dense?[4+352*variant,820+194*[0,4,5].indexOf(type),344,186]:
  [4+280*variant,4+136*type,272,128]
}

// Relative profile, centre, width, height, opacity and wind transport.
// Thin foreground wisps veil the ribbon but never erase its continuation.
const clusters={
 3:[[1,.12,.19,493,111,.52,17],[0,.48,.27,355,175,.60,-25],
    [2,.79,.13,310,112,.51,30],[0,.93,.48,370,189,.48,-33],
    [2,.19,.67,267,119,.47,32],[1,.58,.75,563,118,.32,14],
    [2,.36,.59,245,88,.29,-39],[1,.82,.91,413,94,.29,-13]],
 5:[[3,.13,.16,530,151,.49,37],[4,.53,.32,487,163,.48,56],
    [3,.86,.19,437,124,.45,85],[2,.72,.66,258,88,.33,83],
    [4,.28,.82,644,135,.54,69],[3,.85,.86,542,156,.34,98]],
 7:[[1,.19,.16,536,107,.42,22],[2,.62,.22,341,102,.42,47],
    [5,.87,.44,520,160,.49,55],[3,.32,.52,379,95,.32,86],
    [5,.12,.85,695,202,.55,62],[5,.62,.94,602,158,.47,46],
    [1,.49,.72,489,124,.37,61]]
}
function draw(c,atlas,image,x,y,w,h,opacity,flip){
 c.save();c.globalAlpha=opacity;c.translate(x,y)
 if(flip)c.scale(-1,1)
 c.drawImage(atlas,...image,-w/2,-h/2,w,h)
 c.restore()
}
export function cloudGroups(c,atlas,s,W,Y,front){
 const rows=clusters[s.level]
 if(!rows)return
 const wind=s.houses[0].wind,scale=min(1.16,max(.69,W/1520))
 const height=Y+(s.level===7?338:254)
 for(let i=0;i<rows.length;i++){
  const [type,sx,sy,width,h,alpha,speed]=rows[i]
  if(front!==(i===rows.length-1))continue
  const rng=random(hash(s.seed,i+51)),v=floor(3*rng())
  const w=width*scale,flip=wind?wind<0:rng()>.5
  const speedX=speed*(Math.sign(wind)||1)
  const drift=s.t*speedX
  const x0=W*(sx+(rng()-.5)*.092)+drift
  const y=height*sy+sin(s.t*.32+i)*13+(rng()-.5)*34
  // Draw periodic neighbours. Enter and leave without a seam on rotation.
  const span=W+w*.26
  for(let x=wrap(x0,span)-span;x<W+w*.7;x+=span){
   if(x< -w*.7)continue
   draw(c,atlas,volume(type,v),x,y,w,h*scale,alpha,flip)
   if(type!==2){
    const dir=flip?-1:1,phase=s.t*.48+i*1.74
    draw(c,atlas,volume(2,(v+1)%3),x-dir*w*(.44+.06*sin(phase)),y+h*.17+8*cos(phase),
     w*.53,h*scale*.51,alpha*.67,!flip)
    draw(c,atlas,volume(type,(v+2)%3),x+dir*w*.31,y+h*scale*.14+7*sin(phase),
     w*.57,h*scale*.59,alpha*.62,!flip)
   }
  }
 }
}

export function frontCloud(c,atlas,s,h,X,Y){
 const b=bank(h,s.x)
 if(!b)return
 const type=[0,0,4,5][h.area],v=h.seed%3,mirror=h.wind?h.wind<0:h.seed%2===0
 const x=X+b.x,y=Y+b.y,side=mirror?-1:1,t=s.t*.72+v
 // Different wispy satellites surround a single, legible solid cloud.
 draw(c,atlas,volume(1,v),x+side*b.w*.31,y+b.h*.27,4.25*b.w,1.65*b.h,b.alpha*.45,mirror)
 draw(c,atlas,volume(2,v),x-side*b.w*(1.25+.16*sin(t)),y+cos(t)*12,1.82*b.w,b.h*1.38,b.alpha*.54,mirror)
 draw(c,atlas,volume(type,v,true),x,y,b.w*3.14,b.h*3.12,b.alpha*.96,mirror)
 draw(c,atlas,volume(type,(v+1)%3),x+side*b.w*.56,y+b.h*.14+sin(t)*6,b.w*2.1,b.h*1.58,b.alpha*.49,!mirror)
}
