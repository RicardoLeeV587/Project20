// Original 16-bar celesta and pizzicato tune. All voices share one gain bus.
const melody=[
 [76,79,84,,83,81,79,76],[74,77,81,,79,,,72],[76,79,84,86,88,,86,84],[83,,79,81,83,,,],
 [81,84,88,,86,84,81,77],[79,83,86,,84,83,79,76],[77,79,81,84,83,79,76,74],[72,,,79,84,,,],
 [88,,88,86,84,81,84,86],[88,,84,79,76,,,],[86,,86,84,83,79,81,83],[84,,79,,76,77,79,80],
 [81,84,89,,88,86,84,81],[79,84,88,,86,84,79,76],[77,81,84,81,83,81,79,74],[76,79,84,,,79,81,83]]
const roots=[48,43,48,43,41,40,41,48,45,48,43,48,41,40,43,48]
export function synth(ctx){
 const bus=ctx.createGain();bus.gain.value=.62;bus.connect(ctx.destination)
 function tone(t,n,len,gain,wave='sine',end=0){
  const o=ctx.createOscillator(),a=ctx.createGain()
  o.type=wave;o.frequency.setValueAtTime(440*2**((n-69)/12),t)
  if(end)o.frequency.exponentialRampToValueAtTime(end,t+len)
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(gain,t+.009)
  a.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(a);a.connect(bus);o.start(t);o.stop(t+len+.01)
 }
 function bell(t,n,v=.09){
  tone(t,n,.61,v);tone(t,n+12,.31,v*.34);tone(t,n+28,.12,v*.12)
 }
 const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 let seed=3
 const a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++){seed=Math.imul(16807,seed);a[i]=seed/2147483648}
 function gust(t,len,f,v){
  const o=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter()
  o.buffer=noise;o.loop=true;filter.type='bandpass';filter.frequency.value=f
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+len*.19);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(filter);filter.connect(g);g.connect(bus);o.start(t);o.stop(t+len)
 }
 function beat(j,t,area=0,fever=false){
  const i=j%8,b=j>>3&15,n=melody[b][i]
  if(n)bell(t,n+(area===3?12:0),area===3?.031:.051)
  if(fever){bell(t+.085,[84,88,91,96][i%4],.036);gust(t,.083,6150,.019)}
  if(area===1&&j%16===0){tone(t,roots[b]+12,1.8,.068);bell(t,roots[b]+24,.042)}
  if(area===2&&i%2===1)tone(t,roots[b]+24,.15,.035,'triangle')
  if(area===3&&i===4)gust(t,1.42,260,.052)
  if(!(i%2)){tone(t,i%4?roots[b]+7:roots[b],.36,.105,'triangle')
   tone(t,103,.09,.012);tone(t+.025,110,.11,.009)}
  if(i%4===2)tone(t,roots[b]+19,.21,.045,'triangle')
  if(i===0)gust(t,1.7,580,.033)
 }
 function cue(e,t=ctx.currentTime){
  switch(e.type){
   case 'cancel':tone(t,79,.16,.074,'sine',264);gust(t,.15,1650,.06);break
   case 'depart':{
    const pitch={train:70,cable:82,balloon:84,boat:58}[e.service]
    if(e.service==='cable'||e.service==='balloon')bell(t,pitch,.056)
    else{tone(t,pitch,.39,.062,'triangle');tone(t+.09,pitch+7,.3,.046);gust(t,.48,650,.08)}
    break
   }
   case 'peak':bell(t,91,.045);break
   case 'ring':[88,95,100].forEach((n,j)=>bell(t+j*.047,n,.078));break
   case 'fever':[72,79,84,88,91].forEach((n,j)=>bell(t+.08*j,n,.077));break
   case 'drop':tone(t,[78,65,89][e.gift??0],.19,.13,'sine',225);gust(t,.24,1700,.1);break
   case 'bump':{
    const n=[48,36,61,56,44,64,57,72,59][e.kind]
    tone(t,n,.22,.2,'triangle',74);gust(t,e.kind===6?.55:.19,e.kind===1?310:1170,.23)
    if(e.kind===6)tone(t+.08,49,.19,.12,'sine',490)
    if(e.kind>=7)bell(t,79,.065)
    break
   }
   case 'miss':tone(t,63,.34,.095,'triangle',157);break
   case 'hit':{
    if(e.service==='train'||e.service==='boat'){
     const n=e.service==='train'?71:63
     tone(t,n,.23,.056,'triangle');tone(t+.13,n+5,.32,.048,'triangle')
    }else if(e.service)bell(t+.32,95,.07)
    if(e.tip)[88,91,95,100].forEach((v,k)=>bell(t+k*.074,v,.088))
    const kind=e.kind??e.h?.kind??0
    if(kind===4||kind===3)tone(t,64,.16,.079,'triangle')
    if(kind===6||kind===8)gust(t,.49,1100,.137)
    if(kind===5||kind===1)tone(t,68,.21,.081,'sine',812)
    const base=76+[0,2,3,5,7,8,10,12][Math.min(e.combo-1,7)]
    ;(e.perfect?[0,4,7,12]:[0,7]).forEach((d,j)=>bell(t+j*.067,base+d,.125))
    if(e.perfect)gust(t,.3,5600,.05)
    break
   }
   case 'end':[72,76,79,84,88,91,96].forEach((n,j)=>bell(t+j*.106,n,.13))
  }
 }
 return {beat,cue,bus}
}
let ctx,player,next,j
export function audio(on){
 try{
  if(!on){if(player)player.bus.gain.value=0;return}
  if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();player=synth(ctx)}
  ctx.resume().catch(()=>{});player.bus.gain.value=.62;next=ctx.currentTime;j=0
 }catch{}
}
export function tick(s){
 if(!player||!player.bus.gain.value)return
 if(next<ctx.currentTime-.3)next=ctx.currentTime
 while(next<ctx.currentTime+.105){player.beat(j++,next,s.area,s.fever>0);next+=[.205,.178,.218,.232][s.area]}
}
export function cue(e){if(player?.bus.gain.value)player.cue(e)}
