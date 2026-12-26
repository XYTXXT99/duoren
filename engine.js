// 夺刃 • 5×5. State, including enemy intentions and the seed, survives a JSON round trip.
export const weapons = {
  knife:  { name:'短刀', power:3, desc:'周围八格' },
  sword:  { name:'长剑', power:4, desc:'横、竖、斜两格内' },
  spear:  { name:'长枪', power:4, desc:'横竖两格内，可隔人出枪' },
  axe:    { name:'重斧', power:6, desc:'周围八格，直接破甲' },
  bow:    { name:'弓弩', power:3, desc:'横竖直线上首个目标' },
  dual:   { name:'双刀', power:5, desc:'周围八格，破甲时造成半伤' },
  dart:   { name:'飞镖', power:3, desc:'沿斜线飞射，不限距离' },
  hammer: { name:'铁锤', power:7, desc:'周围八格，重击力强' },
  chain:  { name:'锁链', power:4, desc:'横竖三格内，可隔人出手' },
  staff:  { name:'长棍', power:4, desc:'周围八格及横竖两格' },
}
const entries = [
  ['reach','长风','刀、剑、斧、锤、棍的射程延长一格'],
  ['cross','八方','枪、弩、锁链可斜击，飞镖可直击'],
  ['close','贴身','持任意兵器均可攻击身边八格'],
  ['sky','飞鸿','连斩每满三人，下一击可任选目标'],
  ['step','踏燕','收招时可移动至两格内的空地'],
  ['pierce','破甲','所有攻击无视护甲'],
  ['sweep','势如破竹','连斩两人后，本轮攻击破甲且伤害加 3'],
  ['might','磨锋','所有兵器伤害加 2'],
  ['chain','借势','本轮每斩一人，后续伤害加 2'],
  ['start','拔刀','每回合第一击伤害加 3'],
  ['finish','决胜','仅剩一名敌人时，伤害翻倍'],
  ['red','背水','生命不超过一半时，伤害翻倍'],
  ['burst','乘胜','本轮第二击和第四击伤害翻倍'],
  ['hunt','擒王','对首领和精英伤害加 4'],
  ['ranged','穿云','隔一格及以上攻击伤害加 4'],
  ['blade','寸劲','攻击身边八格伤害加 3'],
  ['crowd','孤勇','场上每有一名敌人，伤害加 1'],
  ['heal','吐纳','每战结束恢复 1 点生命'],
  ['thirst','饮血','每累计斩敌 4 人，恢复 1 点生命'],
  ['life','长生','最大生命加 5，立刻恢复 5 点'],
  ['guard','金钟','每战第一次受伤减免 3 点'],
  ['fog','敛息','本轮连斩 3 人后，收招不受伤害'],
  ['bounty','赏金','每斩一人，额外获得 1 两银子'],
  ['coin','金刃','每持有 10 两，伤害加 1，至多加 4'],
  ['brave','定心','每战前两回合伤害加 4'],
  ['edge','倚壁','对场地边缘的目标伤害翻倍'],
  ['last','续命','每战首次受到致命伤时保留 1 点生命'],
]
export const perks = Object.fromEntries(entries.map(([id, name, desc]) => [id, {name, desc}]))
export const stages = [
  ['夜雨驿站','看准金圈，连续点选目标再出招。'],
  ['渡口截击','先取重斧破甲，或用两次攻击击破铁卫。'],
  ['铁门关','将军每隔三回合重披铁甲，挥斧扫击身边八格。','铁面将军'],
  ['竹里伏兵','观察飞镖的斜线与弓弩的直线。'],
  ['密林追影','先杀轻敌，再借连斩攻向精英。'],
  ['竹影台','夫人交替封锁横排、竖列，半血后遁走一次。','飞叶夫人'],
  ['长街夜奔','出招前，先找好收招时的退路。'],
  ['禁军巷','借寻常军士的位置接近禁军。'],
  ['朱雀门','部下替统领抵伤。每三回合留意身边九格的箭雨。','禁军统领'],
  ['风雪隘口','以敌为阶，连破铁骑。'],
  ['孤峰险道','借精英之刃，破最后一道关隘。'],
  ['问剑之巅','宗师每回合更换兵器，轮番施展横扫、枪阵和箭雨。','百兵宗师'],
].map(([name,desc,boss=''],i) => ({name,desc,boss,chapter:Math.floor(i/3)}))
const names = {knife:'刀客',sword:'剑客',spear:'枪兵',axe:'斧兵',bow:'弩手',dual:'刺客',dart:'暗器师',hammer:'锤卫',chain:'捕快',staff:'武僧'}
const grid = Array.from({length:25}, (_,i)=>({x:i%5,z:Math.floor(i/5)}))
const row = (a,b) => a.x===b.x || a.z===b.z
const diag = (a,b) => Math.abs(a.x-b.x)===Math.abs(a.z-b.z)
const dist = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
const same = (a,b) => a.x===b.x && a.z===b.z
const has = (s,id) => s.perks.includes(id)
const clone = o => JSON.parse(JSON.stringify(o))
const pos = ({x,z})=>({x,z})
const move = (e,{x,z})=>{e.x=x;e.z=z}
const heal = (s,k)=>s.hero.hp=Math.min(s.hero.maxHp,s.hero.hp+k)
const pick = (list,rand) => list[Math.floor(rand()*list.length)]
// Independent streams keep a given seed's levels and rewards insulated from shop rolls.
function random(seed,stage,salt){
  let v = ((seed>>>0) ^ Math.imul(stage+1,0x9e3779b9) ^ Math.imul(salt,0x85ebca6b))>>>0
  return ()=>{
    let a = v = (v+0x6d2b79f5)|0
    a=Math.imul(a^(a>>>15),a|1)
    a^=a+Math.imul(a^(a>>>7),a|61)
    return ((a^(a>>>14))>>>0)/4294967296
  }
}
function inRange(a,b,w,occupied,mods=[],combo=0){
  const d=dist(a,b),line=row(a,b),slash=diag(a,b)
  if(!d) return false
  if(combo && combo%3===0 && mods.includes('sky')) return true
  if(d===1 && mods.includes('close')) return true
  const extra=Number(mods.includes('reach')), all=mods.includes('cross')
  switch(w){
    case 'spear': return (line || (all && slash)) && d<=2
    case 'chain': return (line || (all && slash)) && d<=3
    case 'bow': {
      if(!line && !(all && slash)) return false
      const dx=Math.sign(b.x-a.x), dz=Math.sign(b.z-a.z)
      for(let step=1;step<d;step++){
        if(occupied.some(p=>p.x===a.x+step*dx && p.z===a.z+step*dz)) return false
      }
      return true
    }
    case 'dart': return slash || (all && line)
    case 'sword': return (line||slash) && d<=2+extra
    case 'staff': return (line && d<=2+extra) || (slash && d<=1+extra)
    default: return (line||slash) && d<=1+extra
  }
}
const reachable = (s,p)=>s.phase==='fight' && !s.spent && inRange(s.hero,p,s.hero.weapon,s.enemies,s.perks,s.combo)
export const attackCells = s => grid.filter(p=>reachable(s,p)).map(pos)
export const targets = s => s.enemies.filter(e=>reachable(s,e)).map(e=>e.id)
export const legalMoves = s => s.phase!=='fight' ? [] : grid.filter(p=>dist(p,s.hero)<=(has(s,'step')?2:1) &&
  !s.enemies.some(e=>same(e,p))).map(pos)
export function forecast(s,id){
  const e=s.enemies.find(e=>e.id===id)
  if(!e || !reachable(s,e)) return null
  const w=s.hero.weapon, d=dist(s.hero,e), streak=has(s,'sweep') && s.combo>=2
  let damage=weapons[w].power
  if(has(s,'might')) damage+=2
  if(has(s,'chain')) damage+=2*s.combo
  if(has(s,'start') && !s.combo) damage+=3
  if(has(s,'crowd')) damage+=s.enemies.length
  if(has(s,'brave') && s.turn<=2) damage+=4
  if(has(s,'coin')) damage+=Math.min(4,Math.floor(s.coins/10))
  if(has(s,'blade') && d===1) damage+=3
  if(has(s,'ranged') && d>=2) damage+=4
  if(has(s,'hunt') && (e.elite||e.boss)) damage+=4
  if(streak) damage+=3
  if(trial(s)==='duel'&&s.enemies.length===1)damage+=4
  if(has(s,'finish') && s.enemies.length===1) damage*=2
  if(has(s,'red') && s.hero.hp*2<=s.hero.maxHp) damage*=2
  if(has(s,'burst') && (s.combo===1||s.combo===3)) damage*=2
  if(has(s,'edge') && (e.x===0||e.z===0||e.x===4||e.z===4)) damage*=2
  if(e.boss && s.stage===8) damage=Math.max(1,damage-Math.min(s.enemies.length-1,3))
  if(e.armored && w!=='axe' && !has(s,'pierce') && !streak && !(trial(s)==='guard'&&s.combo>=2))
    damage=w==='dual'?Math.ceil(damage/2):0
  
  return {damage, kill:damage>=e.hp, breakArmor:e.armored}
}
export const threats = s => s.phase!=='fight' ? [] : s.enemies.filter(e=>e.intent.length)
  .map(e=>({id:e.id,cells:e.intent.map(pos),damage:e.damage})).concat(rain(s).length?[{id:"rain",cells:rain(s),damage:2}]:[])
function rawDamage(s,p){
  return (rain(s).some(c=>same(c,p))?2:0)+s.enemies.reduce((n,e)=>n+(e.intent.some(c=>same(c,p)) ? e.damage:0),0)
}
export function incoming(s,x,z){
  if(s.phase!=='fight'||(has(s,'fog') && s.combo>=3)) return 0
  let total=rawDamage(s,{x,z})
  if(has(s,'guard')&&!s.guarded) total=Math.max(0,total-3)
  if(has(s,'last')&&!s.revived && total>=s.hero.hp) return s.hero.hp-1
  return total
}
// Every red tile is committed at turn start. Killing its owner cancels that attack.
function plan(s){
  for(const e of s.enemies){
    const h=s.hero
    let field=()=>false
    if(e.boss && s.stage===5) field=p=>s.turn%2?p.x===h.x:p.z===h.z
    else if(e.boss && s.stage===8) field=p=>s.turn%3===0?dist(h,p)<=1:row(h,p)
    else if(e.boss && s.stage===11){
      e.weapon=['sword','spear','bow'][(s.turn-1)%3]
      if(e.weapon==='sword') field=p=>dist(e,p)<=2
      if(e.weapon==='spear') field=p=>row(e,p)||diag(e,p)
      if(e.weapon==='bow') field=p=>row(h,p)||diag(h,p)
    } else if(e.boss && s.stage===2){
      if((s.turn-1)%3===0) e.armored=true
      if(dist(e,h)===1) field=p=>dist(e,p)===1
    } else if(e.elite && s.stage>=4 && s.turn%2===1){
      // Elites cover formations. The attack's cells do not follow a moving hero.
      field=p=>s.stage>=7 ? row(h,p) : (Math.abs(p.x-h.x)+Math.abs(p.z-h.z)<=1)
    } else if(e.armored && s.stage>=6 && s.turn%2===1 && dist(e,h)<=2){
      field=p=>dist(e,p)===1 || (row(e,p) && dist(e,p)===2)
    } else if(inRange(e,h,e.weapon,s.enemies)){
      const dx=Math.sign(h.x-e.x), dz=Math.sign(h.z-e.z)
      if(e.weapon==='axe'||e.weapon==='hammer') field=p=>dist(e,p)===1
      else if(e.weapon==='dual'||e.weapon==='staff') field=p=>dist(e,p)===1 && dist(p,h)<=1
      else field=p=>(p.x-e.x)===dx*dist(e,p) && (p.z-e.z)===dz*dist(e,p)
          && inRange(e,p,e.weapon,s.enemies)
    }
    e.intent=grid.filter(p=>!same(p,e) && field(p)).map(pos)
  }
}
function approach(s,e,evade){
  const free=grid.filter(p=>(evade || dist(p,e)===1) && !same(p,s.hero) && !s.enemies.some(t=>same(t,p)))
  const h=s.hero
  function cost(p){
    if(evade) return -dist(p,h)
    const valid=inRange(p,h,e.weapon,s.enemies)
    return (valid?0:10)+dist(p,h)+(Math.abs(p.x-h.x)+Math.abs(p.z-h.z))*0.1
  }
  if(free.length) move(e,free.sort((a,b)=>cost(a)-cost(b))[0])
}
function endTurn(s,x,z){
  const h=s.hero
  const loss=incoming(s,x,z), raw=rawDamage(s,{x,z})
  if(raw>0 && !(has(s,'fog') && s.combo>=3)){
    const reduced=has(s,'guard')&&!s.guarded ? Math.max(0,raw-3):raw
    if(reduced>=h.hp && has(s,'last')) s.revived=true
    s.guarded=true
  }
  move(h,{x,z})
  h.hp=Math.max(0,h.hp-loss)
  if(!h.hp){s.phase='lose';return}
  for(const e of s.enemies){
    const evade=e.boss && s.stage===5 && !e.evaded && e.hp<=e.maxHp/2
    if(evade)e.evaded=true
    if(!e.intent.length || evade) approach(s,e,evade)
  }
  s.spent=false
  s.turn++
  s.combo=0
  plan(s)
}
function add(s,p,weapon,role=''){
  const chapter=stages[s.stage].chapter, boss=role==='boss', elite=role==='elite', armored=role==='iron'
  const hp=boss?[15,32,66,122][chapter]:elite?[6,11,21,32][chapter]:1
  const name=boss?stages[s.stage].boss:armored?'铁卫':(elite?'精锐':'')+names[weapon]
  s.enemies.push({...pos(p),id:String(s.enemies.length+1),hp,maxHp:hp,weapon,name,armored,elite,boss,
    damage:boss?[2,3,3,4][chapter]:elite&&chapter>1?3:elite||armored||weapon==='axe'||weapon==='hammer'?2:1,intent:[]})
}
function populate(s){
  if(!s.stage && s.practice){
    move(s.hero,{x:2,z:3})
    add(s,{x:1,z:2},'spear')
    add(s,{x:1,z:0},'bow')
    add(s,{x:4,z:0},'axe')
    add(s,{x:3,z:1},'sword','iron')
    add(s,{x:3,z:3},'knife')
    return
  }
  const rand=random(s.seed,s.stage,1)
  const {chapter,boss}=stages[s.stage]
  const roster=Object.keys(weapons).slice(0,chapter?10:6)
  move(s.hero,{x:1+Math.floor(rand()*3),z:3+Math.floor(rand()*2)})
  const open=()=>grid.filter(p=>!same(p,s.hero) && !s.enemies.some(e=>same(e,p)))
  // Grow a playable chain first. Formation changes even with the same seed if the
  // previous battle ended with a different weapon. Other troops fill the flanks.
  let origin=s.hero
  const length=3+Number(chapter>0)+Number(chapter===3)
  for(let i=0;i<length;i++){
    const free=open()
    const options=free.filter(p=>inRange(origin,p,origin.weapon,s.enemies))
    const point=pick(options.length?options:free,rand)
    const choices=roster.filter(k=>k!==origin.weapon)
    const weapon=i===length-1 && (s.stage<=2 || rand()<0.36)?'axe':pick(choices,rand)
    add(s,point,weapon)
    origin=s.enemies.at(-1)
  }
  const troop=(weapon,role,near=false)=>{
    const free=open(), neighbors=near?free.filter(p=>dist(origin,p)===1):[]
    add(s,pick(neighbors.length?neighbors:free,rand),weapon,role)
  }
  if(boss){
    troop(['axe','dart','staff','sword'][chapter],'boss',chapter===0)
    if(chapter>0) troop('sword','iron')
    if(chapter>1) troop(pick(roster,rand),'elite')
  }else{
    troop('sword','iron',true)
    if(chapter===3) troop('sword','iron')
    if(s.stage%3===1 || chapter>0) troop(pick(roster,rand),'elite')
    if(chapter>1 && s.stage%3===1) troop(pick(roster,rand),'elite')
    if(chapter<2) troop(pick(roster,rand),'')
  }
}
export const trials={
 open:['初阵','先看兵器范围，再选择连斩路线'],
 rush:['伏击','每回合前三次击杀各得 1 两赏银'],
 guard:['铁阵','多一名铁卫，连斩两人后可破甲'],
 hunt:['追猎','精英多 4 点气血，击杀精英多得 6 两'],
 storm:['箭雨','偶数回合箭雨覆盖一排，收招时避开红区'],
 duel:['决斗','最后一个敌人受到的伤害加 4'],
 blood:['血战','每轮第三次击杀恢复 1 点气血'],
 boss:['首领','击败守关高手']
}
export function trial(s,i=s.stage){
 if(!i)return 'open'
 if(i%3===2)return 'boss'
 const pool=i%3===1?['hunt','storm','guard']:['rush','duel','blood']
 const order=random(s.seed,i%3,926)
 const offset=Math.floor(order()*3),dir=order()<.5?1:2
 return pool[(offset+dir*Math.floor(i/3))%3]
}
function rain(s){
 if(trial(s)!=='storm'||s.turn%2)return []
 const z=(s.seed+s.turn/2)%5
 return grid.filter(p=>p.z===z)
}
function enter(s){
  Object.assign(s,{phase:'fight',turn:1,spent:false,combo:0,enemies:[],choices:[],shop:[],roll:0,guarded:false,revived:false})
  populate(s)
  if(trial(s)==='hunt')for(const e of s.enemies)if(e.elite){e.hp+=4;e.maxHp+=4}
  if(trial(s)==='guard'){
    const free=grid.filter(p=>!same(p,s.hero)&&!s.enemies.some(e=>same(e,p)))
    add(s,pick(free,random(s.seed,s.stage,91)),'sword','iron')
  }
  plan(s)
  return s
}
export function start(seed=1,practice=false){
  return enter({version:1,practice,seed:seed>>>0,stage:0,hero:{x:2,z:3,hp:12,maxHp:12,weapon:practice?'knife':pick(['knife','spear','staff','dual','axe','sword'],random(seed,0,77))},
    best:0,kills:0,coins:0,perks:[]})
}
function draw(s,salt){
  const rand=random(s.seed,s.stage,salt)
  const pool=Object.keys(perks).filter(id=>!has(s,id))
  const result=[]
  if(salt===2){
    const tech=pool.filter(id=>['reach','cross','close','sky','step','pierce','sweep','fog','chain','burst'].includes(id))
    if(tech.length){const id=pick(tech,rand);result.push(id);pool.splice(pool.indexOf(id),1)}
  }
  while(pool.length && result.length<3){
    const index=Math.floor(rand()*pool.length)
    result.push(pool.splice(index,1)[0])
  }
  return result
}
function restock(s){
  const price=15+3*stages[s.stage].chapter
  s.shop=draw(s,10+s.roll++).map(id=>({id,price:price+(['sky','last','pierce','reach','cross','finish'].includes(id)?5:0)}))
}
function learn(s,id){
  s.perks.push(id)
  if(id==='life'){s.hero.maxHp+=5;heal(s,5)}
}
function hit(s,e,info){
  e.armored=false
  e.hp-=info.damage
  if(!info.kill){
    s.spent=true
    return
  }
  move(s.hero,e)
  s.hero.weapon=e.weapon
  s.enemies=s.enemies.filter(t=>t!==e)
  s.combo++
  if(trial(s)==='rush'&&s.combo<=3)s.coins++
  if(trial(s)==='blood'&&s.combo===3)heal(s,1)
  if(trial(s)==='hunt'&&e.elite)s.coins+=6
  s.kills++
  s.best=Math.max(s.best,s.combo)
  s.coins+=(e.boss?5:e.elite?3:1)+Number(has(s,'bounty'))
  if(has(s,'thirst') && s.kills%4===0) heal(s,1)
  if(!s.enemies.length){
    s.coins+=2
    if(has(s,'heal')) heal(s,1)
    if(s.stage===stages.length-1) s.phase='win'
    else{
      s.phase='reward'
      s.choices=draw(s,2)
    }
  }
}
// Invalid and out-of-phase commands leave object identity intact. Simulating a
// sequence for the preview does not consume randomness or change the real run.
export function act(s,a){
  if(!a || !s) return s
  const t=a.type
  if(s.phase==='fight'){
    if(t==='attack'){
      const f=forecast(s,a.id)
      if(f){
        const next=clone(s)
        hit(next,next.enemies.find(e=>e.id===a.id),f)
        return next
      }
    }
    if(t==='end' && legalMoves(s).some(p=>same(p,a))){
      const next=clone(s)
      endTurn(next,a.x,a.z)
      return next
    }
  } else if(s.phase==='reward' && t==='choose' && s.choices.includes(a.id)){
    const next=clone(s)
    learn(next,a.id)
    next.choices=[]
    if(s.stage%3===1){
      next.phase='shop'
      restock(next)
      return next
    }
    next.stage++
    return enter(next)
  } else if(s.phase==='shop'){
    const next=clone(s)
    if(t==='next'){
      next.stage++
      return enter(next)
    }
    if(t==='buy'){
      const item=s.shop.find(i=>i.id===a.id)
      if(item && s.coins>=item.price){
        next.coins-=item.price
        learn(next,item.id)
        next.shop=next.shop.filter(i=>i.id!==item.id)
        return next
      }
    }
    if(t==='heal' && s.coins>=10 && s.hero.hp<s.hero.maxHp){
      next.coins-=10
      heal(next,4)
      return next
    }
    if(t==='reroll' && s.coins>=5){
      next.coins-=5
      restock(next)
      return next
    }
  }
  return s
}
