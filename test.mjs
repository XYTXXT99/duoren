// Run with "node test.mjs" (Node 22+). Change RUNS for longer randomized checks.
import assert from 'node:assert/strict'
import {act,start,stages,weapons,perks,legalMoves,forecast,targets,attackCells,threats,incoming} from './engine.js'
const square = p=>5*p.z+p.x
const position = (p,q)=>square(p)===square(q)
const shoot = (s,id)=>act(s,{type:'attack',id})
const end = (s,p=s.hero)=>act(s,{type:'end',x:p.x,z:p.z})
const choose = (s,id)=>act(s,{type:'choose',id})
const copy = o=>JSON.parse(JSON.stringify(o))
const isLaunch = s=>s.phase==='fight' && !s.spent
const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))

function verify(s){
  assert(s.hero.hp>=0 && s.hero.hp<=s.hero.maxHp)
  assert.equal(s.hero.hp===0,s.phase==='lose')
  assert(weapons[s.hero.weapon])
  assert(s.coins>=0)
  assert(s.stage>=0 && s.stage<stages.length)
  const group=[...s.enemies,s.hero]
  assert.equal(new Set(group.map(square)).size,group.length)
  assert(group.every(p=>p.x>=0&&p.x<5&&p.z>=0&&p.z<5 && weapons[p.weapon]))
  assert.equal(new Set(s.enemies.map(p=>p.id)).size,s.enemies.length)
  assert.equal(new Set(s.perks).size,s.perks.length)
  assert(s.perks.every(id=>perks[id]))
  assert(s.best>=s.combo && s.kills>=s.best)
  if(s.phase==='fight'){
    assert(s.enemies.length)
    assert(legalMoves(s).some(p=>position(p,s.hero)))
    const endangered=new Set(threats(s).flatMap(t=>t.cells.map(square)))
    for(const m of legalMoves(s)) if(!endangered.has(square(m))) assert.equal(incoming(s,m.x,m.z),0)
  }
  const cells=new Set(attackCells(s).map(square))
  const available=targets(s)
  for(const e of s.enemies){
    assert.equal(available.includes(e.id),cells.has(square(e)))
    assert.equal(!!forecast(s,e.id),available.includes(e.id))
    assert(e.hp>=1 && e.hp<=e.maxHp)
  }
  if(!isLaunch(s)) assert.equal(available.length,0)
  if(s.phase==='reward'){
    assert(s.choices.every(id=>!s.perks.includes(id) && perks[id]))
    assert.equal(new Set(s.choices).size,3)
  }
}
function tutorial(){
  const s=start(47,true)
  assert.deepEqual(s,start(47,true))
  const old=copy(s)
  assert.equal(shoot(s,'2'),s)
  assert.equal(end(s,s.enemies[0]),s)
  assert.equal(choose(s,'life'),s)
  let t=s
  for(const id of ['1','2','3','4','5']){
    assert(forecast(t,id).kill)
    const result=shoot(t,id)
    const victim=t.enemies.find(e=>id===e.id)
    assert(position(victim,result.hero))
    assert.equal(victim.weapon,result.hero.weapon)
    assert.equal(result.combo,Number(id))
    t=result
  }
  assert.equal(t.phase,'reward')
  assert.deepEqual(s,old)
  const off=shoot(s,'5')
  assert.notEqual(off,t)
  const valid=choose(t,t.choices[0])
  assert.deepEqual(valid,choose(copy(t),t.choices[0]))
  assert.equal(valid.stage,1)
  const armor=copy(s)
  armor.enemies[0].armored=true
  assert.equal(forecast(armor,'1').damage,0)
  const spent=shoot(armor,'1')
  assert(!spent.enemies[0].armored && spent.spent)
  assert.equal(shoot(spent,'1'),spent)
  assert(!end(spent).spent)
  armor.perks=['pierce']
  assert(forecast(armor,'1').kill)
  armor.perks=['guard']
  armor.hero.hp=1
  assert.equal(end(armor).hero.hp,1)
  armor.perks=['last']
  assert.equal(end(armor).hero.hp,1)
  armor.perks=[]
  assert.equal(end(armor).phase,'lose')
  const wall=copy(s)
  wall.hero.weapon='bow'
  wall.hero.x=0
  wall.hero.z=0
  assert.deepEqual(targets(wall),['2'])
  wall.perks.push('cross')
  assert(!targets(wall).includes('3'))
  assert(targets(wall).includes('5'))
  wall.enemies.splice(1,1)
  assert(targets(wall).includes('3'))
}
tutorial()
const openings=Array.from({length:100},(_,i)=>start(i+1))
assert(openings.every(s=>targets(s).length))
assert(new Set(openings.map(s=>JSON.stringify(s.enemies))).size>95)
assert.equal(new Set(openings.map(s=>s.hero.weapon)).size,6)
function regression(){
  const setup=start(819)
  const staged={...setup,perks:[],choices:['life','cross','close'],phase:'reward',stage:1,coins:70,enemies:[]}
  const shop=choose(staged,'life')
  assert.equal(shop.phase,'shop')
  assert.equal(shop.hero.maxHp,17)
  const {id,price}=shop.shop[0]
  const bought=act(shop,{type:'buy',id})
  assert.equal(bought.coins,shop.coins-price)
  assert(bought.perks.includes(id))
  assert.equal(act(bought,{type:'buy',id}),bought)
  assert.equal(act(bought,{type:'heal'}),bought)
  const refreshed=act(bought,{type:'reroll'})
  assert(!refreshed.shop.some(p=>bought.perks.includes(p.id)))
  assert.equal(refreshed.coins,bought.coins-5)
  const healing=act({...refreshed,hero:{...refreshed.hero,hp:15}},{type:'heal'})
  assert.equal(healing.hero.hp,17)
  assert.equal(healing.coins,refreshed.coins-10)
  const broke={...healing,coins:0}
  assert.equal(act(broke,{type:'reroll'}),broke)
  assert.equal(act(broke,{type:'buy',id:broke.shop[0].id}),broke)
  // Shop draws must not reshuffle the next battlefield.
  assert.deepEqual(act(bought,{type:'next'}).enemies,act(refreshed,{type:'next'}).enemies)
  for(let stage=1;stage<stages.length;stage++){
    for(const weapon of Object.keys(weapons)){
      const state=act({...shop,stage:stage-1,hero:{...shop.hero,weapon}},{type:'next'})
      assert.equal(state.stage,stage)
      assert.equal(state.hero.weapon,weapon)
      assert.equal(!!stages[stage].boss,state.enemies.some(e=>e.boss))
      assert(targets(state).length>0)
      verify(state)
      for(const p of legalMoves(state)){
        const next=end(state,p)
        verify(next)
        assert.equal(next.hero.hp,state.hero.hp-incoming(state,p.x,p.z))
      }
    }
  }
}
regression()
function recommend(s){
  const ids=targets(s)
  if(ids.length){
    const rank=id=>{
      const e=s.enemies.find(q=>q.id===id)
      const f=forecast(s,id)
      return f.kill?100+(e.boss?4:e.elite?3:0)+(e.intent.length?1:0):Math.min(f.damage,e.hp)
    }
    return { type:'attack',id:ids.sort((a,b)=>rank(b)-rank(a))[0] }
  }
  const moves=legalMoves(s).map(m=>{
    const after=end(s,m)
    const near=Math.min(...after.enemies.map(e=>distance(e,m)))
    const n=targets(after).length
    // Some battles require entering the red zone to close range. A bot that
    // only minimizes immediate damage will wait forever instead of attacking.
    let score=after.hero.hp*2+Math.min(2,n)+Number(!!n)*5-near
    if(!s.spent && !n) score-=2
    if(!after.hero.hp) score-=25
    return {m,score}
  })
  return {type:'end',...moves.sort((a,b)=>b.score-a.score)[0].m}
}
const runs=Number(process.env.RUNS||32)
let wins=0,blocked=0,losses=0,steps=0,health=0
for(let i=1;i<=runs;i++){
  let s=start(Math.imul(i,1234567))
  for(let n=0;n<600;n++){
    verify(s)
    if(s.phase==='win'){wins++;health+=s.hero.hp;break}
    if(s.phase==='lose'){losses++;break}
    if(s.turn>60){blocked++;break}
    steps++
    let cmd
    if(s.phase==='fight')cmd=recommend(s)
    if(s.phase==='reward')cmd={type:'choose',id:s.choices[(s.stage+i)%3]}
    if(s.phase==='shop'){
      if(s.hero.hp<=s.hero.maxHp-4 && s.coins>=10)cmd={type:'heal'}
      else if(s.shop.length && s.shop[0].price<=s.coins)cmd={type:'buy',id:s.shop[0].id}
      else if(s.roll===1 && s.coins>=5)cmd={type:'reroll'}
      else cmd={type:'next'}
    }
    const snapshot=copy(s)
    const next=act(s,cmd)
    assert.notEqual(next,s)
    assert.deepEqual(s,snapshot)
    if(i<=2)assert.deepEqual(next,act(copy(s),cmd))
    if(cmd.type==='attack'){
      const f=forecast(s,cmd.id)
      assert.equal(next.combo,s.combo+Number(f.kill))
    }
    if(cmd.type==='end'){
      assert.equal(next.hero.hp,Math.max(0,s.hero.hp-incoming(s,cmd.x,cmd.z)))
    }
    s=next
  }
}
assert.equal(wins+losses+blocked,runs)
assert.equal(blocked,0)
assert(wins>0)
console.log({runs,wins,losses,blocked,avgCommands:steps/runs,avgWinningHealth:health/wins})
