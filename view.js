import {Print} from './paper.js'
import * as T from 'three';
import {fighter} from './fighters.js';
import {buildWorld} from './world.js';

const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>1-(1-t)**3;
const sin=Math.sin;
const F=Math.PI;
const slope=9/Math.hypot(9,6.5), lift=6.5/Math.hypot(9,6.5);
const vec=(e,y=0)=>new T.Vector3(e.x-2,y,e.z-2);
const free=g=>{
  const bin=new Set();
  g.traverse(o=>{
    if(o.geometry)bin.add(o.geometry);
    if(o.shadow?.map)bin.add(o.shadow.map);
    if(o.material)for(let m of [o.material].flat()){
      for(let key of Object.keys(m))if(m[key]?.isTexture)bin.add(m[key]);
      bin.add(m);
    }
  });
  for(const x of bin)x.dispose();
};

export class Court {
  constructor(redraw) {
    this.redraw=redraw;this.actors=new Map();this.chapter=-1;
    this.layer=document.querySelector('#stage');
    this.fx=document.querySelector('#fx');this.ctx=this.fx.getContext('2d');
    this.view=document.querySelector('#world');
    this.paused=false;
    this.af=null;
    this.fast=false;
    try{
      let gl=this.view.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
      if(!gl)throw Error('no webgl2');
      this.ren=new T.WebGLRenderer({canvas:this.view,context:gl,antialias:true,alpha:false});
      this.ren.shadowMap.enabled=true;this.ren.shadowMap.autoUpdate=false;
      this.ren.shadowMap.type=T.PCFSoftShadowMap;
      this.cam=new T.OrthographicCamera(-5,5,5,-5,0.05,80);
      this.cam.position.set(0,9,6.5);this.cam.lookAt(0,0,0);
      this.view.addEventListener('webglcontextlost',e=>{e.preventDefault();this.failed=true;document.body.classList.add('flat');this.mount(this.current);this.redraw()});
      this.view.addEventListener('webglcontextrestored',()=>location.reload());
    }catch{this.failed=true;document.body.classList.add('flat')}
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.last=0});
    window.addEventListener('resize',()=>this.size());
    this.size();this.tick(0);
  }
  size(){
    const {width:w,height:h}=this.layer.getBoundingClientRect();
    const desk=w>720, short=h<560;
    const rb=(desk?110:145),rt=(desk?78:96);
    const avail=short? Math.max(h-118,h*.67):Math.max(h-rt-rb,h*.54);
    this.px=Math.min(w/(desk?7.55:6.22),avail/(short?4.99:5.2));
    this.w=w;this.h=h;
    this.cx=w/2; this.cy=h/2+(short?-3:desk?2:-9);
    const scale=Math.min(2,devicePixelRatio||1,Math.max(1,Math.sqrt(1850000/(w*h))));
    this.fx.width=w*scale;this.fx.height=h*scale;this.ctx.setTransform(scale,0,0,scale,0,0);
    if(this.ren) {
      this.ren.setPixelRatio(Math.min(scale,this.quality||2));
      this.ren.setSize(w,h,false);
      this.cam.left=-w/2/this.px;this.cam.right=w/2/this.px;
      this.cam.top=this.cy/this.px;this.cam.bottom=-(h-this.cy)/this.px;
      this.cam.updateProjectionMatrix();
    }
    this.layer.style.setProperty('--tile',this.px+'px');
    this.layer.style.setProperty('--pitch',slope);
    this.layer.style.setProperty('--mid',this.cy+'px');
    if(this.current)this.redraw();
  }
  point(e,y=0){return [this.cx+(e.x-2)*this.px,this.cy+((e.z-2)*slope-y*lift)*this.px]}
  fromPointer(x,y){return {x:Math.round((x-this.cx)/this.px)+2,z:Math.round((y-this.cy)/this.px/slope)+2}}
  mount(s){
    this.current=s;
    if(this.failed){this.print??=new Print(this);this.print.set(s);return;}
    const ch=Math.floor(s.stage/3);
    if(this.chapter!==ch){
      if(this.scene)free(this.scene);
      this.scene=new T.Scene();this.actors.clear();this.chapter=ch;
      this.weather=buildWorld(this.scene,ch);
    }
    this.ren.shadowMap.needsUpdate=true;
    const live=new Set();
    for(const e of [s.hero,...s.enemies]){
      const hero=e===s.hero,id=hero?'me':e.id;
      const type=[e.weapon,e.boss,e.elite,e.armored].join('-');
      live.add(id);
      let g=this.actors.get(id);
      if(g&&g.userData.type!==type){this.drop(id);g=null}
      if(!g) {
        g=fighter({name:e.name,weapon:e.weapon,boss:!!e.boss,elite:!!e.elite,armored:!!e.armored,hero});
        g.userData.type=type;
        const shade=new T.Mesh(new T.CircleGeometry(.32,24),new T.MeshBasicMaterial({color:0x040b0c,opacity:.46,transparent:true,depthWrite:false}));
        shade.rotation.x=-F/2;shade.position.y=.021;g.add(shade);
        this.scene.add(g);this.actors.set(id,g);
      }
      g.position.copy(vec(e));g.visible=true;g.scale.setScalar(1);
      if(hero)g.rotation.y=s.stage===0&&s.turn===1&&!s.combo?-.62:.35;
      else g.rotation.y=Math.atan2(s.hero.x-e.x,s.hero.z-e.z);
    }
    for(const id of this.actors.keys())if(!live.has(id))this.drop(id);
  }
  drop(id){let g=this.actors.get(id);this.scene.remove(g);free(g);this.actors.delete(id)}
  tick(now){
    requestAnimationFrame(t=>this.tick(t));
    if(document.hidden||!this.current)return;
    if(this.last&&now-this.last<(this.af?14:this.paused?220:33))return;
    if(!this.paused&&this.last&&now-this.last>112) this.lag=(this.lag||0)+1;
    if(this.lag===7&&!this.quality){this.quality=1;this.size()}
    this.last=now;
    const t=now*.001;
    this.ctx.clearRect(0,0,this.w,this.h);
    if(!this.failed){
      this.weather?.(t);
      for(const [id,g] of this.actors)g.userData.pose?.(t+(id==='me'?0:parseInt(id)||0),'idle',0);
    }
    if(this.af){
      const a=this.af, u=clamp((now-a.start)/a.ms);
      a.frame(t,u);
      if(u>=1){this.af=null;a.done()}
    }
    if(this.failed)this.print?.update(t);
    if(!this.failed){if(this.af)this.ren.shadowMap.needsUpdate=true;this.ren.render(this.scene,this.cam)}
  }
  animate(ms,frame){return new Promise(done=>{this.af={ms:ms*(this.fast?.52:1),frame,start:performance.now(),done}})}
  slash(a,b,u,colour,amount,wide=false){
    const c=this.ctx,p=this.px;
    const [x0,y0]=this.point(a,.54), [x1,y1]=this.point(b,.54);
    const h=ease(clamp(u*1.8));
    c.save();c.translate(x0,y0);c.rotate(Math.atan2(y1-y0,x1-x0));
    const len=Math.hypot(x1-x0,y1-y0);
    c.globalAlpha=sin(u*F);
    c.shadowColor=colour;c.shadowBlur=p*.15;
    c.fillStyle=colour;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*h*.6,-p*.22,len*h+p*.35,0);
    c.quadraticCurveTo(len*h*.6,0,0,.5);c.fill();
    c.translate(len,0);
    const v=clamp((u-.24)/.76);
    c.lineWidth=p*.035;
    for(let i=0;i<11;i++){
      const phi=i*2.4,r=p*(i%3*.13+.34)*v;
      c.strokeStyle=i%2?'#fff9df':colour;
      c.beginPath();c.moveTo(Math.cos(phi)*r*.58,sin(phi)*r*.58);
      c.lineTo(Math.cos(phi)*r,sin(phi)*r);c.stroke();
    }
    if(wide){c.beginPath();c.arc(0,0,p*.42,-F*u*2,F*u*.6);c.strokeStyle='#fff9d3';c.stroke()}
    c.restore();
    if(u>.28&&amount){
      c.save();c.globalAlpha=clamp((1-u)*4);
      c.font='bold '+Math.max(21,p*.34)+'px Georgia';c.textAlign='center';
      c.shadowColor='#260e04';c.shadowBlur=6;
      c.fillStyle=colour;c.fillText(amount,x1,y1-p*(u+.1));c.restore();
    }
  }
  async strike(s,e,next,impact,damage){
    const me=this.actors.get('me'),foe=this.actors.get(e.id);
    const diff=next.enemies.find(v=>v.id===e.id),kill=!diff;
    const start=vec(s.hero),end=vec(next.hero);
    const aim=vec(e);
    const ranged=['bow','dart','chain'].includes(s.hero.weapon);
    let hit=false;
    await this.animate(kill?438:395,(t,u)=>{
      if(this.print)this.print.frame={u,next,target:e};
      if(me){
        const f=ease(clamp((u-(ranged?.3:.06))/(ranged?.67:.59)));
        me.rotation.y=Math.atan2(e.x-s.hero.x,e.z-s.hero.z);
        if(kill){me.position.lerpVectors(start,end,f);me.position.y=sin(f*F)*(ranged?.43:.17)}
        else me.position.lerpVectors(start,aim,sin(u*F)*.25);
        me.userData.pose?.(t,'strike',u);
        if(u>.33&&foe){
          foe.userData.pose?.(t,'hit',clamp((u-.33)*1.5));
          if(kill)foe.scale.setScalar(clamp(1-(u-.33)*2.25));
        }
      }
      if(u>.3&&!hit){hit=true;impact()}
      this.slash(s.hero,e,u,'#ffdf95',diff?.hp===e.hp?'破甲':'−'+damage,kill);
    });
    this.mount(next)
  }
  async step(s,next,attacks) {
    const me=this.actors.get('me');
    await this.animate(590,(t,u)=>{
      const v=clamp((u-.32)*1.5);
      if(this.print)this.print.frame={u,next};
      if(me){
        me.position.lerpVectors(vec(s.hero),vec(next.hero),ease(clamp(u*3)));
        if(u<.32)me.userData.pose?.(t,'walk',u*3);
        if(next.hero.hp<s.hero.hp&&v>0)me.userData.pose?.(t,'hit',v)
      }
      let shown=false;
      for(const e of s.enemies){
        const g=this.actors.get(e.id);
        const after=next.enemies.find(m=>m.id===e.id);
        if(!after)continue;
        if(g&&v>0){
          g.position.lerpVectors(vec(e),vec(after),v);
          if(e.x!==after.x||e.z!==after.z)g.userData.pose?.(t,'walk',v);
        }
        const atk=attacks.find(a=>a.id===e.id);
        if(atk&&v>0){
          const cell=atk.cells.find(c=>c.x===next.hero.x&&c.z===next.hero.z);
          if(g)g.userData.pose?.(t,'strike',v);
          if(cell){this.slash(e,cell,v,'#ff8c72',!shown&&next.hero.hp<s.hero.hp?'−'+(s.hero.hp-next.hero.hp):'',false);shown=true}
        }
      }
    });
    this.mount(next)
  }
}
