import {titles,blades,colors,hands,special,limits,shields,deal,isArt,isInstant,isWeapon,isForm,isTrait} from './build.mjs'
const {sin,cos,atan2,hypot,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
const aim=(o,e)=>atan2(e.y-o.y,e.x-o.x)
const gap=(o,e)=>hypot(e.x-o.x,e.y-o.y)
const clip=(x,r)=>Math.max(-r,Math.min(r,x))
// The same phase and path drive the held blade, ink wake and swept collision.
const clamp01=x=>Math.max(0,Math.min(1,x))
export const sweepPhase=s=>{
 const p=clamp01((s.p-s.wind)/s.active)
 return p*p*(3-2*p)
}
export const cutAngle=(s,p=sweepPhase(s))=>s.a+(s.stab||s.chop?0:s.dir*(p-.5)*s.angle)
const chains=[[0,1,2],[0,1],[2],[0,1,3,2],[0,1,2,4],[0,1,2]]
export function move(g){
 const form=g.form,seq=chains[form],draw=form===5&&g.quick>g.t
 const idx=draw?2:seq[g.comboStep%seq.length],k=g.hand
 const heavy=idx===2||idx===4,stab=heavy&&(k===1||k===4),chop=heavy&&(k===2||k===3)
 const fast=!heavy&&g.levels[69],surge=g.follow>g.t
 const factor=idx===4?.62:heavy?(form===2?1.85:draw?1.47:1):idx===3?.68:idx===0?.85:1
 const span=heavy?(stab?32:k===6?300:k===3?168:k===5?160:90):g.sector+(idx===0?15:idx===3?-25:0)+g.levels[68]*22
 const distance=g.range+(heavy?([0,60,14,18,55,24,13][k]+g.levels[72]*18):idx===0?-5:5)
 const tempo=g.cadence*(heavy?(form===2?1.58:idx===4?1.39:1.12):(.89-.08*fast))*(g.rebound?.76:1)
 return {idx,heavy,stab,chop,draw,boost:surge,r:distance,angle:Math.min(328,span)*PI/180,dir:idx===1||idx===4?-1:1,
  factor,tempo,length:Math.min(heavy?(form===2?.72:.48):.355,tempo*.97),wind:heavy?(form===2?.46:.32):.22,
  active:heavy?.34:.45,p:0,hold:0}
}
export class Combat {
 init(hand){
  Object.assign(this,{hand,rack:[hand],guard:[],flow:[],dashCD:0,dashLeft:0,perfect:false,
   dir:1.57,heading:1.57,look:1.57,run:0,comboStep:0,nextCut:0,strike:null,follow:0,
   lucky:false,fervor:0,blockNext:0,recorded:{},
   form:0,quick:-10,charge:0,rebound:false,offered:false,refused:new Map(),stand:0,blockAt:-1,aimTime:0,
   flightRank:1,escort:false,lastDash:-10,lastRing:-10,lastCast:-10,serial:0})
  if(hand){this.levels[0]=0;this.gear=[]}
 }
 get aux(){return this.gear.length-(this.hand===0?1:0)}
 has(i){return this.levels[special(this.hand,i)]>0}
 get range(){return blades[this.hand][2]+16*this.levels[26]+(this.hand===6&&this.has(1)?32:0)}
 get sector(){return Math.min(285,blades[this.hand][3]+25*this.levels[27])}
 get haste(){return (1-.11*this.levels[9])}
 get cadence(){return this.hand?blades[this.hand][1]*(1-.11*this.levels[25])*(this.fervor>this.t?.85:1):.64*this.haste*(this.has(3)?.85:1)}
 get power(){return blades[this.hand][0]*(1+.043*(this.lv-1))*(this.hand===1&&this.has(0)?1.25:1)}
 get shield(){return this.guard.reduce((s,v)=>s+v.hp*(v.exp-this.t),0)}
 get stacks(){
  if(!this.hand||!this.levels[30])return 0
  return Math.min(4,Math.floor(this.flow.reduce((n,v)=>n+v.value,0)/75))
 }
 get crit(){return .06+.11*this.levels[11]}
 addGuard(h,cap){
  const hp=Math.min(h,cap-this.shield)
  if(hp>0)this.guard.push({hp,exp:this.t+1})
 }
 #equip(h){
  if(!this.rack.includes(h)){
   this.rack.push(h)
   // One catch-up trait for a genuinely late acquisition, never on recovery.
   if(this.lv>=13)this.levels[special(h,0)]=1
  }
  this.charge=0;this.quick=0;this.rebound=false
  if(this.gear.includes(0))this.flightRank=this.levels[0]
  this.hand=h;this.strike=null;this.follow=0;this.nextCut=this.t;this.comboStep=0
  this.flow.length=0;this.fervor=0
  if(!h){
   this.levels[0]=this.flightRank
   if(!this.gear.includes(0))this.gear.unshift(0)
   this.checkPair(0)
  }else if(!this.escort||this.gear.length>3){
   this.gear=this.gear.filter(k=>k!==0);this.levels[0]=0
  }
  this.bolts.length=0;this.cd[0]=0
  this.announce('换兵 · '+hands[h]);this.sound('evolve')
 }
 roll(){
  this.rolls=1
  this.cards=deal(this,false)
 }
 refuse(except){
  for(const {k} of this.cards)if(k!==except&&isWeapon(k))this.refused.set(k,this.lv)
 }
 reroll(){
  if(!this.cards||this.rolls<=0)return
  this.refuse()
  this.rolls=0;this.cards=deal(this,true);this.sound('bell')
 }
 checkPair(k){
  const j=k>>1
  if(k>=8||this.evo[j]||!this.gear.includes(k^1)||this.levels[k]+this.levels[k^1]<5)return
  this.evo[j]=true;this.announce('合契 · '+this.recipes[j],3)
  this.effect('gong',this.x,this.y,1.1,'#ffd36d',220)
  this.sound('evolve');this.shake=5
 }
 choose(i,recall){
  const card=this.cards?.[i]
  if(!card)return false
  const {k,l}=card
  if(k===100&&(!this.rack.includes(recall)||recall===this.hand))return false
  this.refuse(k);this.cards=null
  if(isWeapon(k))this.#equip(k===100?recall:k-93)
  else if(isForm(k)){
   if(this.form)this.levels[75+this.form]=0
   this.form=k-75;this.levels[k]=1;this.comboStep=this.charge=0;this.strike=null;this.rebound=false
   this.announce('习得 · '+titles[k]);this.sound('evolve')
  }else if(!isInstant(k)){
   if(!l&&!isTrait(k))(isArt(k)?this.gear:this.perks).push(k)
   this.levels[k]++
   if(k===0){
    if(this.hand)this.escort=true
    this.flightRank=this.levels[0]=Math.max(this.flightRank,this.levels[0])
   }
  }
  if(k===103){this.max+=8;this.heal(8)}
  if(k===17){this.max+=25;this.hp+=25}
  if(k===20)this.heal(35)
  if(k===21){this.gather();this.boost+=.04}
  if(k===23)this.inv=Math.max(0,this.inv)+6
  if(k===22){this.gong=0;this.ring();this.gong=0}
  if(isArt(k)){this.cd[k]=0;this.checkPair(k)}
  this.inv=Math.max(.65,this.inv)
 }
 dash(x=0,y=0){
  if(this.cards||this.dead||this.won||this.dashCD>0)return
  this.dashAngle=hypot(x,y)>.1?atan2(y,x):this.dir
  this.lastDash=this.t;this.dashLeft=.18;this.dashCD=3-.45*this.levels[36]
  this.strike=null;this.aimTime=0;this.quick=this.t+.8;this.perfect=false;this.nextCut=this.t+.18
  if(this.hand===6)this.follow=this.t+.8
  this.sound('wind')
 }
 defend(dmg,o){
  if(this.levels[86]&&o?.ink>this.t)dmg=Math.ceil(dmg*.76)
  if(this.t-this.lastDash<.16){
   if(!this.perfect){
    this.perfect=true;this.flow.push({value:150,exp:this.t+2})
    this.dashCD=Math.max(0,this.dashCD-.65-.8*this.levels[39])
    this.effect('gong',this.x,this.y,.35,'#ffedaa',80)
    this.effect('text',this.x,this.y-43,.65,'#ffde83',17,0,0,'妙闪')
    this.sound('parry');this.perfectAt=this.t
    if(this.levels[37]){this.lucky=true;this.addGuard(14,25)}
    if(this.hand&&this.levels[31]&&o&&cos(aim(this,o)-this.dashAngle)>.1)
     this.blast(this,110,55,'#ffa93e',260,'弹反')
   }
   return 0
  }
  if(this.inv>0)return 0
  if(this.stacks>=3&&this.random()<(this.stacks===4?.25:.15)){
   this.inv=.38;this.effect('text',this.x,this.y-35,.46,'#92ffd8',14,0,0,'游身');return 0
  }
  if(this.hand&&o&&this.levels[31]&&this.t>=this.blockNext&&cos(aim(this,o)-this.look)>.15&&(!this.strike||!sweepPhase(this.strike)||sweepPhase(this.strike)===1)){
   this.blockAt=this.t;this.blockNext=this.t+1.45
   dmg=Math.ceil(dmg*(.75-.15*this.levels[31]))
   this.effect('text',this.x,this.y-40,.52,'#ffc14c',15,0,0,'格挡')
   this.sound('parry')
   if(this.levels[32])this.blast(this,95,42,'#fdcf79',330,'反震')
  }
  for(const v of this.guard){
   const life=v.exp-this.t
   if(life<=0)continue
   const cost=Math.min(v.hp*life,dmg)
   dmg-=cost;v.hp-=cost/life
  }
  if(dmg<.01){this.inv=.26;this.sound('parry');return 0}
  return Math.ceil(dmg)
 }
 step(dt,mx,my,xMax,yMax){
  while(this.guard[0]?.exp<=this.t)this.guard.shift()
  while(this.flow[0]?.exp<=this.t)this.flow.shift()
  this.dashCD=Math.max(0,this.dashCD-dt*(this.stacks>=2?1.22:1))
  const mag=Math.min(1,hypot(mx,my))
  if(mag>.02)this.dir=atan2(my,mx)
  let a=this.dir,dist=this.speed*mag*dt*(this.stacks>=2?1.1:this.stacks?1.05:1)
  if(this.dashLeft>0){
   a=this.dir=this.dashAngle
   const p=this.dashLeft/.18
   this.dashLeft=Math.max(0,this.dashLeft-dt)
   dist=95*(p*p-(this.dashLeft/.18)**2)
   if(this.dashLeft>.04)this.effect('echo',this.x,this.y,.21,'#89eed8',0,a,this.walk)
  }
  const ox=this.x,oy=this.y
  this.x=clip(this.x+dist*cos(a),xMax);this.y=clip(this.y+dist*sin(a),yMax)
  const walked=hypot(this.x-ox,this.y-oy)
  const pace=this.dashLeft>0?0:Math.min(1,walked/(dt*this.speed))
  this.stand+=(this.run-pace-this.stand)*Math.min(1,dt*12)
  this.run+=(pace-this.run)*Math.min(1,dt*21)
  if(!this.dashLeft)this.walk+=walked*2*PI/58
  this.heading+=wrap(a-this.heading)*Math.min(1,dt*15)
  const look=this.strike?this.strike.a:this.t-this.lastCast<.32?this.castDir:this.t<this.aimTime?this.aim:a
  this.look+=wrap(look-this.look)*Math.min(1,dt*27)
  if(Math.abs(cos(this.look))>.23)this.face=Math.sign(cos(this.look))
 }
 bestArc(m){
  const targets=[]
  for(const e of this.mobs)if(e.hp>0&&gap(e,this)<m.r+e.r)targets.push(e)
  let a,best=-1
  for(const e of targets){
   const b=aim(this,e)
   let score=1.25-gap(this,e)/m.r+.42*cos(b-this.look)
   if(m.heavy)score+=(e.k>=10?30:e.k===9?14:Math.min(3,e.hp/85))
   for(const u of targets)if(Math.abs(wrap(aim(this,u)-b))<=m.angle/2)score+=u.k>=9?2:1
   if(score>best){best=score;a=b}
  }
  return a
 }
 swing(dt){
  if(!this.hand||this.dashLeft>0)return
  if(!this.strike&&this.nextCut<=this.t){
   if(this.t-this.previousCut>1.3){this.comboStep=0;this.charge=0;this.rebound=false}
   const m=move(this),a=this.bestArc(m)
   if(a===undefined){this.nextCut=this.t+.038;return}
   this.aim=a;this.aimTime=this.t+m.tempo+.13
   this.comboStep=m.draw?0:this.comboStep+1
   this.rebound=m.heavy&&this.levels[73]>0
   this.strike={...m,a,touched:new Set(),stored:this.charge}
   if(m.heavy)this.charge=0
   this.quick=this.follow=0;this.previousCut=this.t;this.nextCut=this.t+m.tempo
  }
  const s=this.strike
  if(!s)return
  if(s.hold>0){s.hold-=dt;return}
  const old=sweepPhase(s)
  s.p+=dt/s.length
  const now=sweepPhase(s)
  if(old<1&&now>0){
   if(!old){
    this.sound(s.stab?'stab':s.heavy?'heavy':s.dir<0?'return':'cut')
    if(this.hand===3||this.hand===5)
     this.waves.push({x:this.x,y:this.y,a:s.a,angle:s.angle,r:30,max:s.r+55,life:0,hit:new Set(),kind:this.hand,back:false,power:this.power*s.factor,returning:s.heavy&&this.hand===5&&this.has(3)})
   }
   for(const e of this.mobs){
    if(e.hp<=0||s.touched.has(e))continue
    const d=gap(this,e)
    if(d>s.r+e.r)continue
    const offset=wrap(aim(this,e)-s.a)
    const tol=Math.asin(Math.min(1,e.r/Math.max(1,d)))
    if(s.stab||s.chop){
     if(Math.abs(offset)>s.angle*.5+tol||d>e.r+s.r*now)continue
    }else{
     const p=offset*s.dir/s.angle+.5
     if(p<old-tol/s.angle||p>now+tol/s.angle)continue
    }
    const first=!s.touched.size
    s.touched.add(e)
    const k=this.hand
    let amount=this.power*s.factor
    if(s.heavy){
     amount*=([0,2.1,2.02,1.7,2.12,1.76,1.6][k]+.45*this.levels[28])*(1+s.stored)
     if(e.k>=9)amount*=1+.26*this.levels[71]
     if(this.levels[75]&&this.random()<.24*this.levels[75])this.lucky=true
    }else if(this.form===1)amount*=1.23+.13*this.levels[28]
    if(k===1&&d<54&&this.has(2))amount*=1.4
    if(s.boost)amount*=this.has(2)?2.8:1.4
    const force=k===6?(this.has(0)?390:250):s.heavy?157:80
    const applied=this.hit(e,amount,force,this,hands[k],true)
    if(!applied)continue
    if(s.heavy&&e.k<9)e.stagger=this.t+.14
    if(s.heavy&&this.levels[84])for(const b of this.labels)if(b.e===e){b.life=0;b.burst=true}
    if(!s.heavy&&this.levels[70])this.charge=Math.min(.48,this.charge+.045*this.levels[70])
    if(!s.heavy&&this.levels[74])this.addGuard(applied*.023*this.levels[74],this.max*.18)
    if(first){
     s.hold=s.heavy?.043:.013;this.impactDir=s.a;this.impactAt=this.t
     this.shake=Math.max(this.shake,s.heavy?3.5:1.2)
     this.sound(['','impact','thunder','fire','ice','water','wind'][k])
     if(this.levels[38])this.fervor=this.t+2
     if(s.heavy&&k===1){
      if(this.has(1))this.blast(this,s.r+12,39,colors[k],115,'连山')
      if(this.has(3))this.heal(2)
     }
     if(k===6&&s.heavy&&this.has(3))this.field(6,e.x,e.y,96,1.2)
     if(k===5){
      const h=(this.has(0)?2:1)*(this.has(1)&&this.hp<this.max/2?2:1)
      if(this.has(2))this.addGuard(6*Math.max(0,this.hp+h-this.max),24)
      this.heal(h)
     }
    }
    if(this.levels[30])this.flow.push({value:applied,exp:this.t+2})
    const lv=this.levels[29]
    if(lv)this.addGuard(applied*shields[lv],limits[lv]*this.max)
    if(k===2&&(first||this.has(2)&&e.lastCrit)){
     e.charge=Math.min((e.charge||0)+1,this.has(3)?6:3)
     const n=first?1+Number(this.has(0)):1
     for(let i=0;i<n;i++){
      const m=e.hp>0?e:this.nearest(e,140)
      if(!m)break
      this.arc({x:m.x+27-i*53,y:m.y-174},m,17+4*e.charge,'惊雷')
      const other=this.has(1)&&this.nearest(m,120,new Set([m]))
      if(other)this.arc(m,other,18,'惊雷')
     }
    }
    if(k===4&&e.hp>0){
     if(e.shattered===this.t){
      if(this.has(2))this.blast(e,87,56,colors[k],70,'碎玉')
      if(this.has(3))for(const u of this.mobs)if(u!==e&&gap(u,e)<105)u.cold=1
     }else if(!(e.thaw>this.t)){
      e.cold=(e.cold||0)+1
      if(e.cold>=(this.has(0)?1:2)+(e.k>=10?1:0)){
       e.cold=0;e.frozen=this.t+(e.k>=10?.34:1.1)+(this.has(1)?(e.k>=10?.12:.6):0)
       e.thaw=this.t+(e.k>=10?3.2:.85)
      }
     }
    }
   }
  }
  if(s.p>=1)this.strike=null
 }
 wavesTick(dt){
  for(const w of this.waves){
   w.life+=dt;w.r+=(w.back?-1:1)*450*dt
   for(const e of this.mobs){
    if(e.hp<=0||w.hit.has(e)||Math.abs(gap(e,w)-w.r)>e.r+9||Math.abs(wrap(aim(w,e)-w.a))>w.angle/2)continue
    w.hit.add(e);this.hit(e,w.power*.4,27,w,w.kind===3?'火浪':'水刃')
    if(w.kind===3&&e.hp>0){
     const same=this.hand===3
     e.burn=this.t+(same&&this.has(0)?3:2)
     e.layers=same&&this.has(1)?Math.min(3,(e.layers||0)+1):1
     e.burst=same&&this.has(2)
     if(same&&this.has(3)){
      const u=this.nearest(e,98,w.hit)
      if(u){u.burn=e.burn;u.layers=1}
     }
    }
   }
   if(w.r>=w.max&&w.returning){w.back=true;w.r=w.max;w.hit.clear()}
  }
  if(this.waves.length)this.waves=this.waves.filter(w=>w.r>0&&w.r<w.max+1)
 }
}
