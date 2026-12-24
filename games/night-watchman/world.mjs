// All times in seconds, positions in courtyard units. Rendering never consumes the run's random stream.
export const TAU = Math.PI * 2, PERIOD = 72, X = 440, Y = 403
export const watches = ['夜幕初临','鬼火渐起','百鬼夜行','阴门大开','黎明之前']
export const names = ['打更人','归巷魂','磷火','剪纸童','青衣尸','霜尾狐','断首将','绣眼伞','引路僧','捣山魈','迎亲煞','夜巡帝君']
export const lore = ['','循着活人的脚步，找回家的路。','扑向灯火，快如流星。','一剪成群，左右飘忽。','铜皮铁骨，难以击退。','隔街吐出三簇狐火。','红线一现，向侧面避开冲锋。','金圈亮起时格挡八成伤害。','灯下不断聚来游魂。','精英 · 跳向脚下，离开红圈。','三更首领 · 喜轿未至，花雨先行。','五更首领 · 半血后双重鬼阵，快避开刀光。']
import {Combat} from './combat.mjs'
import {pairs,speedSlow,titles} from './build.mjs'
import {launch,fly,detonate} from './flight.mjs'
export * from './build.mjs'
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const sq=(a,b)=> (a.x-b.x)**2+(a.y-b.y)**2
const stats = [null, // hp, speed, radius, damage, soul
 [20,35,13,9,1],[14,102,10,8,1],[22,54,11,8,1],[96,27,17,15,2],
 [55,47,15,11,2],[138,41,19,19,3],[76,42,17,13,2],[128,28,17,14,3],
 [440,51,24,20,9],[2900,43,29,18,18],[12900,58,37,23,30]]
const populations=[[1,1,1,1,3],[1,1,2,2,3,4,5],[1,2,3,3,4,4,5,6,7],[1,2,2,3,3,4,5,6,7,8],[1,2,3,4,7]]
function compact(arr,keep){
 let n=0
 for(let i=0;i<arr.length;i++) if(keep(arr[i]))arr[n++]=arr[i]
 arr.length=n
}
export class Run extends Combat {
 constructor(random=Math.random,hand=0){
  super()
  Object.assign(this,{random,t:0,stage:0,kills:0,lv:1,xp:0,need:6,hp:100,max:100,x:0,y:0,face:1,walk:0,
   inv:0,gong:0,shake:0,lampAt:25,lit:0,lamp:null,waveAt:30,spawnIn:0,nextElite:112,uid:0,beat:0,won:false,dead:false,
   gear:[0],levels:Array(titles.length).fill(0),evo:[false,false,false,false],perks:[],boost:0,rolls:1,
   mobs:[],souls:[],bolts:[],shots:[],zones:[],allies:[],fx:[],free:[],cards:null,seen:new Set(),
   grid:Array.from({length:24*24},()=>[]),waves:[],labels:[],cd:Array(25).fill(0),sound:()=>{},notice:'',until:0})
  this.levels[0]=1;this.recipes=pairs;this.init(hand)
  for(let i=0;i<6;i++)this.spawn(1,i*1.047,86+i*21)
 }
 get speed(){return 152*(1+.12*this.levels[10])}
 get area(){return 1+.12*this.levels[14]}
 get damage(){return 1+.16*this.levels[8]+this.boost}
 get boss(){return this.mobs.find(e=>e.k>=10&&e.hp>0)}
 announce(msg,d=2){this.notice=msg;this.until=this.t+d}
 effect(type,x,y,d,color,r=0,a=0,b=0,label=''){
  if(this.fx.length>=220 && !['gong','nova'].includes(type))return
  let f=this.free.pop()||{}
  Object.assign(f,{type,x,y,d,left:d,color,r,a,b,label})
  this.fx.push(f)
 }
 spawn(k,angle=this.random()*TAU,range=295+this.random()*100,origin=this){
  if(this.mobs.length>=220&&k<9)return
  let x=origin.x+range*Math.cos(angle),y=origin.y+range*Math.sin(angle)
  if(origin===this&&(Math.abs(x)>X||Math.abs(y)>Y)){
   if(Math.abs(x)>X)x=origin.x-range*Math.cos(angle)
   if(Math.abs(y)>Y)y=origin.y-range*Math.sin(angle)
  }
  const [life,speed,r,dmg,value]=stats[k],hp=life*(1+(k>=10?0:[0,.43,1.14,1.95,1.75][this.stage]))
  const e={x:clamp(x,-X,X),y:clamp(y,-Y,Y),k,r,speed,dmg,hp,max:hp,value,id:this.uid++,vx:0,vy:0,flash:0,born:this.t,
   act:1+this.random()*1.6,mode:'',phase:0,shield:false,mirror:0,fire:0,pull:0,pet:0,dir:1,cycle:0}
  this.mobs.push(e);this.seen.add(k)
  if(k>=9){
   this.announce((k===9?'精英 · ':k===10?'三更 · ':'五更 · ')+names[k],2.6)
   this.sound('boss');this.shake=7
  }
  return e
 }
 gather(){for(const s of this.souls)s.fly=true}
 heal(h){this.hp=Math.min(this.hp+h,this.max)}
 hurt(dmg,source){
  if(this.dead||this.won)return
  dmg=this.defend(dmg,source)
  if(!dmg)return
  this.hp=Math.max(0,this.hp-dmg);this.inv=.86;this.shake=7;this.hitAt=this.t
  this.effect('text',this.x,this.y-29,.68,'#ff6955',18,0,0,'−'+dmg)
  this.sound('hurt')
  if(!this.hp)this.dead=true
 }
 hit(e,base,force=0,source=this,label='法术',direct=false){
  if(e.hp<=0)return 0
  const frozen=e.frozen>this.t
  const crit=frozen||direct&&this.lucky||this.random()<this.crit
  e.lastCrit=crit
  if(direct)this.lucky=false
  if(frozen){
   e.frozen=0;e.shattered=this.t
   this.effect('spark',e.x,e.y,.35,'#a9fbff',37,e.id)
   this.sound('ice')
  }
  let dmg=Math.ceil(base*this.damage*(crit?2:1)*(e.shield?.2:1))
  if(e.k>=10){
   // Limit stacked damage per second so a single burst cannot skip a boss phase.
   if(e.bucket!==Math.floor(this.t)){e.bucket=Math.floor(this.t);e.ward=e.k===11?480:240}
   dmg=Math.min(e.ward,dmg)+Math.ceil(Math.max(0,dmg-e.ward)*.12)
   e.ward=Math.max(0,e.ward-dmg)
  }
  const applied=Math.min(e.hp,dmg)
  this.recorded[label]=(this.recorded[label]||0)+applied
  e.hp-=dmg;e.flash=.09
  e.recoil=Math.atan2(e.y-source.y,e.x-source.x)
  if(direct&&this.hand&&crit&&this.strike)this.strike.hold=.027
  if(force&&e.k<9&&!e.mode){
   const f=force/(Math.sqrt(sq(e,source))||1)*(e.k===4?.35:1)
   e.vx+=(e.x-source.x)*f;e.vy+=(e.y-source.y)*f
  }
  if(crit||e.k>=9||this.fx.length<46)this.effect('text',e.x,e.y-e.r,.48,crit?'#ffcf57':'#ffefd5',crit?15:10,0,0,dmg+(crit?'!':''))
  this.effect('spark',e.x,e.y,.18,crit?'#ff982e':'#fff1af',crit?26:14,e.id)
  if(e.hp>0)return applied
  this.kills++
  this.effect('fade',e.x,e.y,.35,'#60fada',e.r,e.k,e.dir)
  this.sound('kill')
  if(this.souls.length>=320){
   this.souls[0].value+=e.value;this.souls[0].fly=true
  }else this.souls.push({x:e.x,y:e.y,value:e.value,fly:e.k>=9})
  if(e.k>=9){this.gather();this.heal(8);this.shake=6;this.sound('bell')}
  if(e.k===11){this.won=true;return applied}
  if(this.levels[19]&&this.random()<.12)this.blast(e,70*this.area,32,'#ff7432',55,'余烬')
  if(e.burst&&e.burn>this.t)this.blast(e,65,42,'#ff5623',45,'焚身')
  if(this.t-(this.lastKill??-10)>.65)this.combo=0
  this.lastKill=this.t
  if(++this.combo%12===0&&this.t>=this.until){this.announce(this.combo+' 连斩',1);this.shake=3}
  return applied
 }
 blast(o,r,dmg,color,force=55,label='法术'){
  this.effect('nova',o.x,o.y,.42,color,r)
  for(const e of this.mobs)if(e.hp>0&&sq(e,o)<(r+e.r)**2)this.hit(e,dmg,force,o,label)
 }
 ring(){
  if(this.cards||this.dead||this.won||this.gong>0)return
  this.lastRing=this.t;this.gong=14-this.levels[15]*2
  const r=207*this.area
  this.shots=this.shots.filter(s=>sq(s,this)>r*r)
  this.blast(this,r,55+this.lv*2,'#ffdd73',780,'鸣锣')
  if(this.lv===1)this.gather()
  this.effect('gong',this.x,this.y,.76,'#ffe08a',r)
  this.inv=Math.max(.65,this.inv);this.sound('gong');this.shake=8
 }
 nearest(o,range,skip){
  let out,best=range*range
  for(const e of this.mobs){
   if(e.hp<=0||skip?.has(e))continue
   const d=sq(o,e)
   if(d<best){best=d;out=e}
  }
  return out
 }
 field(k,x,y,r,d){
  this.zones.push({k,x,y,r,d,left:d})
 }
 arc(o,e,dmg,label='五雷符'){
  this.effect('arc',o.x,o.y,.23,'#8decff',0,e.x,e.y)
  this.hit(e,dmg,36,o,label)
 }
 soldier(p,dt){
  const lv=this.levels
  if((p.life-=dt)<=0||p.hp<=0){
   this.effect('spark',p.x,p.y,.38,'#ffe3a7',19,p.slot)
   if(lv[91])this.blast(p,74,55,'#ff8836',86,'赴死')
   return false
  }
  const home=sq(p,this)>202**2,guard=lv[90],a=this.t*.94+p.slot*2.4
  if(p.target?.hp<=0||!(p.seek>this.t)){
   p.target=null;p.seek=this.t+.13
   let best=Infinity
   for(const e of this.mobs){
    const d=sq(e,this)
    if(e.hp<=0||d>(guard?86:179)**2)continue
    const score=d+sq(e,p)*.71
    if(score<best){p.target=e;best=score}
   }
  }
  const e=home?null:p.target,x=e?e.x:this.x+Math.cos(a)*(guard?48:35),y=e?e.y:this.y+Math.sin(a)*(guard?48:35)
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)||1
  p.angle=Math.atan2(dy,dx)
  if(Math.abs(dx)>2)p.dir=Math.sign(dx)
  if(e&&d<e.r+22){
   if(this.t>=p.next){
    p.next=this.t+.59*(1-lv[102]*.15);p.cut=this.t
    const k=lv[92]?this.hand:-1
    this.hit(e,(14+3*lv[7])*(k===0||k===1?1.27:1),k===6?159:37,p,'纸人术')
    if(k===2&&e.hp>0)this.arc(p,e,11,'借刀')
    if(k===3){e.burn=this.t+.86;e.layers=Math.max(1,e.layers||0)}
    if(k===4)e.chill=this.t+.75
    if(k===5&&!(this.sip>this.t)){this.heal(1);this.sip=this.t+1.5}
   }
   if(this.t>=p.guard){
    p.hp-=e.dmg;p.guard=this.t+.65
    if(e.k<9&&!e.mode)e.check=this.t+.16
   }
  }else{
   const f=Math.min(1,(home?415:244)*dt/d)
   p.x+=dx*f;p.y+=dy*f;p.stride+=d*f*.2
  }
  return true
 }
 weapons(dt){
  this.swing(dt);this.wavesTick(dt)
  const area=this.area,lv=this.levels,haste=this.haste
  for(const k of this.gear){
   const l=lv[k]
   if(k===2){
    for(let j=0;j<=l;j++){
     const p=this.mirror(j)
     for(const e of this.mobs)if(e.mirror<=this.t&&sq(e,p)<(e.r+19*area)**2){
      e.mirror=this.t+.24;this.hit(e,13+4*l,135,this,'八卦镜')
     }
    }
   }
   this.cd[k]-=dt
   if(this.cd[k]>0)continue
   this.cd[k]=k===0&&!this.hand?this.cadence:(k===24?1.36:[.76,2.12,.42,.32,3,4.4,1.12,1.75][k])*haste
   if(k===7){
    const cap=1+Math.floor(l/2)+lv[87]
    const soldiers=this.allies.filter(p=>p.k===7)
    if(soldiers.length<cap){
     const slot=[0,1,2,3].find(i=>!soldiers.some(p=>p.slot===i)),hp=(39+l*12)*(1+lv[88]*.55)
     this.allies.push({x:this.x+Math.cos(slot*2)*20,y:this.y+Math.sin(slot*2)*20,k:7,wait:0,slot,hp,max:hp,life:16,next:0,guard:0,dir:1,angle:0,cut:-1,stride:0})
     this.cd[k]=lv[87]?.91:1.5
    }
    if(this.evo[3]&&!(this.march>this.t)){
     const e=this.nearest(this,305)
     if(e){
      this.march=this.t+3.6*haste
      const a=Math.atan2(e.y-this.y,e.x-this.x)
      for(let j=-2;j<=2;j++)this.allies.push({x:this.x-Math.sin(a)*j*39,y:this.y+Math.cos(a)*j*39,k:8,a,life:1.4,wait:0,dir:Math.sign(Math.cos(a)),hits:new Set()})
     }
    }
    continue
   }
   const target=this.nearest(this,k===0?233:265)
   if(!target&&k!==2&&k!==3){this.cd[k]=.09;continue}
   if(k===0||k===24){
    launch(this,k,l,target)
   }else if(k===1){
    let p={x:target.x+38,y:target.y-340},e=target
    const struck=new Set()
    for(let j=0;j<1+l*2&&e;j++){
     this.arc(p,e,20+5*l);struck.add(e);p=e;e=this.nearest(p,160*area,struck)
    }
    this.sound('thunder')
   }else if(k===2){
    if(this.evo[1])for(let j=0;j<=l;j++){
     const p=this.mirror(j);this.field(3,p.x,p.y,35*area,1.25)
    }
   }else if(k===3){
    this.field(3,this.x,this.y,(32+l*6)*area,3)
    this.sound('fire')
   }else if(k===4){
    const r=(105+25*l)*area
    this.blast(this,r,24+13*l,'#f4c4ff',170,'镇魂铃');this.sound('bell')
    if(this.evo[2])for(const z of this.zones)if(z.k===5)this.blast(z,z.r+40,74+14*l,'#ffa5e6',55,'万鬼归墟')
   }else if(k===5){
    this.field(5,target.x,target.y,(84+l*15)*area,this.evo[2]?4.45:2.7)
   }else if(k===6){
    for(let j=0;j<l;j++)this.allies.push({x:this.x,y:this.y,k,life:2.5,wait:j*.13,dir:1})
   }
  }
  compact(this.bolts,b=>fly(this,b,dt))
  compact(this.labels,b=>detonate(this,b,dt))
  compact(this.allies,p=>{
   if((p.wait-=dt)>0)return true
   if(p.k===7)return this.soldier(p,dt)
   if(p.k===8){
    p.x+=300*Math.cos(p.a)*dt;p.y+=300*Math.sin(p.a)*dt
    for(const e of this.mobs)if(!p.hits.has(e)&&sq(p,e)<(e.r+20)**2){p.hits.add(e);this.hit(e,46,96,p,'阴兵借道')}
   }else{
    const e=this.nearest(p,600)
    if(e){
     const d=Math.sqrt(sq(e,p))||1;p.dir=e.x>p.x?1:-1
     if(d<e.r+9){
      if(!p.next||p.next<this.t){this.hit(e,14,15,p,'招魂幡');p.next=this.t+.32}
     }else{p.x+=(e.x-p.x)/d*235*dt;p.y+=(e.y-p.y)/d*235*dt}
    }
   }
   return (p.life-=dt)>0
  })
  compact(this.zones,z=>{
   const fire=z.k===3
   for(const e of this.mobs)if(e.hp>0&&sq(z,e)<(e.r+z.r)**2){
    if(fire)e.slow=this.t+.21
    if(!fire&&e.k<9&&!e.mode){
     const f=dt*2.8
     e.x+=(z.x-e.x)*f;e.y+=(z.y-e.y)*f
    }
    const key=fire?'fire':'pull'
    if(e[key]<=this.t){
     e[key]=this.t+.32
     this.hit(e,fire?6+4*lv[3]:z.k===6?22:5+4*lv[5],0,z,fire?'三昧火':z.k===6?'风眼':'吞天壶')
    }
   }
   return (z.left-=dt)>0
  })
 }
 mirror(j){
  const l=this.levels[2],a=this.t*(2.6+l*.36)+TAU*j/(1+l),r=69*Math.sqrt(this.area)
  return {x:this.x+r*Math.cos(a),y:this.y+r*Math.sin(a),a}
 }
 shoot(e,a,v){
  if(this.shots.length<180)this.shots.push({x:e.x,y:e.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,ink:e.ink,d:5,dmg:e.k===11?14:9})
 }
 startMove(e,mode,d,n=0){
  e.mode=mode;e.timer=e.duration=d;e.n=n
  e.tx=this.x;e.ty=this.y;e.a=Math.atan2(this.y-e.y,this.x-e.x)
 }
 special(e,dt,dist){
  const k=e.k,angry=k===11&&e.hp<e.max*.5
  if(angry&&!e.phase){
   e.phase=1;this.announce('帝君震怒 · 双重鬼阵');this.sound('boss')
  }
  if(e.mode){
   e.timer-=dt
   if(e.mode==='dash'){
    e.x=clamp(e.x+Math.cos(e.a)*540*dt,-X,X);e.y=clamp(e.y+Math.sin(e.a)*540*dt,-Y,Y)
   }
   if(e.timer>0)return true
   if(e.mode==='aim'){
    this.startMove(e,'dash',.66);e.a=e.lock;this.sound('sword');return true
   }
   if(e.mode==='jump'){
    e.x=e.tx;e.y=e.ty
    this.effect('nova',e.x,e.y,.4,'#ff6940',69)
    if(sq(e,this)<69**2)this.hurt(20,e)
   }
   if(e.mode==='fan')for(let j=-1;j<=1;j++)this.shoot(e,e.a+j*.23,136)
   if(e.mode==='rain'){
    for(let j=0;j<e.n;j++){
     this.shoot(e,e.a+j*TAU/e.n,124)
     if(angry)this.shoot(e,e.a+(j+.5)*TAU/e.n,82)
    }
    this.sound('thunder')
   }
   if(e.mode==='summon'){this.spawn(1,0,28,e);this.spawn(1,Math.PI,28,e)}
   if(e.mode==='call')for(let j=0;j<6;j++)this.spawn(j%2?3:2,j*TAU/6,62,e)
   e.mode='';e.act=k>=10?(angry?1.05:1.9):k===5?3.6:3
   return true
  }
  if((e.act-=dt)>0)return false
  if(k===5&&dist<305)this.startMove(e,'fan',.7)
  if(k===6&&dist<270){this.startMove(e,'aim',.88);e.lock=e.a}

  if(k===9&&dist<330)this.startMove(e,'jump',1.05)
  if(k>=10){
   const move=(k===10?['rain','jump','rain','call']:['rain','aim','call','rain','jump','aim'])
   this.startMove(e,move[e.cycle++%move.length],angry?.72:.95,k===10?12:angry?18:15)
   e.lock=e.a
  }
  return !!e.mode
 }
 enemies(dt){
  for(const cell of this.grid)cell.length=0
  for(const e of this.mobs){
   if(e.hp<=0)continue
   const dx=this.x-e.x,dy=this.y-e.y,d=Math.hypot(dx,dy)||.01,k=e.k,age=this.t-e.born
   e.flash-=dt
   if(e.burn>this.t&&!(e.scorch>this.t)){
    this.hit(e,(e.layers||1)*10,0,this,'灼烧');e.scorch=this.t+.36
   }
   if(e.hp<=0)continue
   if(e.frozen>this.t||e.bound>this.t||e.check>this.t)continue
   if(!e.mode&&Math.abs(dx)>3)e.dir=dx>0?1:-1
   const slow=1-Math.max(e.slow>this.t?speedSlow[this.levels[3]]*.01:0,e.ink>this.t&&this.levels[81]?.32:0,e.chill>this.t?.23:0)*(k>=9?.35:1)
   e.step=(e.step||0)+dt*slow*(k===5?11:k===6?5:7)
   if(k===8&&e.act<.1&&!e.mode){this.startMove(e,'summon',.64)}

   e.shield=k===7&&age%4<1.65
   if(!(k>=5&&k!==7&&this.special(e,dt,d))){
    const v=slow*e.speed*(k===4?Math.max(0,Math.sin(e.step))*3.14:1)*(k===5&&d<184?d<127?-.8:0:1)*(e.shield?.6:1)
    const wave=k===3?63*Math.sin(age*5+e.id):k===2?23*Math.sin(age*7):0
    e.x+=dt*((dx*v+dy*wave*slow)/d+e.vx);e.y+=dt*((dy*v-dx*wave*slow)/d+e.vy)
   }
   e.vx*=Math.exp(-9*dt);e.vy*=Math.exp(-9*dt)
   // 48-unit buckets. Resolve each pair once in insertion order.
   const c=clamp(2+Math.floor((e.x+X)/48),1,22)+24*clamp(2+Math.floor((e.y+Y)/48),1,22)
   for(let b=c-24;b<=c+24;b+=24)for(let i=b-1;i<=b+1;i++)for(const o of this.grid[i]){
    const r=(o.r+e.r)*.79,s=sq(o,e)
    if(s>=r*r||s===0)continue
    const f=.23*(r/Math.sqrt(s)-1),x=(e.x-o.x)*f,y=(e.y-o.y)*f
    if(!e.mode&&e.k<10){e.x+=x;e.y+=y}
    if(!o.mode&&o.k<10){o.x-=x;o.y-=y}
   }
   this.grid[c].push(e)
   e.x=clamp(e.x,-X-9,X+9);e.y=clamp(e.y,-Y-9,Y+9)
   if(age>.46&&e.mode!=='jump'&&sq(e,this)<(e.r+10)**2)this.hurt(e.dmg,e)
  }
  compact(this.shots,s=>{
   s.x+=s.dx*dt;s.y+=s.dy*dt
   if(this.levels[89])for(const p of this.allies)if(p.k===7&&p.hp>0&&sq(s,p)<16**2){p.hp-=s.dmg;this.effect('spark',s.x,s.y,.17,'#ffeabe',8);return false}
   if(sq(s,this)<15**2){this.hurt(s.dmg,s);return false}
   return (s.d-=dt)>0&&Math.abs(s.x)<X+25&&Math.abs(s.y)<Y+25
  })
 }
 tick(dt,mx=0,my=0){
  if(this.dead||this.won||this.cards)return
  this.t+=dt
  this.inv-=dt;this.gong=Math.max(0,this.gong-dt);this.shake=Math.max(0,this.shake-26*dt)
  if(Math.floor(this.t/5)>this.beat){this.beat++;this.heal(2*this.levels[18])}
  const step=Math.floor(this.walk/Math.PI)
  this.step(dt,mx,my,X,Y)
  if(step!==Math.floor(this.walk/Math.PI)&&!this.dashLeft)this.sound('step')
  compact(this.fx,f=>{if((f.left-=dt)>0)return true;this.free.push(f);return false})
  if(this.stage<4&&this.t>=(this.stage+1)*PERIOD){
   this.stage++;this.gather();this.heal(9);this.sound('gong')
   this.announce('一二三四五'[this.stage]+'更 · '+watches[this.stage],2.5)
   if(this.stage===2)this.spawn(10,Math.PI*.3,222)
   if(this.stage===4)this.spawn(11,Math.PI*.65,190)
  }
  if(this.t>=this.nextElite&&this.stage<4){this.spawn(9,undefined,245);this.nextElite+=44}
  if((this.spawnIn-=dt)<=0){
   const table=populations[this.stage],k=this.t<15?1:table[Math.floor(this.random()*table.length)]
   const a=this.random()*TAU
   for(let n=k===3?4:this.stage===3&&k<5?2:1;n>0;n--)this.spawn(k,a+.12*n,238+this.random()*122)
   this.spawnIn=[.85,.55,.39,.313,.62][this.stage]*(1-.31*(this.t%PERIOD)/PERIOD)
  }
  // A single lantern in the outer lanes rewards breaking out of the central orbit.
  if(this.t>=this.lampAt&&this.stage<4){
   const x=[-310,310,310,-310][this.stage],y=[-256,256,-256,256][this.stage]
   this.lamp={x,y,until:this.t+25};this.lampAt+=PERIOD
   this.announce('寻红灯 · 收灵火，复鸣锣',3);this.sound('bell')
  }
  if(this.lamp){
   if(this.t>this.lamp.until)this.lamp=null
   else if(sq(this,this.lamp)<52**2){
    this.lamp=null;this.lit++;this.gong=0;this.heal(10);this.gather()
    this.effect('gong',this.x,this.y,.72,'#ffa241',140)
    this.sound('evolve');this.announce('灯火重燃 · 回复十点生命')
   }
  }
  if(this.t>=this.waveAt){
   this.waveAt+=this.stage===4?22:19
   const n=[9,14,21,31,14][this.stage],start=this.random()*TAU
   for(let j=0;j<n;j++)this.spawn(this.stage>0&&j%5===0?2:j%3?1:3,start+TAU*j/n,315)
  }
  this.weapons(dt)
  compact(this.mobs,e=>e.hp>0)
  if(this.won)return
  this.enemies(dt)
  if(this.dead)return
  const rad=(this.lv===1?190:92)+45*this.levels[16]
  compact(this.souls,s=>{
   const d=Math.sqrt(sq(s,this))
   if(d<rad)s.fly=true
   if(!s.fly)return true
   if(d<16){this.xp+=s.value;this.sound('pickup');return false}
   const f=Math.min(1,(315+1.6*d)*dt/d)
   s.x+=(this.x-s.x)*f;s.y+=(this.y-s.y)*f;return true
  })
  if(!this.won&&this.xp>=this.need){
   this.xp-=this.need;this.need=7+Math.floor(this.lv**1.45*1.91);this.lv++
   this.roll();this.sound('level')
   this.effect('gong',this.x,this.y,.6,'#ffe49b',105)
  }
 }
}
