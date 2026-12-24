// Save-compatible art IDs 0..7. 20..23 are instant rewards, 24 is the wandering sigil.
export const hands=['御剑术','桃木剑','惊雷刀','赤焰刀','寒霜剑','沧浪剑','逐风刃']
export const colors=['#ffd78a','#ffdda0','#94e4ff','#ff9553','#b2faff','#66ccff','#78f7cb']
export const handInfo=['飞剑追敌，自动穿透','三连斩，终结技重击','每轮引雷，连续命中增伤','扇形火浪，持续灼烧','积寒冻结，碎冰必暴','挥出水刃，命中回春','疾斩击退，闪后追斩']
// base power, cadence, length and sector in degrees
export const blades=[[0,0,0,0],[43,.54,95,135],[36,.5,97,128],[55,.68,110,158],[36,.52,102,144],[41,.56,101,147],[28,.365,92,134]]
export const arts=['桃木飞剑','五雷符','八卦镜','三昧火','镇魂铃','吞天壶','招魂幡','纸人术']
export const pairs=['天雷剑阵','离火八卦阵','万鬼归墟','阴兵借道']
export const secrets=['飞剑命中引落天雷','铜镜在身边点燃火径','铃声引爆壶中漩涡','纸兵列阵，横穿鬼群']
export const titles=[...arts,'破煞','疾书','踏风','慧眼','贯日','分光','广域','回响','引灵','长生','甘露','余烬','还阳散','聚灵','一鼓作气','护命符','朱砂符',
 '疾刃','开山','横扫','破军','罡气护体','游身','守势','反震','御风','追魂','连发','缩地诀','惊鸿','乘胜','定心']
const notes=[
 '全伤害 +16%','法器间隔 −11%','移速 +12%','双倍暴击率 +11%','飞剑额外穿透 1 只','每轮额外发射 1 剑','法术半径 +12%','鸣锣冷却 −2 秒','拾取半径 +45','生命上限 +25，回复 25','每 5 秒回复 2 点生命','击杀有 12% 概率爆燃',
 '立即回复 35 点生命','收回所有灵火，伤害 +4%','立即鸣锣并重置冷却','获得 6 秒无敌','符纸追敌附身，连环爆破',
 '近战间隔 −11%','近战半径 +16','挥击角度 +25°','终结技伤害 +45%','有效斩击转为一秒护盾','两秒内斩击或闪避积累身法','正面格挡，迎击闪避可弹反','格挡击退并反击周身','飞剑提速 18%，转向更快','飞剑击杀后追击新目标','飞剑有 12% 几率连发','缩地冷却 −0.45 秒','完美闪避后下次直击必暴且获盾','连斩命中后两秒攻速 +15%','完美闪避时额外返还 0.8 秒冷却'
]
const traits=[
 [['剑意','飞剑命中伤害 +5'],['剑雨','每轮额外发射 1 剑'],['灵犀','最后一剑伤害翻倍'],['疾御','御剑出招间隔 −15%']],
 [['正气','斩击伤害 +25%'],['连山','终结技引发剑气震荡'],['寸劲','近身斩击伤害 +40%'],['剑心','重击命中回复 2 点生命']],
 [['双霆','每轮额外落雷一次'],['雷引','落雷向附近连锁'],['天罚','暴击追加一次雷击'],['蓄电','追击同一目标增伤上限翻倍']],
 [['焦土','灼烧延长 1 秒'],['烈焰','灼烧叠加，最多三层'],['焚身','燃烧中的敌人死亡时爆炸'],['燎原','灼烧跳向附近敌人']],
 [['凝霜','一击即可积满寒气'],['长冬','冻结时间 +0.6 秒'],['碎玉','碎冰时造成范围伤害'],['雪崩','碎冰令附近敌人积寒']],
 [['润泽','命中恢复量翻倍'],['潮生','半血以下恢复再翻倍'],['映月','过量治疗转成短暂护盾'],['回流','终结技引发回流水刃']],
 [['长风','击退距离 +55%'],['破空','风刃额外延伸 32 步'],['燕返','缩地后的追斩伤害翻倍'],['风眼','终结技产生聚敌旋风']]
]
export const special=(hand,i)=>40+4*hand+i
traits.flat().forEach(([n,d])=>{titles.push(n);notes.push(d)})
export const isArt=k=>k<8||k===24
export const isInstant=k=>k===103||k>=20&&k<=23
// Extra passive arts, exclusive sequence modifiers, and one-off armory cards.
const extra=[
 ['横江','轻斩扇面 +22°'],['连斩','轻斩间隔缩短 8%'],['蓄势','轻斩每命中一敌，终结技 +4.5%，至多 +48%'],
 ['破甲','终结技对首领、精英伤害 +26%'],['长驱','终结技距离 +18'],['回锋','终结技后下一段间隔缩短 24%'],['刀罡','轻斩有效伤害 2.3% 转盾'],['会心','终结技额外 24% 机会必暴'],
 ['无尽横扫','交替双扫，轻斩 +23%，移除终结技'],['一击必杀','只出蓄力终结技，伤害 +85%，间隔 +58%'],['四象连环','终结技前追加一段 68% 轻斩'],['双重绝杀','终结技后补一招 62% 重击，收招延长'],['拔刀术','缩地后 0.8 秒内直接终结，增伤 47%'],
 ['镇邪','附符目标减速 32%'],['叠印','咒印上限 3 → 5，叠层增伤'],['定身咒','满印短暂定身，首领抗性较高'],['引爆','终结技引爆符印，伤害 +60%'],['传符','宿主死亡转移一枚符印'],['封魔','附符敌人攻击伤害降低 24%'],
 ['点兵','多召一名纸兵，补员更快'],['铁纸','纸兵生命 +55%'],['纸甲','纸兵耗血挡下飞弹'],['列阵','纸兵在身旁结阵，近战拦截'],['赴死','纸兵阵亡时小范围爆炸'],['借刀','纸兵继承主手元素，御剑时增伤'],
 ...hands.map((h,i)=>[h,handInfo[i]]),['故兵重拾','取回一件旧兵，恢复其专属强化'],
 ['复箓','额外飘出一道朱砂符'],['操偶','纸兵挥刀间隔缩短 15%'],['锻体','生命上限 +8，回复 8 点']
]
for(const [n,d] of extra){titles.push(n);notes.push(d)}
export const isWeapon=k=>k>=93&&k<=100
export const isForm=k=>k>=76&&k<=80
export const isTrait=k=>k>=40&&k<68
export const caps=k=>isArt(k)||k===29?4:[68,69,70,71,72,74,75,101,102].includes(k)?2:k>=40||[19,30,32,34,37,38,39].includes(k)?1:3
export const shields=[0,.02,.05,.08,.12],limits=[0,.12,.2,.28,.35]
export const speedSlow=[0,15,22,30,40]
export const kind=k=>isWeapon(k)?'兵器':isForm(k)?'招式':isTrait(k)?hands[Math.floor((k-40)/4)]+'专属':k>=68&&k<76?'连段':k>=81&&k<87||k===101?'符咒':k>=87&&k<93||k===102?'纸兵':isArt(k)?'法器':isInstant(k)?'即时':k>=25&&k<=32||k===38?'近战':k===12||k===13||k>=33&&k<=35?'御剑':k>=36?'身法':'通用'
export function asleep(g,k,form=g.form,hand=g.hand){
 if(isTrait(k)&&Math.floor((k-40)/4)!==hand)return true
 if(isForm(k))return !hand||k!==75+form
 const type=kind(k)
 if(type==='御剑')return hand!==0&&(!g.escort||g.gear.length>3)
 if((type==='近战'||type==='连段'||k===84)&&!hand)return true
 if(!hand)return false
 if(form===1&&[45,47,63,67,70,71,72,73,75,84].includes(k))return true
 return form===2&&[27,68,69,70,74].includes(k)
}
export function description(k,l=0){
 const n=Math.min(4,l+1)
 if(k===0)return '每轮 '+n+' 剑，命中 '+(1+n)+' 个目标'
 if(k===1)return '落雷连锁 '+(1+n*2)+' 个目标'
 if(k===2)return (n+1)+' 面铜镜旋转护身'
 if(k===3)return '沿途灼烧，减速 '+speedSlow[n]+'%'
 if(k===4)return '震荡周身 '+(105+n*25)+' 步'
 if(k===5)return '漩涡聚怪，半径 '+(84+n*15)
 if(k===6)return '召唤 '+n+' 只青魂追猎'
 if(k===7)return Math.min(3,1+Math.floor(n/2))+' 名纸兵护卫，斩击 '+(14+3*n)
 if(k===24)return n+' 道飘符，叠印后引爆'
 if(k===29)return '斩伤 '+Math.round(shields[n]*100)+'% 转盾，上限 '+Math.round(limits[n]*100)+'%'
 if(k===31)return '正面格挡减伤 '+(25+n*15)+'%，迎闪弹反'
 return notes[k-8]
}
export function eligible(g,k){
 const l=g.levels[k]
 if(isInstant(k)||isWeapon(k)||l>=caps(k))return false
 if(isForm(k))return !!g.hand&&g.lv>=4&&g.form!==k-75
 if(asleep(g,k))return false
 if(isTrait(k))return true
 if(isArt(k))return g.gear.includes(k)||g.aux<3
 if(!l&&g.perks.length>=5)return false
 if(k===32&&!g.levels[31])return false
 if(kind(k)==='符咒'&&!g.levels[24])return false
 if(kind(k)==='纸兵'&&!g.levels[7])return false
 if(k===14&&!g.gear.some(x=>x!==6))return false
 return true
}
export const weaponOdds=lv=>lv<=6?.3:lv<=12?.12:lv<=18?.05:.02
function drawWeapon(g){
 const options=[]
 for(let h=0;h<hands.length;h++)if(!g.rack.includes(h))options.push(93+h)
 if(g.rack.length>1)options.push(100)
 const score=k=>g.random()*(g.lv-(g.refused.get(k)??-10)<3?.24:1)
 return options.map(k=>({k,v:score(k)})).sort((a,b)=>b.v-a.v)[0].k
}
export function deal(g,refresh){
 const pool=[],avoid=refresh?g.cards.map(c=>c.k):[]
 // One chance per level, never multiplied by shuffling.
 const weapon=!refresh&&((g.lv===6&&!g.offered)||g.random()<weaponOdds(g.lv))
 const forms=!weapon&&g.hand&&g.random()<(refresh?.065:.133)
 for(let k=0;k<titles.length;k++){
  if(!eligible(g,k)||isForm(k)&&!forms)continue
  const l=g.levels[k],match=k<8&&g.gear.includes(k^1)
  let weight=isTrait(k)?2:isArt(k)?(l?3.3:match?3:1.65):l?2:kind(k)==='近战'?1.45:1
  if(k===29||k===24&&!l)weight*=1.3
  pool.push({k,l,score:g.random()**(1/weight)-(avoid.includes(k)?1:0)})
 }
 pool.sort((a,b)=>b.score-a.score)
 const cards=[]
 function take(test){
  const i=pool.findIndex(({k})=>test(k))
  if(i>=0)cards.push(pool.splice(i,1)[0])
 }
 if(weapon){cards.push({k:drawWeapon(g),l:0});g.offered=true}
 if(forms)take(k=>isForm(k)&&!avoid.includes(k))
 take(k=>!avoid.includes(k)&&(isTrait(k)||(g.hand?['近战','连段'].includes(kind(k)):k===0||kind(k)==='御剑')))
 take(k=>isArt(k)&&!avoid.includes(k))
 take(k=>!avoid.includes(k)&&['身法','通用','纸兵','符咒'].includes(kind(k)))
 while(cards.length<4&&pool.some(c=>!isForm(c.k)))take(k=>!isForm(k))
 for(const k of [21,22,23,20])if(cards.length<4&&(k!==20||g.hp<g.max))cards.push({k,l:0})
 if(cards.length<4)cards.push({k:103,l:0})
 return cards.slice(0,4)
}
