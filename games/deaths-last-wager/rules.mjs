export const stages = [
  ['初丧', 260, '三手内达标 · 每手可重投两次', '你已经死了。好消息是，今晚还有空位。'],
  ['贪食', 420, '每颗 6 点不计底分，仍可成型', '六点归我。放心，骨头给你留着。'],
  ['妒火', 580, '与上一手同型，得分减半', '人会犯两次同样的错。死人呢？'],
  ['静默', 650, '同点只算一次底分，每种点数再加 3', '同一个声音，我只听一次。'],
  ['寒狱', 860, '每手首次重投后，未留的骰子冻结一颗', '别打颤，骰子会听见。'],
  ['催命', 885, '每手只给一次常规重投', '你的墓碑已经刻到日期了。'],
  ['末审', 1310, '本场已结算过的骰型，再用得分减半', '最后的审判。请留意，本庭没有陪审团。']
]
export const items = [
  ['蔷薇刺', '选一颗骰子，点数加一或减一。', 4],
  ['背面镜', '翻转一颗骰子。1 ↔ 6，2 ↔ 5，3 ↔ 4。', 0],
  ['双生骨', '先选样本，再将另一颗改成相同点数。', 6],
  ['通天梯', '至少四种点数时，将五骰排成 2 到 6 的顺子。', 5],
  ['心头血', '支付 2 枚灵魂，本手最终倍率翻倍。', 4],
  ['衔尾蛇', '本手增加一次重投机会。', 3],
  ['夜蛾', '翻转所有 4、5、6 点，分别变为 3、2、1。', 3],
  ['流沙瓶', '本手每重投一颗骰子，底分 +2。', 5],
  ['残月', '每颗 1 或 2 点额外提供 5 底分。', 4],
  ['窃魂鸦', '两对或葫芦，倍率 +3，结算再得 1 枚灵魂。', 4],
  ['殉道杯', '本场每花 1 枚灵魂，倍率 +1。', 5],
  ['暴君冠', '至少三颗同点，倍率加上这组骰子的颗数。', 6],
  ['长明烛', '每剩一次重投，倍率 +2。', 4],
  ['渡魂舟', '五颗各不相同，底分 +20，倍率 +6。', 5],
  ['丧钟', '与上一手同型，最终倍率 ×2.5。', 4],
  ['白昼', '全奇或全偶，最终倍率 ×2。', 4]
]
export const types = [
  ['散点',1,'没有其他组合'],['对子',2,'两颗相同'],['两对',3,'两个不同的对子'],
  ['三条',4,'三颗相同'],['顺子',6,'五个连续点数'],['葫芦',6,'三条加一对'],
  ['四条',8,'四颗相同'],['五条',12,'五颗相同']
]
export const bets = [
  ['赶在钟前','两手内达标', s=>s.history.length<=2],
  ['不沾墨水','整场最多用一张牌',s=>s.cardsPlayed<=1],
  ['盛宴','至少结算一次葫芦、四条或五条',s=>s.history.some(x=>x>=5)],
  ['清贫','至少一手点数总和不超过 13',s=>s.low],
  ['量体裁衣','达标时超出目标不超过 100 分',s=>s.score<=goal(s)+100]
]
export const goal=s=>stages[s.level][1]
export const sum=a=>a.reduce((n,x)=>n+x,0)
const die=()=>1+Math.floor(Math.random()*6)
const pick=a=>a[Math.floor(Math.random()*a.length)]
export function create(){
  return {phase:'origin',level:0,souls:7,cards:[1],relics:[],best:0,total:0,hands:0,wonBets:0,
    offer:[8,7,10],bet:null,pending:null}
}
export function newStage(s){
  Object.assign(s,{score:0,history:[],low:false,cardsPlayed:0,spent:0,revived:false,used:[],bet:s.pending,pending:null,offers:[],quote:stages[s.level][3]})
  deal(s)
}
export function deal(s){
  Object.assign(s,{phase:'play',dice:Array.from({length:5},die),held:[],ice:-1,rolls:s.level===5?1:2,rolled:0,plays:[],blood:false,paid:false})
}
export function roll(s){
  const moving=s.dice.map((_,i)=>i).filter(i=>!s.held.includes(i)&&i!==s.ice)
  if(!s.rolls||!moving.length)return []
  s.rolls--
  s.rolled+=moving.length
  moving.forEach(i=>s.dice[i]=die())
  if(s.level===4&&s.ice<0)s.ice=pick(moving)
  return moving
}
export function hand(dice) {
  const counts=[0,0,0,0,0,0,0]
  for(const d of dice)counts[d]++
  const n=Math.max(...counts)
  const k=counts.filter(Boolean).length
  return n===5?7:n===4?6:n===3?(k===2?5:3):n===2?(k===3?2:1):(!counts[6]||!counts[1]?4:0)
}
export function score(s){
  const d=s.dice,t=hand(d), raw=sum(d), steps=[]
  let base=raw, mult=types[t][1], income=0
  function add(id,desc,b=0,m=0,f=1){
    base+=b
    mult=(mult+m)*f
    steps.push({id,desc,base,mult})
  }
  const has=id=>s.relics.includes(id)
  if(s.level===1&&d.includes(6)){
    const loss=d.filter(x=>x===6).length*6
    add(-1,'底分 −'+loss,-loss)
  }
  if(s.level===3){const loss=raw-sum([...new Set(d)])-3*new Set(d).size
    if(loss)add(-1,'底分 '+(loss>0?'−':'+')+Math.abs(loss),-loss)
  }
  if(has(7)&&s.rolled)add(7,'底分 +'+2*s.rolled,2*s.rolled)
  const low=d.filter(x=>x<=2).length
  if(has(8)&&low)add(8,'底分 +'+5*low,5*low)
  if(has(13)&&(t===0||t===4))add(13,'底分 +20 · 倍率 +6',20,6)
  if(has(9)&&(t===2||t===5)){add(9,'倍率 +3 · 灵魂 +1',0,3);income++}
  if(has(10)&&s.spent)add(10,'倍率 +'+s.spent,0,s.spent)
  if(has(11)&&(t===3||t>=5)){
    const n=t===7?5:t===6?4:3
    add(11,'倍率 +'+n,0,n)
  }
  if(has(12)&&s.rolls)add(12,'倍率 +'+s.rolls*2,0,s.rolls*2)
  if(has(14)&&s.history.at(-1)===t)add(14,'倍率 ×2.5',0,0,2.5)
  if(has(15)&&d.every(x=>x%2===d[0]%2))add(15,'倍率 ×2',0,0,2)
  if(s.blood)add(4,'倍率 ×2',0,0,2)
  if(s.paid)add(-2,'倍率 ×1.5',0,0,1.5)
  if((s.level===2&&s.history.at(-1)===t)||(s.level===6&&s.history.includes(t)))add(-1,'得分减半',0,0,.5)
  return {t,raw,base,mult,steps,income,points:Math.floor(base*mult)}
}
export const price=id=>id===4?2:id===-2?1:0
export function blocked(s,id){
  if(s.phase!=='play')return '等待发骰'
  if(id===-2){
    if(!s.relics.includes(10))return '需要殉道杯'
    if(s.paid)return '本手已献祭'
  }else{
    if(!s.cards.includes(id)||s.used.includes(id))return '下场恢复'

    if(id===2&&new Set(s.dice).size===1)return '五颗已经相同'
    if(id===3&&sum(s.dice)===20&&hand(s.dice)===4)return '已是 2 到 6 的顺子'
    if(id===3&&new Set(s.dice).size<4)return '需要至少四种点数'
    if(id===6&&!s.dice.some(x=>x>=4))return '没有大于 3 的点数'
  }
  if(s.souls<=price(id))return '须留下最后一枚灵魂'
  return ''
}
// Return an exact preview without committing the cost or consuming the card.
export function cast(s,id,a,b){
  if(blocked(s,id))return
  const dice=[...s.dice]
  if(id<=2&&id>=0&&(!dice[a]||a===s.ice&&id!==2))return
  if(id===0){
    if(Math.abs(b)!==1||dice[a]+b<1||dice[a]+b>6)return
    dice[a]+=b
  }
  if(id===1)dice[a]=7-dice[a]
  if(id===2){
    if(!dice[b]||b===s.ice||dice[a]===dice[b])return
    dice[b]=dice[a]
  }
  if(id===3){
    const order=dice.map((_,i)=>i).sort((i,j)=>dice[i]-dice[j])
    if(s.ice>=0){
      if(dice[s.ice]===1)return
      const k=dice[s.ice]-2,j=order.indexOf(s.ice)
      ;[order[k],order[j]]=[order[j],order[k]]
    }
    order.forEach((i,j)=>dice[i]=j+2)
  }
  if(id===6){
    dice.forEach((v,i)=>{if(i!==s.ice&&v>3)dice[i]=7-v})
    if(dice.every((v,i)=>v===s.dice[i]))return
  }
  const cost=price(id)
  return {...s,dice,spent:s.spent+cost,souls:s.souls-cost,rolls:s.rolls+(id===5?1:0),
    blood:s.blood||id===4,paid:s.paid||id===-2,used:id<0?s.used:[...s.used,id],
    plays:id<0?s.plays:[...s.plays,id],cardsPlayed:s.cardsPlayed+(id<0?0:1)}
}
export const rescue=5
// Preview and settlement share the same order: hand income, contract, then shop reward.
export function outcome(s,r=score(s)){
  const next={...s,score:s.score+r.points,history:[...s.history,r.t],low:s.low||r.raw<=13}
  const reached=next.score>=goal(s)
  const betWon=reached&&s.bet!==null?bets[s.bet][2](next):null
  const souls=Math.max(0,s.souls+r.income+(betWon===null?0:betWon?4:-4))
  return {score:next.score,history:next.history,low:next.low,reached,betWon,souls,fatal:souls===0}
}
export function betProgress(s){
  const o=outcome(s)
  if(s.bet===0&&s.history.length>=2)return '已无法完成 · 已过两手'
  if(s.bet===1&&s.cardsPlayed>1)return '已无法完成 · 用牌超限'
  if(o.reached)return o.betWon?'本手结算将履约':'本手结算将违约'
  switch(s.bet){
    case 0:return s.history.length===1?'本手必须达标':'须在前两手达标'
    case 1:return s.cardsPlayed?'不可再用牌':'还可用一张牌'
    case 2:case 3:return bets[s.bet][2](s)?'已完成':bets[s.bet][2](o)?'本手结算即可完成':'尚未完成'
    case 4:return '达标时须为 '+goal(s)+'–'+(goal(s)+100)+' 分'
  }
}
export function settle(s){
  const r=score(s),o=outcome(s,r)
  s.score=o.score
  s.total+=r.points
  s.hands++
  s.best=Math.max(s.best,r.points)
  s.souls=o.souls
  s.low=o.low
  s.history=o.history
  s.last=r
  if(o.reached){
    s.betWon=o.betWon
    s.bonus=4+Math.max(0,3-s.history.length)
    if(s.betWon)s.wonBets++
    if(o.fatal){s.phase='lost';return}
    if(s.level===6){s.phase='won';return}
    s.souls+=s.bonus
    s.phase='shop'
    s.nextBet=s.level%2===0?pick(bets.map((_,i)=>i).filter(i=>i!==s.lastBet)):null
    if(s.nextBet!==null)s.lastBet=s.nextBet
    s.bought=false
    shop(s)
  }else if(s.history.length>=3){
    s.phase=!s.revived&&s.souls>rescue?'rescue':'lost'
  }else s.phase='next'
}
export function revive(s){
  if(s.phase!=='rescue')return
  s.souls-=rescue
  s.spent+=rescue
  s.revived=true
  deal(s)
}
export function shop(s){
  const pool=items.map((_,i)=>i).filter(i=>!s.relics.includes(i)&&!s.cards.includes(i)&&(i>6||s.cards.length<4))
  const offers=[]
  for(const kind of [true,false,null]){
    const left=pool.filter(i=>!offers.includes(i))
    const matches=left.filter(i=>kind===null||(i>6)===kind)
    if(!left.length)break
    const choices=matches.length?matches:left
    const fresh=choices.filter(i=>!s.offers.includes(i))
    offers.push(pick(fresh.length?fresh:choices))
  }
  s.offers=offers
}
export function buy(s,id){
  if(s.phase!=='shop'||s.bought||!s.offers.includes(id)||s.souls<=items[id][2])return
  s.souls-=items[id][2]
  ;(id>6?s.relics:s.cards).push(id)
  s.bought=true
}
