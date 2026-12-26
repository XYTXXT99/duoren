import {trial,trials} from './engine.js'
import {Court} from './view.js'
import {icon as I} from './icons.js'
import {start,act,targets,forecast,threats,legalMoves,incoming,attackCells,weapons,perks,stages} from './engine.js'

const $=s=>document.querySelector(s)
const board=$('#board'),hud=$('#hud'),modal=$('#modal')
const store={get(k,def=null){try{return JSON.parse(localStorage.getItem('dr_v1_'+k)??'null')??def}catch{return def}},
  set(k,v){try{localStorage.setItem('dr_v1_'+k,JSON.stringify(v));return true}catch{return false}}}
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1
const daySeed=()=>Number(new Date(Date.now()+28800000).toISOString().slice(0,10).replaceAll('-',''))
const challenge=Number(new URLSearchParams(location.search).get('seed'))>>>0
let state=store.get(challenge?'c'+challenge:'run')
const guide=!store.get('guided')&&!state?.kills&&!store.get('best',0)
if(state?.version!==1||!stages[state.stage]||!state.hero?.weapon)state=start(challenge||random())
let silent=store.get('mute',false),fast=store.get('fast',false),best=store.get('best',0)
let queue=[],watch=false,range=false,retreat=false,spot=null,inspect='',busy=false,dialog='',timer=0,toastId
let audio
const court=new Court(render)
court.fast=fast
const chapters=['风起','竹影','夜行','问鼎']
const cn='〇一二三四五六七八九十'
const seat=e=>e.x+':'+e.z
const same=(p,q)=>p&&q&&seat(p)===seat(q)
const preview=()=>queue.length?queue[queue.length-1].after:state
const at=(e,h=0)=>{const [x,y]=court.point(e,h);return 'left:'+x+'px;top:'+y+'px;'}
const symbol=(id,label,key=id,active=false,extra='')=>'<button class="symbol '+(active?'on ':'')+extra+'" data-a="'+id+'" title="'+label+'" aria-label="'+label+'">'+I(key)+'</button>'
const job=(id,label,kind='',disabled=false)=>'<button class="btn '+kind+'" data-a="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
function note(text,ms=1900){
 const el=$('#toast');clearTimeout(toastId);el.textContent=text;el.classList.add('up');toastId=setTimeout(()=>el.classList.remove('up'),ms)
}
function save(){
 if(!store.set(challenge?'c'+challenge:'run',state)&&!window.warnSave){window.warnSave=true;note('当前浏览器未允许保存进度')}
 if(state.best>best){best=state.best;store.set('best',best)}
}
function clickSound(type){
 if(silent)return
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
  const t=audio.currentTime,d=type==='tap'?.046:type==='hit'?.225:.14
  const g=audio.createGain(),b=audio.createBuffer(1,Math.floor(audio.sampleRate*d),audio.sampleRate),w=b.getChannelData(0)
  for(let i=0;i<w.length;i++)w[i]=(Math.random()*2-1)
  const f=audio.createBiquadFilter(),src=audio.createBufferSource()
  f.type='bandpass';f.Q.value=type==='hit'?1:3;f.frequency.setValueAtTime(type==='tap'?1650:type==='hit'?4700:430,t)
  f.frequency.exponentialRampToValueAtTime(type==='hit'?620:170,t+d)
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(type==='tap'?.14:.47,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d)
  src.buffer=b;src.connect(f);f.connect(g);g.connect(audio.destination);src.start(t)
 }catch{}
}
function resetPlan(){queue=[];spot=null;watch=false;range=false;retreat=false;inspect=''}
function roster(s){
 const good=targets(s)
 const marks=[...s.enemies,{...s.hero,id:'me',name:'你'}]
 let layout=''
 const showRange=range||queue.length>0||!!inspect
 if(!busy&&showRange&&!retreat){
   for(const p of attackCells(s))layout+='<i class="tile reach" style="'+at(p)+'"></i>'
 }
 const danger=threats(s),pending=new Map()
 if(watch||retreat||inspect||trial(s)==="storm"){
   for(const a of danger)if(a.id==="rain"||(!inspect||a.id===inspect)&&(watch||retreat||inspect))
    for(const p of a.cells)pending.set(seat(p),p)
   for(const p of pending.values())layout+='<i class="tile danger" style="'+at(p)+'"></i>'
 }
 if(retreat)for(const p of legalMoves(s)){
  const dmg=incoming(s,p.x,p.z)
  layout+='<button aria-label="落点 '+(p.x+1)+' '+(p.z+1)+'，预计损血 '+dmg+'" class="landing tile '+(dmg?'blood ':'')+(same(p,spot)?'here':'')+'" data-a="step'+seat(p)+'" style="'+at(p)+'">'+(dmg?'−'+dmg:same(p,s.hero)?'留':'◇')+'</button>'
 }
 if(queue.length&&!busy){
   const coords=[state.hero,...queue.map(q=>q.foe)]
   const path=coords.map(p=>court.point(p,.08).join(',')).join(' ')
   layout+='<svg class="path" width="100%" height="100%"><polyline points="'+path+'" fill="none" stroke="#ffdd91" stroke-width="2.4" stroke-dasharray="5 4" stroke-linecap="round"/></svg>'
   coords.slice(0,-1).forEach((p,i)=>{layout+='<b class="seq" style="'+at(p,.08)+'">'+(i||'始')+'</b>'})
 }
 for(const e of marks){
   let hero=e.id==='me',ok=good.includes(e.id),guard=e.armored
   const hp=e.maxHp>1&&!hero
   const sel=!retreat&&inspect===e.id
   const above=marks.find(p=>p.z===e.z-1&&p.x===e.x)
   const below=marks.find(p=>p.z===e.z+1&&p.x===e.x)
   const crowded=above||e.boss||e.elite
   const st=hero?'self':ok?'valid':'other'
   if(!retreat&&(hero||ok||sel))layout+='<i class="ring '+st+(sel?' chosen':'')+'" style="'+at(e)+'"></i>'
   let label=hero?'':(guard?I('shield',12):'')+(crowded?weapons[e.weapon].name.slice(-1):e.name)+(hp?'<small>'+e.hp+'</small>':'')
   layout+='<button class="unit '+st+(hp?' rank':'')+(e.boss?' boss':'')+(above?' low':'')+(above&&below?' middle':'')+(sel?' chosen':'')+'" style="'+at(e,.55)+'z-index:'+(10+e.z)+'" data-a="actor'+e.id+'" aria-label="'+(hero?'侠客':e.name)+' '+weapons[e.weapon].name+(ok?' 可攻击':'')+'" '+(busy||retreat?'disabled':'')+'>'+
   '<i class="mini">'+I(e.weapon,28)+'</i>'+
   (hero?'<span class="pointer"></span>':'<span class="label">'+label+'</span>')+'</button>'
 }
 board.innerHTML=layout
 board.classList.toggle('moving',retreat)
}
function status(s){
 const w=weapons[s.hero.weapon],e=s.enemies.find(x=>x.id===inspect),n=targets(s).length
 if(busy)return state.combo?'乘势追击 · '+state.combo+' 连斩':'交锋中'
 if(retreat){
  let dmg=incoming(s,spot.x,spot.z)
  return (same(spot,s.hero)?'原地收招':'移至选中位置')+'　'+(dmg>=s.hero.hp?'此处会战败':dmg?'预计失去 '+dmg+' 点气血':'不会受伤')
 }
 if(e){
   const f=forecast(s,e.id)
   return e.name+' · '+weapons[e.weapon].name+'　'+(f?f.kill?'可斩杀':f.damage?'可伤 '+f.damage+' 点':'只能破甲':'超出攻击范围')
 }
 if(queue.length){
  const q=queue[queue.length-1]
  if(!q.info.kill)return q.foe.name+'　'+(q.info.damage?'气血 '+q.foe.hp+' → '+(q.foe.hp-q.info.damage):'破除护甲')+' · 出招后收势'
  return '预演 '+queue.length+' 斩 · '+(s.phase!=='fight'?'可一举清场':('夺得'+w.name+(n?'，可继续点选':'，请确认出招')))
 }
 if(watch)return '红色为敌方攻击范围 · 原地损血 '+incoming(s,s.hero.x,s.hero.z)
 if(range)return w.name+' · '+w.desc+'　基础威力 '+w.power
 if(s.spent)return '招式已尽，点收招选择安全位置'
 if(!n)return '暂时够不到敌人，收招移动一步'
 if(!s.stage&&!s.combo&&!s.kills)return w.name+' · '+w.desc
 if(trial(s)==='storm'&&s.turn%2===0&&!s.combo)return '箭雨将至 · 收招时避开红区'
 if(s.turn===1&&!s.combo&&s.stage%3!==2)return trials[trial(s)][1]
 if(s.combo)return s.combo+' 连斩 · 夺得'+w.name+'，还可继续出招'
 if(s.turn===1)return stages[s.stage].desc
 return '点金圈目标预演，或收招调整站位'
}
function render(){
 const s=preview(),live=state.phase==='fight',stage=stages[state.stage],wp=weapons[s.hero.weapon],hp=state.hero
 const progress=state.stage%3
 $('#stage').dataset.tint=state.seed%3
 $('#stage').classList.toggle('duel',progress===2)
 const action=queue.length?'execute':retreat?'confirm':'end'
 const text=queue.length?'出招'+(queue.length>1?' ×'+queue.length:''):retreat?'确认落点':'收招'
 const chart=Array.from({length:3},(_,i)=>'<i class="'+(i<progress?'done':i===progress?'now':'')+'"></i>').join('')
 hud.innerHTML='<header><div class="signature"><b>夺刃</b><span>江<br>湖</span></div><button class="level" data-a="route" aria-label="查看关卡"><small>第'+cn[stage.chapter+1]+'章 · '+chapters[stage.chapter]+'<em>'+chart+'</em></small><strong>'+stage.name+'</strong></button>'+
 '<div class="tools"><span class="cash">'+I('coins',18)+state.coins+'</span>'+symbol('sound',silent?'开启音效':'关闭音效',silent?'mute':'sound')+symbol('pause','暂停与设置')+'</div></header>'+
 '<div class="rail"><div class="turn">'+trials[trial(state)][0]+' · 第 <b>'+state.turn+'</b> 回合</div>'+symbol('watch','查看敌方攻势','eye',watch)+symbol('help','玩法说明')+'</div>'+
 '<footer><div class="call">'+(busy?'':'<i></i>')+'<span>'+status(s)+'</span>'+(busy?'':'<i></i>')+'</div>'+
 '<div class="bar"><div class="left"><button data-a="range" aria-label="查看兵器范围" class="weapon '+(range?'on':'')+'">'+I(s.hero.weapon,38)+'</button>'+
 '<div class="stat"><strong>'+wp.name+'</strong><div class="health">'+I('health',14)+'<div class="meter"><i style="width:'+hp.hp/hp.maxHp*100+'%"></i></div><span>'+hp.hp+'<small> / '+hp.maxHp+'</small></span></div></div></div>'+
 '<div class="right">'+(queue.length?job('undo',I('back')+'撤回','second'):retreat?job('cancel','取消','second'):job('book',I('book')+'心法'+(state.perks.length?'<small>'+state.perks.length+'</small>':''),'second'))+
 job(action,(queue.length?I('sword'):I('step'))+text,'primary',busy||!live)+'</div></div></footer>'
 roster(s)
}
function plan(id){
 const s=preview(),foe=s.enemies.find(e=>e.id===id),info=forecast(s,id)
 if(!info||!foe){if(foe){inspect=inspect===id?'':id;render()}return}
 const after=act(s,{type:'attack',id})
 queue.push({id,foe,info,after})
 inspect='';watch=false;range=false;court.mount(after);render()
}
async function execute(){
 const orders=[...queue]
 if(!orders.length||busy)return
 resetPlan();busy=true;court.mount(state);render()
 try{
  for(const q of orders){
    await court.strike(state,q.foe,q.after,()=>clickSound('hit'),q.info.damage)
    state=q.after;save();render()
  }
 }finally{busy=false}
 if(state.combo>=3&&state.enemies.length)note(state.combo+' 连斩')
 refresh()
}
async function resolveTurn(){
 const before=state,after=act(state,{type:'end',...spot})
 if(after===before)return
 busy=true;resetPlan();render();clickSound('step')
 try{await court.step(before,after,threats(before));state=after;save()}finally{busy=false}
 if(before.hero.hp>state.hero.hp)note('气血 −'+(before.hero.hp-state.hero.hp))
 refresh()
}
function refresh(){
 court.mount(state);render()
 open(state.phase==='fight'?'':state.phase)
}

const scrollItem=(id,mode,price=0)=>{
 const p=perks[id]
 return '<button class="leaf" '+(mode?'data-a="'+mode+'_'+id+'"':'disabled')+(price>state.coins?' disabled':'')+'><span class="seal">'+p.name[0]+'</span><span><b>'+p.name+'</b><small>'+p.desc+'</small></span>'+(price?'<em>'+I('coins',16)+price+'</em>':mode?I('arrow'):'')+'</button>'
}
function open(name){
 clearTimeout(timer);dialog=name;court.paused=!!name;modal.hidden=!name
 $('#stage').inert=!!name
 if(!name){modal.innerHTML='';return}
 let title='',caption='',body='',buttons='',canClose=true
 const h=state.hero,lv=stages[state.stage],up=stages[state.stage+1]
 const info='<div class="results"><div>气血<b>'+h.hp+' / '+h.maxHp+'</b></div><div>银两<b>'+state.coins+'</b></div><div>最高连斩<b>'+state.best+'</b></div></div>'
 const list=a=>'<div class="list">'+a.join('')+'</div>'
 switch(name){
 case 'pause':
   title='暂歇';caption=(challenge===daySeed()?'每日试炼':challenge?'好友挑战':lv.name)+'　·　第 '+(state.stage+1)+' / 12 战'
   body=info+'<div class="settings">'+job('sound',I(silent?'mute':'sound')+'音效'+(silent?'关':'开'))+job('fast',I('step')+(fast?'快速演出':'正常演出'))+job('share',I('share')+'同局挑战')+job('restart',I('repeat')+'重开一局')+job(challenge?'home':'daily',I('coin')+(challenge?'回到普通局':'每日试炼'))+job('weapons',I('sword')+'兵器谱')+'</div><p>局号 '+state.seed+'　·　历史最高 '+best+' 连斩</p>'
   buttons=job('close','继续战斗','primary')
   break
 case 'restart':
   title='重新入阵';caption='当前进度将被替换';body=challenge?'<p>可重打这场挑战，或回到原来的普通局。</p>':'<p>可重打同一局，也可以换一套随机阵容和心法。</p>'
   buttons=job('again','重打本局')+job('new',challenge?'回普通局':'全新一局','primary')
   break
 case 'share':
   title='同局挑战';caption='局号 '+state.seed
   body='<p>把链接交给朋友，从第一战开始挑战同一个随机局。不同的夺刃顺序会影响后续站位。</p><input readonly id="link" aria-label="挑战链接" value="'+seedLink()+'">'
   buttons=job('copy','复制链接','primary')
   break
 case 'route':
   title='江湖行程';caption='第 '+(state.stage+1)+' 战 · 共十二战'
   body=list(stages.map((v,i)=>'<div class="leaf '+(i===state.stage?'hereNow':'')+'"><em>'+(i<state.stage?'✓':i+1)+'</em><span><b>'+v.name+' · '+trials[trial(state,i)][0]+'</b><small>'+(v.boss?v.desc:trials[trial(state,i)][1])+'</small></span></div>'))
   buttons=job('close','回到战场','primary');break
 case 'guide':
   title='初入江湖';caption='夺刃 · 只需三步'
   body='<div class="how"><b>一　你是白衣侠客</b><p>先点金圈里的敌人。斩敌后，你会跳到他的位置，换上他的兵器。</p><b>二　接着点下一人</b><p>试着把金圈目标连起来。点错了能撤回，点「出招」才真正动手。</p><b>三　避开红区</b><p>够不到人时，点「收招」选安全落点。点左上关名能看本局行程。</p></div>'
   buttons=job('close','入阵','primary');break
 case 'help':
   title='夺刃要诀';caption='先看兵器，再定顺序'
   body='<div class="how"><b>一　瞄准金圈</b><p>你是白衣侠客。点击金圈目标预演，再点下一人可接招。点「出招」或再点自己确认，出招前可随时撤回。</p><b>二　斩敌换刃</b><p>击杀就会落到敌人脚下，换用他的兵器继续攻击。斧可直接破甲，普通兵器先破甲再斩。精英和首领要看剩余气血。</p><b>三　收招避险</b><p>没能击杀或够不到下一个人时，点「收招」选择邻近空地或原地。避开红区，再确认落点。眼睛图标可随时查看敌方攻势。</p><b>四　临阵变招</b><p>点击左下兵器查看范围。每战后选一门心法，首领战前可花银两补血、买心法。</p></div>'
   buttons=job('route','关卡行程')+job('close','明白了','primary')
   break
 case 'book':
   title='随身心法';caption='本局已习得 '+state.perks.length+' 门'
   body=(state.perks.length?list(state.perks.map(id=>scrollItem(id))):'<p>第一战结束后，从三门心法中选择一门。所有心法只在本局生效。</p>')+'<p>手中兵器 · '+weapons[preview().hero.weapon].name+'</p>'
   buttons=job('weapons','兵器谱')+job('close','回到战场','primary')
   break
 case 'weapons':
   title='兵器谱';caption='基础威力与攻击范围'
   body=list(Object.entries(weapons).map(([k,w])=>'<div class="leaf">'+I(k,26)+'<span><b>'+w.name+'</b><small>'+w.desc+'</small></span><em>'+w.power+'</em></div>'))
   buttons=job('book','心法')+job('close','回到战场','primary')
   break
 case 'reward':
   title='择一门心法';caption=lv.name+' · '+(state.combo>=2?state.combo+' 连斩破阵':'已破阵');canClose=false
   body=list(state.choices.map(id=>scrollItem(id,'choose')))+'<p>下一站　'+(state.stage%3===1?'驿馆 · 战前整备':up.name+' · '+trials[trial(state,state.stage+1)][1])+'</p>'
   break
 case 'shop':
   title='驿馆';caption='迎战 '+up.boss+' · '+up.name;canClose=false
   body='<p>'+up.desc+'</p><div class="balance">气血 '+h.hp+' / '+h.maxHp+' <span>'+I('coins',16)+state.coins+' 两</span></div>'+list(state.shop.map(v=>scrollItem(v.id,'buy',v.price)))+'<div class="settings">'+job('heal','补 4 气血 · 10 两','',state.coins<10||h.hp===h.maxHp)+job('reroll','换一批 · 5 两','',state.coins<5)+'</div>'
   buttons=job('next','启程迎战','primary')
   break
 case 'win':case 'lose':
   canClose=false;title=name==='win'?'天下无刃':'折戟江湖';caption='第 '+(state.stage+1)+' 战 · '+lv.name
   body=info+'<p>共斩 '+state.kills+' 人　·　习得 '+state.perks.length+' 门心法</p>'+job('shareEnd',I('share')+'分享同局挑战')
   buttons=job('again','再战本局')+job('new',challenge?'回普通局':'全新一局','primary')
 }
 modal.innerHTML='<section class="scroll" aria-label="'+title+'">'+(canClose?symbol('close','关闭'):'')+'<div class="caption">'+caption+'</div><h2>'+title+'</h2>'+body+'<div class="dialogbuttons">'+buttons+'</div></section>'
 if(name==='share')$('#link').select()
}
function closeModal(){open(state.phase==='fight'?'':state.phase)}
function seedLink(){
 const u=new URL(location.protocol.startsWith('http')?location.href:'https://xytxxt99.github.io/duoren/')
 u.hash='';u.search='?seed='+state.seed;return u.href.replace(/[<>"']/g,encodeURIComponent)
}
async function share(copy){
 const url=seedLink()
 try{
   if(navigator.share&&!copy){await navigator.share({title:'夺刃 · 同局挑战',text:'试试你能打出几连斩？',url});return}
   if(navigator.clipboard)await navigator.clipboard.writeText(url)
   else {open('share');if(!document.execCommand('copy'))return}
   note('已复制同局挑战链接')
 }catch(e){if(e.name!=='AbortError')open('share')}
}
function command(a){
 if(busy||!a)return
 clickSound('tap')
 switch(a){
  case 'execute':execute();return
  case 'confirm':resolveTurn();return
  case 'undo':queue.pop();inspect='';court.mount(preview());break
  case 'end':watch=false;retreat=true;spot={x:state.hero.x,z:state.hero.z};range=false;inspect='';break
  case 'cancel':retreat=false;spot=null;break
  case 'watch':watch=!watch;inspect='';range=false;break
  case 'range':range=!range;inspect='';watch=false;break
  case 'close':closeModal();return
  case 'route':case 'help':case 'pause':case 'book':case 'restart':case 'example':case 'weapons':open(a);return
  case 'share':case 'shareEnd':case 'copy':share(a==='copy');return
  case 'fast':fast=!fast;court.fast=fast;store.set('fast',fast);open(dialog);return
  case 'sound':silent=!silent;store.set('mute',silent);if(!silent)clickSound('tap');if(dialog)open(dialog);break
  case 'daily':case 'home':{
   const dest=new URL(location.href);dest.hash='';dest.search=a==='daily'?'?seed='+daySeed():''
   location.assign(dest.href);return
  }
  case 'again':case 'new':
   if(a==='new'&&challenge){command('home');return}
   state=start(a==='again'?state.seed:random());resetPlan();save();refresh();return
  case 'actorme':if(queue.length)execute();else command('range');return
  default:
   if(a.startsWith('actor')){
     const id=a.slice(5)
     if(queue.length&&queue[queue.length-1].id===id){execute();return}
     plan(id);return
   }
   if(a.startsWith('step')){
     const [x,z]=a.slice(4).split(':').map(Number);spot={x,z};break
   }
   const [type,id]=a.split('_'),next=act(state,{type,id})
   if(next===state)return
   state=next;resetPlan();save();refresh();return
 }
 render()
}
let held=false,drag=false,down
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button[data-a]');held=false;drag=false;clearTimeout(timer)
 if(!b||dialog||busy||retreat||!b.classList.contains('unit'))return
 const id=b.dataset.a.slice(5)
 down={x:e.clientX,y:e.clientY,id}
 if(id!=='me')timer=setTimeout(()=>{
  if(!down)return
  held=true;inspect=id;watch=false;render()
  const enemy=preview().enemies.find(v=>v.id===id)
  if(enemy)note(enemy.name+'　'+weapons[enemy.weapon].desc+' · 伤害 '+enemy.damage)
 },440)
})
document.addEventListener('pointermove',e=>{
 if(!down||dialog||busy||retreat||held)return
 if(!drag&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>14){
  clearTimeout(timer);drag=true
  if(targets(preview()).includes(down.id))plan(down.id)
 }
 if(!drag)return
 const s=preview()
 for(const target of targets(s)){
  const enemy=s.enemies.find(v=>v.id===target),[x,y]=court.point(enemy,.55)
  if(Math.hypot(x-e.clientX,y-e.clientY)<court.px*.37){plan(target);break}
 }
})
document.addEventListener('pointerup',()=>{clearTimeout(timer);down=null})
document.addEventListener('pointercancel',()=>{clearTimeout(timer);down=null;drag=false;held=false})
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-a]')
 if(held||drag){held=false;drag=false;return}
 if(e.target===modal&&state.phase==='fight')closeModal()
 else if(btn&&!btn.disabled)command(btn.dataset.a)
 else if(!busy&&!dialog&&!retreat){inspect='';range=false;watch=false;render()}
})
document.addEventListener('keydown',e=>{
 if(busy)return
 if(e.key==='Escape'){
   if(dialog)closeModal()
   else if(queue.length)command('undo')
   else if(retreat)command('cancel')
   else command('pause')
 }
 if(!dialog&&e.key==='Enter'&&!e.target.closest('button')){
   if(queue.length)execute()
   else if(retreat)resolveTurn()
 }
})
save();refresh()
if(guide&&state.phase==='fight')open('guide')
store.set('guided',true)
requestAnimationFrame(()=>requestAnimationFrame(()=>$('#start').remove()))
