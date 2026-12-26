import {windLines,cloudGroups,frontCloud} from './weather.mjs'
import {team,grip,parcel,tile} from './team.mjs'
import {carriage,prediction,target,random,LIP,ready,HALF} from './route.mjs'
const {PI,sin,cos,max,min,abs,round}=Math
let c,W,H,X,Y,art
export async function load(canvas,progress){
 c=canvas.getContext('2d',{alpha:false})
 // Older embedded browsers support arcTo but lack Canvas roundRect.
 if(!c.roundRect)c.roundRect=function(x,y,w,h,r){
  r=min(r,abs(w)/2,abs(h)/2)
  this.moveTo(x+r,y)
  this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r)
  this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()
 }
 art={}
 const keys=['sky','town','houses','fir','crew','receivers','cargo','blocks','ridge','city','alps','port','clouds']
 let done=0
 await Promise.all(keys.map(key=>new Promise((ok,no)=>{
  const a=art[key]=new Image(),src='./'+key+'.webp'
  a.onload=()=>{progress?.(++done,keys.length);ok()}
  a.onerror=()=>{a.onerror=no;setTimeout(()=>{a.src=src+'?retry=1'},350)}
  a.src=src
 })))
 resize()
}
export function resize(){
 const w=c.canvas.clientWidth,h=c.canvas.clientHeight,scale=min(w/840,h/898)
 W=w/scale;H=h/scale;X=max(148,min(W*.222,W-676));Y=max(342,H*.37)
 const k=min(devicePixelRatio||1,2.5,2300/max(w,h))*scale
 c.canvas.width=Math.round(W*k);c.canvas.height=Math.round(H*k)
}
function rect(x,y,w,h,r,col){
 c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function dot(x,y,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
}
function stroke(col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function fade(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function halo(x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');dot(x,y,r,g)
}
function shine(x,y,r,col){
 c.fillStyle=col;c.beginPath()
 for(let i=0;i<8;i++){
  const a=PI*i/4,l=i%2?r*.28:r
  c.lineTo(x+l*sin(a),y+l*cos(a)*1.3)
 }
 c.fill()
}
function label(str,x,y,size,fill,edge='#291934'){
 c.textAlign='center';c.textBaseline='middle'
 c.font='900 '+size+'px system-ui,"PingFang SC",sans-serif'
 if(edge){c.strokeStyle=edge;c.lineWidth=size*.21;c.strokeText(str,x,y)}
 c.fillStyle=fill;c.fillText(str,x,y)
}
const bg=['sky','city','alps','port']
const blocks=[[20,5,152,265],[210,5,153,265],[399,5,154,265],[10,283,170,157],[199,283,171,157],[391,283,170,157],[9,451,174,113],[192,467,186,97],[384,483,180,65]]
const openings=[[10,31,180,150],[202,24,165,161],[379,36,181,144],[9,216,180,150],[194,211,181,154],[386,198,172,173],[6,391,181,155],[190,400,187,135],[378,393,187,145]]
function train(s,y){
 const x=((s.t*64+W*.74)%(W+440))-10
 for(let j=1;j<5;j++)tile(c,art.ridge,[218,292,346,227],x-57-j*57,y-29,56,29)
 tile(c,art.ridge,[235,48,330,204],x-58,y-34,58,34)
 halo(x-3,y-16,14,'#fff7a1cc')
 for(let i=0;i<11;i++)dot(x-16-i*10,y-32-i*3+sin(s.t*4-i)*4,5+i,'#e6e8f535')
}
function harbor(s,left,top,w,height){
 const x=left+.682*w,y=top+.4*height
 c.save();c.translate(x,y);c.rotate(-.02+sin(s.t*.76)*.14)
 const g=c.createLinearGradient(0,0,350,0)
 g.addColorStop(0,'#fff4a951');g.addColorStop(1,'#fff9ab00')
 c.beginPath();c.moveTo(0,0);c.lineTo(350,-52);c.lineTo(350,52)
 c.fillStyle=g;c.fill();c.restore()
 halo(x,y,30,'#ffc44299')
 for(let i=0;i<76;i++){
  const water=top+height*.7
  const v=water+(i*179)%(H-water),u=(i*137+s.t*4)%W
  rect(u,v,20+14*sin(i+s.t*2),2,1,i%5===0?'#ffce7061':'#92f4fa52')
 }
 for(let i=0;i<8;i++){
  const x=i*W/7
  halo(x,75+sin(x/118+s.t*.5)*47,126,'#54ffcf20')
 }
}
function landscape(s){
 const a=s.area,H0=min(H,Y+[513,482,483,609][a])
 // Crop around the landmark with one uniform scale. On very wide displays,
 // extend the edges rather than cropping out the skyline or enlarging the moon.
 const img=art[bg[a]],ratio=img.naturalWidth/img.naturalHeight
 const height=max(H0,min(H0*1.39,W*1.04/ratio)),w=height*ratio
 const top=(H0-height)*[.26,.15,.51,.41][a]
 const focus=a===0?min(W*.76,W-height*.15-26):W*.76
 const left=w<W?(W-w)/2:min(0,max(W-w,focus-w*[.666,.71,.737,.682][a]-s.x*.015))
 c.drawImage(img,left,top,w,height)
 if(w<W){
  for(const edge of [left,left+w]){
   c.save();c.translate(2*edge,0);c.scale(-1,1)
   c.drawImage(img,left,top,w,height);c.restore()
  }
 }
 if(H0<H&&a===3){
  // Extend only the lowest strip of the bay below its waterline.
  const band=img.naturalHeight*.17
  c.save();c.translate(0,H0-1);c.scale(1,-1)
  c.drawImage(img,0,img.naturalHeight-band,img.naturalWidth,band,left,H0-H-2,w,H-H0+2)
  c.restore()
  c.fillStyle=fade(H0-40,H-H0+40,'#09284700','#0c2841b3','#082039fa');c.fillRect(0,H0-40,W,H-H0+40)
 }else if(H0<H){
  c.save();c.translate(0,H0-1);c.scale(1,-1)
  c.drawImage(img,left,-H0,w,H0)
  c.restore()
 }
 if(a===3)harbor(s,left,top,w,height)
 if(a===2)train(s,top+height*.71)
 if(a===0){
  const tall=405,bottom=Y+433
  for(let x=-s.x*.23%(tall*3);x<W;x+=tall*3)c.drawImage(art.town,x,bottom-tall,tall*3+1,tall)
 }
 if(a!==3){
  c.fillStyle=fade(Y+332,355,'#19275700','#122649','#526d9e')
  c.fillRect(0,Y+332,W,H)
  if(H-Y>530){
   const bottom=Y+min(775,H-Y+95)
   if(a!==2&&H>bottom){
    for(let j=0;j<3;j++)for(let x=-s.x*(.5+.08*j)%177-177;x<W;x+=177){
     const size=235+43*j+sin((x+s.x*(.5+.08*j))*.17)*64
     c.drawImage(art.fir,x,bottom-86+139*j-size*.42,size*.63,size)
    }
   }
   if(a===1)for(let x=-s.x*.33%1100;x<W;x+=1100)c.drawImage(art.town,x,Y+211,1101,374)
   if(a!==2)for(let x=-s.x*.45%1100;x<W;x+=1100)c.drawImage(art.town,x,bottom-366,1101,367)
   for(let j=-1;j<Math.ceil(W/282)+1;j++){
    const x=j*282-s.x*.69%282
    c.drawImage(art.fir,x,H-331+sin(j*3)*59,252+27*cos(j*4),414+29*sin(j))
   }
  }
  if(a===0)for(let n=Math.floor(s.x*.52/249)-1;n<(s.x*.52+W)/249+1;n++){
   const x=n*249-s.x*.52,y=Y+(a===2?143:282)+68*sin(n*27),size=Y+698-y
   c.save();c.translate(x,y);if(n%2)c.scale(-1,1)
   c.drawImage(art.fir,-size*.31,0,size*.62,size);c.restore()
  }
 }
 c.fillStyle=fade(0,H,'#0813374d','#0d24415a','#08173376')
 c.fillRect(0,0,W,H)
 if(s.held){c.fillStyle='#04153332';c.fillRect(0,0,W,H)}
 for(let j=0;j<32;j++)shine((j*193.37)%W,(j*j*139.2)%(Y*.85),1.45+sin(j*37+s.t*2),'#fff9ca')
}
function path(d,col,w,fill){
 const p=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(p)}
}
function flag(s,x,y,w){
 const a=abs(w),dx=Math.sign(w)*(11+a*7),dy=a?6+3*sin(s.t*6+x):29
 c.save();c.translate(x,y)
 path('M0 0V49','#3f2640',5);path('M-1 0V49','#f8c378',2)
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.53+4,dy-6,dx+(a?0:9),dy)
 c.lineTo(0,17);c.closePath();c.fillStyle='#d42a38';c.fill();stroke('#ffd479',1.6)
 dot(0,0,4,'#ffe084');c.restore()
}
function building(area,j,x,y,w,height){
 // Retain the proportions of windows, repeating middle storeys down to street level.
 const city=area===1
 const uv=city?blocks[j%3]:[[26,19,383,568],[435,19,383,568],[847,19,383,568],[26,618,383,600],[435,618,383,600],[847,618,383,600]][j%6]
 const a=city?art.blocks:art.houses,f=a.naturalWidth/(city?570:1254)
 const [u,v,b,h]=uv,unit=max(w*1.35,min(w*1.85,height)),dh=unit*.166
 const piece=(start,portion,top,size)=>c.drawImage(a,u*f,(v+h*start)*f,b*f,h*portion*f,x-4,top,w+8,size)
 const rows=city?max(0,Math.round((height-unit)/dh)):min(2,max(0,Math.round((height-unit)/dh)))
 piece(0,.26,y,unit*.26+1)
 for(let i=0;i<rows;i++)piece(.265,.166,y+unit*.26+i*dh,dh+1)
 piece(.26,.74,y+unit*.26+dh*rows,unit*.74+3)
 if(!city){
  const z=y+unit+dh*rows
  c.fillStyle=fade(z,220,'#c8e0ff','#5e87ba','#203562')
  c.fillRect(x,z,w+1,740);snow(x,z,x+w,z,7)
  c.drawImage(art.fir,x+w-68,z-76,122,199)
 }
}
function snow(x,y,u,v,n=8){
 c.beginPath();c.moveTo(x,y+n);c.lineTo(u,v+n);stroke('#253453',n+6)
 stroke('#91b9e2',n+3);c.beginPath();c.moveTo(x,y+n*.48);c.lineTo(u,v+n*.48);stroke('#f4faff',n)
}
function garland(x,y,w,sag){
 c.save();c.translate(x,y)
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w*.5,sag*2,w,0);stroke('#112636',4);stroke('#9a652c',1.7)
 for(let j=0;j<w/20;j++){
  const t=(j+.5)/Math.ceil(w/20),u=w*t,v=4*t*(1-t)*sag+3,col=['#ffca69','#f78055','#80efd5','#ffefad'][j%4]
  halo(u,v,12,col+'99');dot(u,v,3.1,col);dot(u-1,v-1,1.3,'#fff3db')
 }
 c.restore()
}
function roof(g,s){
 const l=g.l,r=g.r,m=g.ridge,y=g.floor-g.rise*abs(m-g.x)/(m<g.x?r-m:m-l),v=y+g.rise
 const p=new Path2D('M'+l+' '+v+' L'+m+' '+y+' L'+r+' '+v+'v28H'+l+'Z')
 c.fillStyle=fade(y,g.rise+26,'#60374b','#294364','#112747');c.fill(p)
 c.save();c.clip(p)
 for(let i=0;i<10;i++){
  const b=y+i*11
  for(let a=l-12+(i%2)*11;a<r;a+=22){
   rect(a,b,21,12,5,(i%2)?'#475678':'#395175')
   rect(a+2,b,16,2,1,'#7389a8')
  }
 }
 c.restore()
 snow(l,v,m,y,11);snow(m,y,r,v,11)
 garland(l,v+15,r-l,24)
 for(const x of [l+17,r-16]){
  path('M'+x+' '+(v+4)+'v27','#7e2a32',8)
  path('M'+x+' '+(v+4)+'v27','#fff4c7',3)
 }
}
function ground(s,l,r,a,b,cliff=false){
 const w=r-l
 if(w<=0)return
 c.save();c.translate(l,Y)
 const curve='M-2 '+a+' C'+w*.43+' '+a+' '+w*.57+' '+b+' '+(w+2)+' '+b
 const shape=new Path2D(curve+'V'+H+'H-2Z')
 c.fillStyle=fade(min(a,b),440,'#e0f1fe','#93bce2','#506696','#102444');c.fill(shape)
 c.save();c.clip(shape)
 if(cliff){
  tile(c,art.ridge,[1,32,237,518],-10,a+18,w+22,498)
 }else{
  for(let i=0;i<21;i++){
   const u=(i*113.4)%w,v=a+(b-a)*u/w+21+i*13
   c.beginPath();c.moveTo(u-76,v+8);c.quadraticCurveTo(u,v,u+78,v+2)
   stroke(i%2?'#c1dbf64f':'#678ac52c',2+i%7)
  }
 }
 c.restore()
 path(curve,'#719dcc',17);path(curve,'#effaff',11)
 c.restore()
}
function pinebelt(s){
 // Overlapping parallax layers cover the joins below the snowfields.
 const base=Y+482
 if(H<base)return
 for(let j=0;j<2;j++){
  const pace=s.x*(1.015+.035*j),step=145+39*j
  for(let i=Math.floor(pace/step)-1;i*step-pace<W;i++){
   const x=i*step-pace,z=278+94*sin(i*7.63+j*34)
   const top=base+75+j*145-z*.34+35*sin(i*3.4)
   c.save();c.translate(x+step/2,top)
   c.scale(i%2?1:-1,1)
   c.drawImage(art.fir,-z*.32,0,z*.64,z)
   c.restore()
  }
 }
}
function platform(s,h,g,age){
 const {area:a}=s,{kind,style:j,floor:y}=g,x=X+g.x-s.x,l=X+g.l-s.x,r=X+g.r-s.x,w=r-l
 c.save();c.translate(0,Y)
 if((a===0||a===2)&&kind===0){
  c.save()
  for(let i=0;i<5;i++){
   const v=(s.t*.44+i*.2)%1
   c.globalAlpha=.23*(1-v)
   c.drawImage(art.clouds,4,1402,512,144,x-42-v*50+v*h.wind*57,g.y-22-v*120,84+110*v,33+39*v)
  }
  c.restore()
 }
 if(a===0){
  building(0,j,l,y+12,w,max(w*1.6,H-Y-y))
  roof({...g,l,r,ridge:X+g.ridge-s.x,x},s)
 }else if(a===1){
  if(g.ledge){
   const edge=x+g.half+12
   building(1,j,edge,g.tower,r-edge,H-Y-g.tower)
   snow(edge,g.tower,r,g.tower)
   const width=edge-l
   rect(l,y,width+9,16,5,'#39223a')
   rect(l,y,width+9,6,3,'#edb359')
   for(let i=0;i<3;i++){
    const u=l+width*i/3
    path('M'+u+' '+(y+13)+'q23 40 45 0','#482644',7)
    path('M'+u+' '+(y+13)+'q23 40 45 0','#ffcd77',2)
   }
   path('M'+l+' '+(y+9)+'L'+edge+' '+(y+85),'#342543',8)
   path('M'+l+' '+(y+9)+'L'+edge+' '+(y+85),'#d29a4c',2.4)
   for(const d of [0,18]){
    const top=g.tower+12+d
    path('M'+(edge+3)+' '+top+'L'+(l+10+d*3)+' '+(y-14),'#f2b856',2.5)
   }
  }else{
   building(1,j,l,y,w,H-Y-y);snow(l,y,r,y)
  }
 }else if(a===2){
  if(kind!==5)tile(c,art.blocks,blocks[3+j],l-4,y-2,w+8,w*.89+3)
  if(kind===3||kind===4){
   rect(l,y,w,12,4,'#aa663f');garland(l,y+8,w,17)
  }
  if(kind!==5)snow(l,y,r,y)
  else{
   const start=x>l+w*.5?l+12:r-71
   for(let i=0;i<4;i++)rect(start+i*17,y-28,8,33,3,'#783f2e')
   rect(start-3,y-24,66,7,2,'#a1633c');snow(start-2,y-28,start+62,y-28,4)
  }
 }else{
  const pontoon=kind===6,bounce=g.status==='hit'?sin(min(1,age/.54)*PI)*8:0
  if(pontoon){
   // Stationary nets are tied to a pier, distinct from the moving trawler.
   for(let z=0;z<16;z++){
    const u=x+sin(z*56+s.t)*w*.24
    rect(u-23,444+z*6,28+24*cos(z*11),2+z%3,2,z%2?'#ffbc625c':'#9bd1f458')
   }
   tile(c,art.blocks,blocks[7],l-6,y-24+bounce,w+12,111)
   snow(l,y+bounce,r,y+bounce)
   for(let j=0;j<5;j++)rect(l+j*34,431+sin(s.t*3+j)*4+6*j,70,2,2,'#c1f6ff9c')
   if(bounce)for(const sign of [-1,1])for(let i=0;i<11;i++)dot(x+sign*(w*.38+age*i*13),430-(42+i*10)*age+165*age*age,3,'#def8ffb7')
  }else{
   tile(c,art.blocks,blocks[kind===4?7:6],l-5,y-(kind===4?32:6),w+10,450-y+(kind===4?32:6))
   snow(l,y,r,y)
  }
 }

 c.restore()
}
// Local origin is the express opening. The platform sits beside the cabin,
// leaving the entire sky directly over the receiving basket open.
function aerial(s,h){
 c.save();c.translate(42,0)
 const cable=h.service==='cable'
 if(cable){
  // The haul rope runs above the team. Only the yoke descends to the car.
  const y=-(Y<430?Y-5:295)-h.last.y
  for(const b of [y,y+12]){
   c.beginPath();c.moveTo(-W,b);c.lineTo(W,b);stroke('#162447',6);stroke('#8a99be',2)
  }
  for(const x of [116,176]){
   dot(x,y+6,13,'#242642');dot(x,y+6,9,'#df972f');dot(x,y+6,4,'#502536')
   for(const [col,w] of [['#202846',9],['#c98a46',4]]){
    c.beginPath();c.moveTo(x,y+6);c.lineTo(146,-154);c.lineTo(x,-2);stroke(col,w)
   }
  }
  rect(103,-165,86,22,9,'#902132');stroke('#ffc069',3)
  garland(103,-158,86,16)
  tile(c,art.ridge,[218,292,346,200],80,-10,132,85)
 }else{
  for(const d of ['M96 -4L128 -55L119 -90','M193 -4L162 -55L173 -90','M109 -4L163 -58','M181 -4L127 -58']){
   path(d,'#45253a',5);path(d,'#eab573',2)
  }
  halo(145,-41,52,'#ffa740b0')
  path('M135 -34Q127 -46 146 -67Q164 -45 155 -34Z','#ff9f33',2,'#ffe48b')
  rect(124,-38,43,12,4,'#733527');stroke('#ffda76',2)
  // Shaded fabric gores, scalloped seams and the brass collar.
  c.save();c.translate(146,-130)
  const silk='M0 -79C-88 -79 -91 3 -43 49L-19 75H19L43 49C91 3 88 -79 0 -79Z'
  path(silk,'#59273b',5,fade(-79,150,'#ffb562','#d93432','#821531'))
  c.clip(new Path2D(silk))
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   path('M3 -79C52 -72 55 -2 13 75H25C83 -4 68 -78 3 -79Z','#e79037',1.6,fade(-79,150,'#fff6bc','#ffcf77','#c07634'))
   path('M0 -79C21 -61 19 34 5 75','#ffb357',2)
   path('M0 15Q33 52 67 -2M0 20Q33 57 67 3','#ffda79',3)
   c.restore()
  }
  const glow=c.createRadialGradient(-21,-39,3,-15,-32,111)
  glow.addColorStop(0,'#fff3c476');glow.addColorStop(.5,'#ffba5600');glow.addColorStop(1,'#461230aa')
  rect(-80,-80,160,160,1,glow);c.restore()
  shine(146,-138,14,'#fff2a9')
  for(const x of [90,146,202]){dot(x,-121,5,'#af5323');dot(x,-123,4,'#ffdf72')}
  rect(126,-60,40,9,4,'#f8bc4e');stroke('#8b4028',2)
  rect(82,-7,126,80,16,fade(-7,74,'#edb557','#9e4a27','#572136'));stroke('#462333',4)
  for(let j=0;j<8;j++)for(let k=0;k<7;k++)rect(86+14*j,6+8*k,12,6,3,(j+k)%2?'#be6734':'#da8543')
  for(const x of [97,184])rect(x,0,8,68,3,'#662737')
  snow(82,-8,207,-8);garland(84,5,119,29)
  tile(c,art.ridge,[290,134,50,50],123,19,46,46)
 }
 c.restore()
 // A low chock and a parcel support the raised right edge of the basket.
 path('M-65 80L63 41L94 80Z','#582235',3,fade(40,40,'#e7a54b','#873733'))
 tile(c,art.cargo,[27,3,207,232],58,33,43,49)
 tile(c,art.cargo,[259,24,302,205],89,49,47,32)
 rect(-66,79,313,13,6,fade(79,13,'#ffdc7b','#be6330','#421a2a'));stroke('#52253a',3)
 for(const x of [-51,52,107,217])dot(x,85,2.5,'#ffe8a4')
 garland(-60,92,164,14)
}
function expressTrain(s,h,l){
 const y=111
 c.save();c.translate(0,y)
 const base=X+h.last.x-s.x+carriage(s,h).dx
 const offset=-s.x
 for(let x=-base+offset%187;x<W-base;x+=187){
  c.save();c.translate(x,0)
  path('M0 0H187V560H166V118C166 7 21 7 21 118V560H0Z','#132343',4,fade(0,240,'#736076','#344266','#17284c'))
  path('M21 165V118C21 7 166 7 166 118V165','#99785f',6)
  for(let j=0;j<11;j++)rect(-16,21+j*22,32,19,3,j%2?'#4b4966':'#61536b')
  garland(0,10,187,26);snow(0,0,187,0,6)
  c.restore()
 }
 rect(-base,-4,W,6,1,'#80522e')
 c.restore()
 for(let x=l+34;x<90;x+=56){
  dot(x,88,20,'#341c30');dot(x,88,16,'#a42725')
  c.save();c.translate(x,88);c.rotate((s.x+base)/19)
  for(let i=0;i<4;i++){c.rotate(PI/4);path('M-15 0H15','#ecad54',2.5)}
  dot(0,0,5,'#ffdc71');c.restore()
 }
 rect(l,68,93-l,16,4,fade(68,17,'#ffdd8b','#ae2a26','#682134'));stroke('#452238',2)
 for(let x=l+10;x<87;x+=20)dot(x,74,2,'#ffe39b')
 tile(c,art.ridge,[235,48,330,204],84,-10,170,121)
 halo(238,32,32,'#ffd15987')
 for(let i=0;i<14;i++){
  const u=(s.t*(h.whistle?1.6:1)+i/14)%1
  halo(219-(h.whistle?141:86)*u,-4-67*u+sin(i)*5,13+(h.whistle?38:22)*u,'#e4ebf7'+Math.round(178*(1-u)).toString(16).padStart(2,'0'))
 }
}
// Paint the vessel and its reflection from the same local scene. The hull
// meets the flat water plane at y=139, the cargo deck at y=68.
let boatCanvas
function trawler(s,h,l){
 if(!boatCanvas){boatCanvas=document.createElement('canvas');boatCanvas.width=760;boatCanvas.height=560}
 const main=c
 c=boatCanvas.getContext('2d')
 c.setTransform(2,0,0,2,188,262);c.clearRect(-94,-131,380,280)
 c.lineCap='round';c.lineJoin='round'
 for(const [col,n] of [['#352637',7],['#d09250',3]]){
  path('M158 20V-101M122 -54H199',col,n)
 }
 path('M110 6L158 -93L229 34M124 -54L102 24M197 -54L217 15','#f2c181',1.6)
 flag(s,158,-125,h.wind);garland(123,-54,75,20)
 path('M84 11L222 8L235 73H79Z','#33223a',4,fade(6,70,'#bd4028','#8c2626','#3c1727'))
 for(let j=0;j<8;j++)rect(88,11+j*8,135,2,1,'#501629')
 for(const x of [100,144,188]){
  rect(x-4,13,38,43,8,'#f8b864');stroke('#612731',3)
  rect(x,17,30,34,5,fade(15,36,'#e74e21','#ffbd4b','#fff5ac'));stroke('#75252a',3)
  rect(x+13,18,3,32,1,'#853129');rect(x,29,30,3,1,'#712634')
  rect(x-5,52,41,4,2,'#ffdf93')
  halo(x+16,34,40,'#ffc36767')
 }
 path('M80 9Q131 -1 231 4L232 13H78Z','#4b2942',3,fade(2,13,'#ebaf59','#7e3426'))
 path('M80 6Q167 -4 231 3','#a3d5fa',9);path('M79 3Q173 -6 232 0','#f6fdff',6)
 for(const x of [90,229]){
  rect(x-4,26,8,12,2,'#ffe09b');stroke('#562736',1.5)
  halo(x,29,29,'#ff9d3699')
 }
 rect(86,58,153,9,3,'#913321')
 const hull=new Path2D('M-75 68Q138 76 256 50Q241 112 205 137Q108 147 -46 137Q-73 113 -75 68Z')
 c.fillStyle=fade(56,84,'#af5e35','#932733','#581e2e','#17273d');c.fill(hull);stroke('#14263d',5)
 c.save();c.clip(hull)
 for(let j=0;j<7;j++){
  c.save();c.translate(0,j*10)
  path('M-79 68Q138 79 260 50','#491f2d',3)
  path('M-79 70Q138 81 260 52',j%2?'#d2714777':'#eeaa7777',1.5);c.restore()
 }
 path('M-80 121Q125 146 253 94','#a94430',11)
 path('M-80 117Q125 142 253 90','#ffc26d',2)
 path('M-60 77L-42 143M223 60L196 144','#331b2b',6)
 const tint=c.createLinearGradient(-72,0,256,0)
 tint.addColorStop(0,'#42c1ff42');tint.addColorStop(.3,'#00204e00');tint.addColorStop(.78,'#ff9c4e24');tint.addColorStop(1,'#43e5d832')
 c.fillStyle=tint;c.fillRect(-80,50,350,99);c.restore()
 path('M-76 69Q100 81 254 53','#603332',10)
 path('M-76 67Q100 79 254 51','#ffcd76',5)
 path('M-77 65Q77 76 253 49','#ddf8ff',5)
 for(const x of [-19,20,59,96,170]){
  const y=99-x*.047
  dot(x,y,10,'#572231');dot(x,y-1,8,'#dfa459');dot(x,y,6,'#321e38')
  dot(x,y-1,4.2,'#ffcf66');halo(x,y,18,'#ffb04550')
 }
 for(const x of [-51,134,211]){
  const y=x<0?93:x===211?72:86
  dot(x,y,16,'#572235');dot(x,y,14,'#ffead0');dot(x,y,8,'#562336')
  for(let i=0;i<4;i++)dot(x+11*sin(i*PI/2),y+11*cos(i*PI/2),3.4,'#d62c21')
 }
 c=main
 c.save()
 for(let j=0;j<32;j++){
  const d=j*4
  c.globalAlpha=.45*(1-j/33)
  c.drawImage(boatCanvas,0,526-6*j,760,7,-94+sin(j*7+s.t*4)*(2+j*.45),139+d,380,4.3)
 }
 c.restore()
 c.drawImage(boatCanvas,-94,-131,380,280)
 const wake=h.whistle?1.4:1
 for(let j=0;j<55;j++){
  const f=(s.t*1.56+j*.31)%1
  const x=j%3?l+34-f*116*wake:218-f*63
  rect(x,135+sin(j*37)*5+f*17,18+14*cos(j),2,1,'#b2faff96')
  if(j%4===0)rect(112+sin(j*21+s.t)*72,145+j*2.2,43,2,2,'#ffcb785c')
  dot(x+14,134-31*f*(1-f)*wake+sin(j)*5,2*(1-f),'#dcffffad')
 }
 path('M-50 137Q-5 143 87 139T210 133','#a1e8ffbc',3)
}
function vehicle(s,h){
 if(h.i>s.i||h.i<s.i-1||h.status&&s.t-h.when>.86)return
 const g=h.last,a=h.goals[0],{dx,dy}=carriage(s,h),x=X+g.x-s.x+dx
 const alpha=h.status?(.86-s.t+h.when)*3.7:s.coast?(s.t-s.coast.start-.48)*3:1
 if(alpha<=0)return
 if(x<-270||x>W+285)return
 c.save()
 c.globalAlpha=min(1,alpha)
 if(h.sky&&a!==g){
  const l=X+a.x-s.x-91,y=Y+a.floor
  if(h.area<2){
   building(h.area,0,l,y,182,H-y+32)
   for(const j of [-1,1]){
    const left=l+(j===1?182:-154),top=y+101+(j+1)*32
    building(h.area,1+(h.seed+j)%2,left,top,154,H-top+38)
    snow(left,top,left+154,top)
   }
  }
  else if(h.area===2)tile(c,art.ridge,[0,16,234,545],l,y,182,423)
  else tile(c,art.blocks,blocks[7],l,y-17,182,467-a.floor)
  snow(l,y,l+182,y)
  receiver(s,h,a)
 }
 c.translate(dx,dy)
 c.save();c.translate(X+g.x-s.x,Y+g.y)
 if(h.sky)aerial(s,h)
 else if(h.service==='boat')trawler(s,h,-75)
 else expressTrain(s,h,-75)
 c.restore()
 receiver(s,h,g)
 c.restore()
 if(!h.sky&&a!==g){
  // The public box is on a fixed station platform or pier. The vehicle
  // passes it without dragging the second target along.
  const u=X+a.x-s.x,y=Y+a.floor
  c.save()
  c.globalAlpha=min(1,alpha)
  if(h.area===3)tile(c,art.blocks,blocks[7],u-85,y-19,170,467-a.floor)
  else{
   rect(u-85,y,170,41,4,fade(y,44,'#a35233','#471d32'));stroke('#342033',4)
   for(let i=-78;i<80;i+=18)rect(u+i,y+8,12,29,2,'#cc8142')
   rect(u-85,y+27,170,7,2,'#7e3d31')
   garland(u-77,y+7,154,20)
  }
  snow(u-85,y,u+85,y)
  receiver(s,h,a);c.restore()
 }
}
function district(s){
 // The painted road between delivery addresses uses continuous facades, ridges and water.
 const a=s.area,ox=X-s.x
 if(a===2){
  c.fillStyle=fade(Y+316,490,'#192c4f00','#263c5e','#0c1835')
  c.fillRect(0,Y+316,W,H)
 }
 let prev={r:-520,floor:378,kind:5}
 const foot=g=>g.floor+(g.kind===5?0:(g.r-g.l)*.89)
 for(const h of s.houses)for(const g of h.goals){
  if(h.service){prev={r:h.exit+105,floor:330,kind:5,service:true};continue}
  const l=ox+prev.r,r=ox+g.l,w=r-l
  if(l<W+200&&r>-270){
   if(a<2&&w>34&&h.goals[0]===g){
    c.save();c.globalAlpha=.81
    for(const [j,block] of h.street.entries()){
     const x=ox+block.x,step=block.w,v=block.y
     building(a,(h.seed+j)%6,x-3,Y+v,step+6,H-Y-v+52)
     snow(x,Y+v,x+step,Y+v)
     if(j%2===0)garland(x,Y+v+20,step,27)
    }
    if(a===1)garland(l,Y+prev.floor+4,w,70)
    c.restore()
   }
   if(a===2){
    const b=foot(prev),v=foot(g)
    if(prev.service&&w>0)ground(s,l-250,l,b+260,b)
    if(w>0){
     const m=(l+r)/2,low=max(v,b)+65
     ground(s,l,m,b,low);ground(s,m,r,low,v)
     for(let j=1;j<=5;j++){
      const t=j/6,u=l+t*w,size=135+99*(1+sin(j+h.seed)),z=low+(t<.5?b-low:v-low)*abs(1-t*2)
      c.drawImage(art.fir,u-size*.31,Y+z-size+35,size*.62,size)
     }
    }
   }
   if(a===3&&w>275){
    const x=l+w*.49
    c.save();c.translate(x,Y+430+3*sin(s.t+x*.003));c.scale(.78,.78);c.globalAlpha=.78
    path('M0 -146V0','#452439',6)
    path('M-5 -135 Q-39 -110 -82 -40 L-5 -52Z','#863644',2,fade(-125,110,'#ffdda8','#b43a36'))
    path('M5 -122 Q18 -61 63 -40 L5 -49Z','#967a59',2,fade(-120,100,'#fff4cf','#ce7848'))
    flag(s,0,-161,h.wind)
    tile(c,art.blocks,blocks[8],-100,-53,200,65);c.restore()
   }
  }
  if(a===2&&r<W+200&&ox+g.r>-200){
   ground(s,r,ox+g.r,foot(g),foot(g),g.kind!==5&&g.style===0)
   if(prev.r===g.l&&foot(g)>foot(prev))c.drawImage(art.fir,r-60,Y+foot(g)-164,111,183)
  }
  prev=g
 }
 for(const h of s.houses)for(const g of h.goals){
  if(h.service){if(g===h.last)vehicle(s,h);continue}
  if(g.r+ox<0||g.l+ox>W)continue
  platform(s,h,g,s.t-g.when)
  receiver(s,h,g)
 }
}
const giftLid=[29,63,203,73]
function snowmanBody(a,y){
 c.save();c.translate(0,y)
 // Rounded snow, scarf and two branches on the downhill side of the bank.
 c.scale(min(1,a/60),1)
 c.beginPath();c.ellipse(1,68,79,12,0,0,PI*2);c.fillStyle='#5885b388';c.fill()
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  path('M44 33Q62 22 80 -14M73 1L91 -2M65 11L64 -6','#542e27',5)
  path('M44 32Q62 21 79 -14M73 0L90 -3','#b17742',2)
  c.restore()
 }
 const g=c.createRadialGradient(17,13,6,0,11,75)
 g.addColorStop(0,'#fff6e4');g.addColorStop(.53,'#f9faff');g.addColorStop(.84,'#b3cdf1');g.addColorStop(1,'#6285ba')
 c.beginPath();c.ellipse(0,33,57,45,0,0,PI*2);c.fillStyle=g;c.fill()
 path('M-42 -9 Q0 9 42 -9L44 6Q0 23 -44 7Z','#81253c',2,fade(-9,25,'#da1627','#fc6442','#a91028'))
 path('M23 8Q26 32 50 43','#8b192e',20)
 path('M23 8Q26 32 50 43','#e92f2a',15)
 path('M33 41L45 27M23 28L37 19','#ffcb67',4)
 for(const v of [26,44,60]){dot(-6,v,5,'#263353');dot(-4,v-1,1.6,'#ccdeec')}
 path('M-67 68Q-6 81 71 66','#eefaff',9)
 c.restore()
}
function receiver(s,h,g){
 const x=X+g.x-s.x,y=Y+g.y,m=g.half,a=m+LIP,age=s.t-g.when,hit=g.status==='hit'
 const active=target(s)===h&&!s.coast,kind=g.kind,sy=[9,12,5,11,7,10,10,7,7][kind]
 c.save();c.translate(x,y)
 if(g.angle)c.rotate(-g.angle)
 if(!active&&!g.status)c.globalAlpha*=.67
 if(hit){
  const pop=sin(min(1,age/.42)*PI)
  c.translate(0,pop*(kind===5?-20:kind===6?8:-6))
  c.scale(1+pop*.1,1-pop*.1)
  if(kind===3||kind===7)c.rotate(sin(age*17)*.09*pop)
 }else if(g.status)c.rotate(sin(17*age)*max(0,1-age*2)*.16)
 if(kind===5)snowmanBody(a,g.floor-g.y-3)
 tile(c,art.receivers,openings[kind],-a,-sy,2*a,(g.depth??g.floor-g.y)+sy+3)
 if(hit&&(kind===2||kind===4))tile(c,art.cargo,giftLid,-a-3,-14,2*a+6,25)
 if(active){
  const col=g.tip?'#ffcf42':'#91f9ee'
  c.fillStyle=fade(-50,56,col+'00',col+'5a')
  c.fillRect(-m,-50,m*2,54)
  c.beginPath();c.ellipse(0,3,m,10,0,0,PI*2)
  c.fillStyle='#251537';c.fill();stroke('#25142b',8);stroke(col,4.1)
  for(const side of [-1,1]){halo(side*m,3,21,col+'a1');shine(side*m,3,6,'#fffcd1')}
  const v=-42+sin(s.t*5)*3
  if(g.special&&h.sky&&(s.ball||g.x-s.x+carriage(s,h).dx<218)){
   if(g.tip)label('×2',0,37,25,'#fff1a1','#702016')
   c.restore();return
  }
  if(g.tip){
   rect(-36,v-20,72,35,16,'#83351a');stroke('#ffe88b',3)
   label('×2',0,v-3,27,'#fff1a1','#702016')
   shine(-26,v-3,5,'#ffe470');shine(26,v-3,5,'#ffe470')
  }else{
   c.beginPath();c.moveTo(-13,v-6);c.lineTo(0,v+5);c.lineTo(13,v-6)
   stroke('#162d4c',14);stroke(col,8)
  }
 }
 c.restore()
}
// Paint bent fir sprays in perspective on two independent transparent layers.
const garlands=[]
function wreath(front){
 if(garlands[+front])return garlands[+front]
 const a=document.createElement('canvas'),old=c
 a.width=480;a.height=285;c=a.getContext('2d');c.scale(3,3);c.translate(80,39);c.lineCap='round'
 const rnd=random(445+front),sign=front?1:-1
 c.beginPath();c.ellipse(0,0,54,19,0,front?0:PI,front?PI:2*PI);stroke('#122e36',20);stroke('#2d6945',17)
 for(let j=0;j<79;j++){
  const u=j*PI/78,x=54*cos(u),y=19*sin(u)*sign
  c.save();c.translate(x,y);c.rotate(Math.atan2(sign*19*cos(u),-54*sin(u)))
  for(let z=0;z<15;z++){
   const v=(rnd()-.5)*16
   c.beginPath();c.moveTo(-4,v*.46);c.lineTo(3+8*rnd(),v*1.36)
   stroke(['#0e3641','#2f7546','#498853','#79a46a','#17503e'][z%5],1.5)
  }
  c.restore()
  if(j%9===4){
   dot(x,y,4.5,'#9c1128');dot(x-1,y-1,3,'#ed3926');dot(x-2,y-2,1.3,'#ffeda0')
  }else if(j%7===3){
   halo(x,y,11,'#ffb22fb9');dot(x,y,2.7,'#fff7b3')
  }
 }
 if(front){
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   path('M33 15Q29 18 31 25','#ffcf61',2)
   path('M25 32Q26 21 31 21Q36 21 38 32L40 34H23Z','#85361e',1,fade(20,14,'#ffeb92','#d88618','#ffd877'))
   dot(31,35,2.1,'#ffc038')
   path('M0 17Q20 6 21 12L20 23Q15 29 0 17M2 21L16 38L14 31L21 32L8 17Z','#862332',1.4,fade(12,17,'#ff7340','#ac0d28','#ef2522'))
   c.restore()
  }
  dot(0,18,6,'#df1625');dot(-1,16,2.5,'#ff8344')
 }
 c=old;garlands[+front]=a;return a
}
function ring(s,h,front){
 const r=h?.ring
 if(!r||s.coast)return
 const x=X+r.x-s.x,y=Y+r.y,t=s.t-r.when
 if(x<-80||x>W+80||t>.6)return
 c.save();c.translate(x,y)
 if(x<X+77&&!(t>=0))c.globalAlpha=max(.12,(x-X)/77)
 if(t>=0){
  c.globalAlpha=min(1,(.6-t)*3);c.rotate(.12*sin(t*24)*(1-t/.6))
  if(front){
   for(let j=0;j<18;j++)shine(cos(j*2.4)*(54+t*88),sin(j*2.4)*(18+t*76),5,'#ffe37b')
   label('穿环',0,57+t*35,22,'#fff5a7')
  }
 }
 c.drawImage(wreath(front),-80,-39,160,95)
 if(!front)for(let j=0;j<5;j++){
  const a=s.t*.9+j*1.257
  shine(59*cos(a),20*sin(a),3+sin(s.t*7+j),'#fff7b5')
 }
 c.restore()
}
function mist(s,front){
 const h=target(s)
 if(!h||!(h.level%2))return
 const a=s.area
 c.save()
 function belt(length,y,height,v,alpha,offset){
  let x=((s.drift*v-s.x*.06+offset)%length+length)%length
  c.globalAlpha=alpha
  for(x-=length;x<W;x+=length)c.drawImage(art.clouds,4,1402,512,144,x-40,y+13*sin(s.t*.45),length+80,height)
 }
 cloudGroups(c,art.clouds,s,W,Y,front)
 if(!front){
  belt(1140,Y-340,325,.19,[.18,.25,.33,.25][a],-87)
  belt(850,Y+75,297,.33,[.08,.12,.21,.32][a],320)
 }else{
  if(a===2||a===3)belt(930,Y+(a===3?270:194),235,1.2,a===3?.29:.24,-290)
  frontCloud(c,art.clouds,s,h,X,Y)
 }
 c.restore()
}
function snowflakes(s){
 const level=s.level,wind=target(s)?.wind||0,storm=level===5
 windLines(c,s,wind,W,H,X,Y)
 const budget=c.canvas.width*c.canvas.height>3200000?.76:1
 const n=round([0,290,0,0,40,920,0,112][level]*budget*min(1.26,W/960+.24))
 c.save()
 for(let layer=0;layer<3;layer++){
  c.beginPath()
  for(let i=layer+1;i<=n;i+=3){
   const f=.72+layer*.37+(i%7)/16,phase=s.t*2.8+i*37
   const x=((i*317.23+s.drift*f*(storm?2.8:1.25)+13*sin(phase))%(W+64)+W+64)%(W+64)-32
   const y=(i*i*37.71+s.t*f*(74+i%43))%(H+150)-75+(storm?56:10)*sin(phase+x*.005)
   const tail=i%5===0?1:.19
   const vx=tail*wind*(storm?2.55:1.1)*f,vy=tail*(3*f+(storm?5:1)*cos(phase+x*.005))
   c.moveTo(x,y);c.lineTo(x-vx,y-vy)
  }
  stroke(['#d2ecff59','#d9f6ff81','#fbffffb8'][layer],[1.8,2.7,4.2][layer])
 }
 for(let j=0;j<(storm?48:n?7:0);j++){
  const x=(j*111.4+s.drift*3+1000*W)%W,y=(j*j*69+s.t*143)%H
  halo(x,y,5+j%9,'#effaff99')
 }
 if(storm)for(let j=0;j<3;j++){
  const x=((s.drift*3+j*480)%1550+1550)%1550
  c.globalAlpha=.32;c.drawImage(art.clouds,4,1402,512,144,x-320,Y+240+sin(j*24+s.t)*60,580,142)
 }
 c.restore()
}
function aim(s,h){
 const info={},pts=prediction(h,s.x,s.q,s.t,info),cut=pts.length/info.length
 if(pts.length<2)return
 // Project the spread between neighbouring releases onto the normal of
 // the centre curve. A soft, translucent ribbon, with no landing marker.
 const ribbon=pts.map(([u,v,a,b,d,e],i)=>{
  const before=pts[max(0,i-1)],after=pts[min(i+1,pts.length-1)]
  const dx=after[0]-before[0],dy=after[1]-before[1],l=Math.hypot(dx,dy)||1
  const nx=-dy/l,ny=dx/l,f=i/(info.length-1)
  const spread=abs(nx*(d-a)+ny*(e-b))
  const width=6+f*(h.level%2?16:9)+min(43,spread*.53)
  return {x:X+u-s.x,y:Y+v,nx,ny,width,f}
 })
 const first=ribbon[0],end=ribbon[ribbon.length-1]
 c.save();c.globalAlpha=s.held?1:s.t-s.withdrawn<.26?.62*(s.t-s.withdrawn)/.26:.62
 for(const [size,alpha,color] of [[1.24,.23,'83,15,54'],[1,.53,'255,96,111'],[.72,.28,'255,162,139'],[.4,.32,'255,215,164']]){
  const g=c.createLinearGradient(first.x,first.y,end.x,end.y)
  for(const [at,k] of [[0,1],[.3,.86],[.64,.58],[.86,.32],[1,0]]){
   const mist=info.veil?info.veil*min(1,max(0,(at-info.edge/info.length+.12)/.22)):0
   const opacity=alpha*(k+(at<1?(1-cut)*(1-k):0))*(1-mist)
   g.addColorStop(at,'rgba('+color+','+opacity+')')
  }
  c.beginPath()
  for(const sign of [1,-1])for(let j=0;j<ribbon.length;j++){
   const {x,y,nx,ny,width,f}=ribbon[sign>0?j:ribbon.length-1-j]
   const r=sign*width*size*(1+.051*sin(f*17-s.t*5+sign))
   c.lineTo(x+r*nx,y+r*ny)
  }
  c.fillStyle=g;c.fill()
 }
 for(const sign of [1,-1]){
  c.beginPath()
  for(const {x,y,nx,ny,width,f} of ribbon){
   const d=width*sign*(.58+.17*sin(s.t*5-f*13+sign))
   c.lineTo(x+d*nx,y+d*ny)
  }
  const g=c.createLinearGradient(first.x,first.y,end.x,end.y)
  g.addColorStop(0,'#ffe5aeeb');g.addColorStop(.62,'#ffb79996');g.addColorStop(1,'#ff968200')
  stroke(g,1.9)
 }
 c.restore()
}
function gauge(s){
 const q=s.q,x=198*q
 c.save();c.translate(X-107,Y-246)
 rect(-7,-15,212,30,15,'#552036');stroke('#351932',5);stroke('#ffefae',3.2)
 c.save();c.clip()
 for(let j=-19;j<218;j+=17)path('M'+j+' 17l16 -34','#fff1db',8)
 c.restore()
 rect(-2,-10,202,20,10,'#142446');stroke('#823128',2)
 if(x>1)rect(0,-8,x,16,min(x/2,8),fade(-8,16,'#fffeb7','#ffd553','#ed8620'))
 for(const u of [49.5,99,148.5])rect(u-1.5,-8,3,16,1,'#fff6c9')
 halo(x,0,20+q*10,'#ffae39ac')
 c.beginPath()
 for(let j=0;j<10;j++){const r=j%2?8:16;c.lineTo(x+r*sin(j*PI/5),-r*cos(j*PI/5))}
 c.closePath();c.fillStyle='#ffcf32';c.fill();stroke('#8d3213',4);stroke('#fff5b2',2)
 if(q>.95)shine(x,0,18,'#fff9d8')
 label((s.aim%(2*HALF)>HALF?'↓ ':'↑ ')+round100(q)+'%',260,0,23,'#fff4b8','#14213f')
 c.restore()
}
function round100(q){return Math.round(q*100)}
function missReason(s,order,g,e){
 if(e.why==='pass')return order.service?'已离站':'错过了'
 if(order.velocity&&g.special&&e.dx<0&&e.why!=='roof')return '没追上 · 再用力些'
 if(e.why==='rim')return '差一点！'
 if(e.why==='wall')return '碰到篮边了'
 if(e.why==='roof'){
  if(g.special)return order.sky?'碰到吊舱了':s.area===3?'碰到船舱了':'撞到车厢了'
  return s.area===3?'碰到码头了':order.velocity?'撞到站台了':'撞到屋顶了'
 }
 if(order.sky&&g.special)return e.dx>0?'抛远了':'再抛高些'
 return e.dx<0?'差一点 · 太近':'太远了'
}
function result(s,h,order){
 const e=h.effect,t=s.t-h.when,hit=h.status==='hit'
 if(!e||t>1.08)return
 const pose=h.special?carriage(s,order):{dx:0,dy:0}
 const x=X+h.x-s.x+pose.dx,y=Y+h.y+pose.dy
 c.save();c.globalAlpha=min(1,(1.08-t)*3.6)
 const col=!hit?'#ff8074':e.tip?'#ffcc36':'#72ffbe'
 halo(x,y,h.half+32,col+'91')
 c.beginPath();c.ellipse(x,y+3,h.half+sin(t*9)*3,10+5*t,-(h.angle||0),0,PI*2)
 stroke(col+'59',13);stroke(col,5)
 const rnd=random(h.seed)
 if(hit||e.impact){
  const px=hit?x:X+e.impact.x-s.x,py=hit?y:Y+e.impact.y
  for(let i=0;i<(e.tip?52:e.perfect?41:23);i++){
   const u=px+(rnd()-.5)*324*t,v=py-(rnd()*185+103)*t+t*t*248
   if(v>py+35)continue
   const color=hit?['#ffeca3','#ff7863','#fffad3','#70ffcd'][i%4]:'#e1f9ff'
   if(i%3)dot(u,v,2+rnd()*2,color)
   else shine(u,v,6-3*t,color)
  }
  if(e.fever&&hit)for(let j=0;j<24;j++){
   const u=x-63+sin(j*2.4)*t*142,v=y-100+cos(j*2.4)*t*142
   shine(u,v,5-3*t,j%3?'#ffe371':'#ff9384')
  }
 }
 const lx=min(W-111,max(111,x-26)),ly=order.sky&&h.special?Y+197-35*t:max(Y+27,y-67-38*t)
 const why=missReason(s,order,h,e)
 label(hit?(e.perfect?'完美':'送达')+' +'+e.points:why,lx,ly,hit?28:23,hit?'#ffe580':'#ffdfd7')
 if(hit)label([e.ring?'穿环 +180':e.tip?'小费 +'+e.tip:e.distance?'远投 +'+e.distance:'',e.combo>1?e.combo+' 连击':''].filter(Boolean).join(' · '),lx,ly+30,19,'#fff9df')
 c.restore()
}
export function paint(s){
 c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.lineCap='round';c.lineJoin='round'
 landscape(s);mist(s,false)
 const h=target(s)
 if(ready(s))aim(s,h)
 mist(s,true);snowflakes(s)
 district(s)
 ring(s,h,false)
 c.save();c.translate(X,Y+1)
 for(let i=0;i<(s.fever?72:32);i++){
  const a=(i*.173+s.t*1.47)%1,x=-73-a*242,y=-24+sin(7*a+s.t*4)*a*28+cos(i*19)*a*43
  const r=(1-a)*(i%6+1)*(s.fever?1.65:.73)
  if(i%4&&!s.fever)dot(x,y,r*.63,'#ffedbcab');else shine(x,y,r,'#ffea99')
 }
 team(c,art,s);c.restore()
 if(h&&!s.ball){
  const p=grip(s),a=s.coast?min(1,(s.t-s.coast.start)/s.coast.duration):1
  c.save();c.translate(X+p.x,Y+p.y)
  c.globalAlpha=min(1,max(0,(a-.22)*9));c.scale(.56+.44*a,.56+.44*a)
  halo(0,0,36,'#ffdd69aa');parcel(c,art,null,s.type,s.t,p.x);c.restore()
 }
 for(const b of [...s.falls,s.ball]){
  if(!b)continue
  if(b===s.ball)for(const [i,[x,y]] of b.trail.entries())dot(X+x-s.x,Y+y,i*.8,'#ffe690b9')
  c.save();c.translate(X+b.x-s.x,Y+b.y)
  if(b!==s.ball)c.globalAlpha=max(0,1-(b.age-b.since)*3.4)
  halo(0,0,37,'#ffec8b9a');parcel(c,art,b,s.type,s.t);c.restore()
 }
 ring(s,h,true)
 for(const a of s.houses)for(const g of a.goals)if(g.status)result(s,g,a)
 if(s.held)gauge(s)
 if(s.area===2)pinebelt(s)
 if(s.area===2||s.area===0){
  for(let i=-1;i*232<W;i++){
   const u=i*232-s.x*1.03%232,z=min(H-Y-421,230+70*sin(i*13.3))
   if(z>70)c.drawImage(art.fir,u,H-z,212,345)
  }
 }
}
export function badge(canvas,type){
 const ctx=canvas.getContext('2d')
 canvas.width=100;canvas.height=100
 ctx.translate(50,61);ctx.scale(1.78,1.78);parcel(ctx,art,null,type,0)
}
