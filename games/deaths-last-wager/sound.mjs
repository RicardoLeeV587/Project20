// A quiet, procedurally played procession in D minor.
let ctx,out,bar=0,noise
export let muted=false
function note(hz,duration,gain,delay=0,wave='sine',end=hz){
  const t=ctx.currentTime+delay, osc=ctx.createOscillator(),env=ctx.createGain()
  osc.type=wave
  osc.frequency.setValueAtTime(hz,t)
  osc.frequency.exponentialRampToValueAtTime(end,t+duration)
  env.gain.setValueAtTime(.00001,t)
  env.gain.exponentialRampToValueAtTime(gain,t+Math.min(.025,duration*.1))
  env.gain.exponentialRampToValueAtTime(.00001,t+duration)
  osc.connect(env).connect(out)
  osc.start(t);osc.stop(t+duration)
}
function click(hz,t,v){
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  src.buffer=noise
  f.type='bandpass';f.frequency.value=hz;f.Q.value=1.9
  g.gain.setValueAtTime(v,ctx.currentTime+t)
  g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t+.06)
  src.connect(f).connect(g).connect(out)
  src.start(ctx.currentTime+t)
  note(hz/5,.073,.065,t,'triangle',hz/8)
}
function ambience(){
  if(document.hidden||muted)return
  let [a,b,c]=[[73.42,110,349.23],[65.41,98,329.63],[58.27,87.31,293.66],[55,82.41,277.18]][bar++%4]
  note(a,7,.046);note(b,7,.034,.15);note(a*2,6,.022,.45,'triangle')
  note(c,4,.021,1);note(b*4,3,.012,2.4)
}
export function wake(){
  if(!ctx){
    try{
      ctx=new (window.AudioContext||window.webkitAudioContext)()
      out=ctx.createGain();out.connect(ctx.destination)
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.09),ctx.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      setInterval(ambience,4450)
      ambience()
    }catch{return}
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
export function mute(v){
  muted=v
  if(out)out.gain.setTargetAtTime(v||document.hidden?0:.85,ctx.currentTime,.04)
}
document.addEventListener('visibilitychange',()=>mute(muted))
export function sound(name,k=0){
  if(!out||muted)return
  if(name==='roll'){
    for(let j=0;j<5+k;j++)click(900+Math.random()*2200,j*.036,.38-j*.023)
  }else if(name==='lock'){
    click(2000,0,.26);note(k?740:494,.22,.075,0,'triangle')
  }else if(name==='card'){
    for(let i=0;i<6;i++)click(1000+i*850,.012*i,.08)
    note(440,.7,.07);note(880,.74,.045,.1)
  }else if(name==='chain'){
    const a=293.66*2**([0,3,7,10,12,15,19,22,24][k%9]/12)
    note(a,.52,.1,0,'triangle');note(a*2,.4,.038)
  }else if(name==='score'){
    note(126,1,.25,0,'sine',36);click(1100,0,.42)
    ;(k?[146,220,294,349,440,587,880]:[196,294,392]).forEach((f,i)=>note(f,1.55,.087,.055*i,'triangle'))
  }else if(name==='lost'){
    ;[220,164,146,110,73].forEach((f,i)=>note(f,2,.1,.22*i,'triangle'))
  }else if(name==='coin'){
    note(1175,.66,.072);note(1760,.7,.05,.07);click(4600,0,.2)
  }else click(1800,0,.16)
}
