const {cos,sin,atan2,hypot}=Math
const angle=(b,e)=>atan2(e.y-b.y,e.x-b.x)
export function orbit(g,j,paper){
 const u=g.t*(paper?-1.74:2.28)+j*2.4+(paper?1:0)
 return {x:g.x+cos(u)*(paper?43:35),y:g.y-13+sin(u)*19+4*sin(u*2),a:u+.9}
}
export function launch(g,k,l,target){
 const paper=k===24,main=!g.hand&&!paper,lv=g.levels
 const used=new Set(),n=l+(paper?lv[101]:lv[13])+(main&&g.has(1)?1:0)
 const extra=!paper&&lv[35]&&g.random()<lv[35]*.12
 for(let j=0;j<n*(extra?2:1);j++){
  const e=g.nearest(g,280,used)||target
  used.add(e)
  const p=orbit(g,j%2,paper),turn=(g.serial++%2?1:-1),a=angle(p,e)
  const power=paper?14+l*4:(14+(l-1)*2.4+(main&&g.has(0)?5:0))*(main&&g.has(2)&&j%n===n-1?2:1)
  g.bolts.push({...p,kind:k,target:e,turn,a:a+turn*(paper?1.28:.75),age:0,wait:(main?.17:0)+j*.041,
   d:paper?2.4:1.23,hit:new Set(),left:1+l+lv[12],dmg:power,trail:[],seek:lv[34]?2:0})
 }
 if(main){g.lastCast=g.t;g.castDir=angle(g,target)}
 g.sound(paper?'paper':'sword')
}
export function fly(g,b,dt){
 if((b.wait-=dt)>0)return true
 const paper=b.kind===24
 b.age+=dt
 if(b.target?.hp<=0)b.target=null
 if(!b.target)b.target=g.nearest(b,paper?360:165,b.hit)
 const e=b.target
 if(b.age<.085){
  b.x-=cos(b.a)*dt*76;b.y-=sin(b.a)*dt*76
  return true
 }
 const speed=paper?1:1+.18*g.levels[33]
 const ramp=Math.min(1,(b.age-.06)*4.8)
 const d=e?hypot(e.x-b.x,e.y-b.y):500
 if(e){
  const curl=paper?b.turn*(b.age<.43?1.17:Math.max(0,1.08-b.age)*.92)*cos(3*b.age):0
  const delta=angle(b,e)+curl-b.a
  const angularSpeed=(paper?3.4+6*b.age:12+4*ramp)*speed
  const cap=dt*angularSpeed
  b.a+=Math.max(-cap,Math.min(cap,atan2(sin(delta),cos(delta))))
  if(d<33||b.d<.43)b.a=angle(b,e)
 }
 b.trail.push({x:b.x,y:b.y})
 if(b.trail.length>(paper?11:7))b.trail.shift()
 const v=dt*speed*(paper?145+Math.min(1,b.age)*135:245+255*ramp)
 b.x+=cos(b.a)*v;b.y+=sin(b.a)*v
 if(paper){
  if(e&&hypot(e.x-b.x,e.y-b.y)<e.r+9){
   const mark=g.labels.find(m=>m.e===e)
   const cap=g.levels[82]?5:3
   e.ink=g.t+1.68
   if(mark){
    mark.layers=Math.min(cap,mark.layers+1)
    if(mark.layers===cap)mark.life=Math.min(.18,mark.life)
   }else g.labels.push({e,x:e.x,y:e.y,layers:1,life:1.34,dmg:b.dmg})
   return false
  }
 }else for(const u of g.mobs){
  if(u.hp<=0||b.hit.has(u)||(u.x-b.x)**2+(u.y-b.y)**2>(u.r+6)**2)continue
  g.hit(u,b.dmg,45,g,'桃木飞剑',true);b.hit.add(u);b.dmg=Math.max(b.floor??(b.floor=b.dmg*.43),b.dmg*.78)
  if(g.evo[0]){
   const next=g.nearest(u,108*g.area,b.hit)
   if(next)g.arc(u,next,14,'天雷剑阵')
   else if(u.hp>0)g.arc({x:u.x-20,y:u.y-125},u,12,'天雷剑阵')
  }
  if(u.hp<=0&&b.seek>0){b.seek--;b.left++;b.d+=.26}
  if(!--b.left)return false
  b.target=g.nearest(b,190,b.hit)
 }
 return (b.d-=dt)>0
}
export function detonate(g,b,dt){
 if(b.e.hp>0){b.x=b.e.x;b.y=b.e.y}
 else if(g.levels[85]&&!b.pass&&!b.burst){
  const next=g.nearest(b,118)
  if(next){b.e=next;b.pass=true;b.life=.66;b.layers=1;next.ink=g.t+.66;return true}
 }
 if((b.life-=dt)>0&&b.e.hp>0)return true
 const r=(37+6*b.layers)*g.area
 b.e.ink=0
 if(g.levels[83]&&b.layers>=(g.levels[82]?5:3)&&!(b.e.resist>g.t)){
  b.e.bound=g.t+(b.e.k>=9?.28:1.08);b.e.resist=g.t+3
 }
 g.blast(b,r,b.dmg*b.layers*(g.levels[82]?1+.09*b.layers:1)*(b.burst?1.6:1),'#ff7146',36,'朱砂符')
 g.sound('burst');return false
}
