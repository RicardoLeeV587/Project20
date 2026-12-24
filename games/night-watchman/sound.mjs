// Original pentatonic phrases, damped metal partials, pitched membrane and filtered wind.
let ctx,master,noise,step=0,next=0,volume=.6
const last={}
export function unlock(v){
 volume=v
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)()
   master=ctx.createGain();master.connect(ctx.destination)
   noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
   const d=noise.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  master.gain.setTargetAtTime(v*.55,ctx.currentTime,.015)
 }catch{ctx=null}
}
function tone(hz,d,str=.12,delay=0,end=hz,type='sine',attack=.005){
 const o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(str,t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(a);a.connect(master);o.start(t);o.stop(t+d+.02)
}
function wind(hz,d,str,attack=.014){
 const o=ctx.createBufferSource(),a=ctx.createGain(),f=ctx.createBiquadFilter(),t=ctx.currentTime
 o.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=.78
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(str,t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(f);f.connect(a);a.connect(master);o.start(t);o.stop(t+d)
}
export function play(k){
 if(!ctx||!volume)return
 const t=ctx.currentTime
 if(t-(last[k]??-1)<(k==='fire'?.8:.09))return
 last[k]=t
 switch(k){
  case 'gong':case 'boss':
   ;[1,1.49,2.11,2.63,3.84,5.07].forEach((f,i)=>{
    const n=f*(k==='gong'?146:92)
    tone(n,2.9-i*.27,.28/(i+1),0,n*.89);tone(n*1.017,1.9,.09/(i+1),.01,n*.92)
   })
   wind(760,.48,.34);break
  case 'heavy':wind(510,.28,.34,.065);tone(154,.26,.19,0,51,'triangle');break
  case 'cut':wind(1860,.17,.24,.042);tone(374,.15,.062,0,104);break
  case 'impact':tone(212,.125,.14,0,67,'triangle');wind(646,.14,.27);break
  case 'water':wind(861,.36,.17);tone(460,.17,.06,.03,870);break
  case 'ice':tone(1078,.28,.076);tone(1589,.25,.07,.021);wind(4100,.16,.13);break
  case 'wind':wind(1140,.31,.22,.08);wind(2880,.23,.14);break
  case 'parry':tone(970,.68,.17);tone(1990,.36,.12);wind(3800,.18,.25);break
  case 'paper':wind(3100,.11,.15);tone(630,.13,.04,.08,750);break
  case 'burst':wind(694,.22,.31);tone(125,.27,.15,0,51);break
  case 'kill':wind(1230,.14,.085);tone(325,.11,.065,0,110);break
  case 'sword':wind(3000,.15,.082,.046);break
  case 'fire':wind(1000,.5,.07);break
  case 'thunder':wind(230,.67,.5);tone(105,.47,.185,0,33,'triangle');break
  case 'stab':wind(2700,.18,.2);tone(690,.21,.09,0,1560);tone(182,.13,.14,0,61);break
  case 'return':wind(1620,.12,.13);tone(320,.115,.045,0,850);break
  case 'step':wind(320,.075,.055);break
  case 'hurt':tone(155,.32,.24,0,43,'triangle');wind(500,.18,.25);break
  case 'pickup':tone(880,.14,.052,0,1250);break
  case 'bell':tone(784,1.5);tone(1614,.9,.06);break
  default:{
   const notes=({level:[392,494,587,784],evolve:[294,440,587,784,1175],won:[294,392,494,587,784,988,1175],dead:[392,330,247,147]})[k]
   notes?.forEach((n,i)=>tone(n,1.5,.18,i*(k==='level'?.065:.21)))
  }
 }
}
const tune=[294,0,440,0,494,0,392,330,294,0,220,0,0,0,196,220,247,0,294,392,440,0,587,0,494,440,392,0,330,0,0,0]
export function music(stage,boss){
 if(!ctx||!volume||ctx.currentTime<next)return
 const n=tune[step%32]
 if(n){
  tone(n,1.4,.082,0,n*.996,'triangle');tone(n*2,.48,.025)
  if(step%4===0)tone(n/2,2.3,.085,0,n/2,'sine',.24)
 }
 if(step%8===0)wind(420,2.95,.072,.9)
 if(step%(boss?2:4)===0)tone(125,.43,boss?.24:.14,0,48)
 if(step%4===3){tone(714,.09,.084,0,530);tone(1294,.05,.04)}
 next=ctx.currentTime+(boss?.232:.37-stage*.02);step++
}
