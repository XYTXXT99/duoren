// Canvas renderer for devices without WebGL2. The baked frames come from our
// Three.js models: each sprite is two world units wide and two units high.
import {weapons} from './engine.js'
const names=Object.keys(weapons)
function source(url) {
  const image=new Image()
  image.src=url
  return image
}
const ok=img=>img?.complete&&img.naturalWidth>0
export class Print {
  constructor(court){
    this.c=court
    this.stage=document.createElement('canvas')
    this.stage.className='paper'
    this.c.view.after(this.stage)
    this.ctx=this.stage.getContext('2d')
    this.units=source('units.webp');this.ready=false
    this.ch=-1;this.layers=[]
  }
  set(s){
    const i=Math.floor(s.stage/3)
    if(this.ch!==i){
      this.ch=i
      this.bg=source('court'+i+'.webp');this.ready=false
    }
    this.frame=null
    this.actors=[...s.enemies,s.hero].map(e=>{
      const hero=e===s.hero
      const row=hero?3:e.boss?10:e.elite?1:e.armored?2:0
      let col=names.indexOf(e.weapon)
      if(e.boss)col=this.ch===3?['sword','spear','bow'].indexOf(e.weapon)+3:this.ch
      return {row,col,hero,e}
    })
    this.changed=true
  }
  update(t){
    const c=this.c,img=this.units
    if(!ok(img)||!ok(this.bg)){
      if(!this.ready)document.body.classList.add('flat')
      return
    }
    if(!this.ready||this.changed||this.stage.width!==c.fx.width||this.stage.height!==c.fx.height){
      document.body.classList.remove('flat')
      this.stage.width=c.fx.width;this.stage.height=c.fx.height
      this.ready=true;this.changed=false
      const x=this.stage.width/c.w
      this.ctx.setTransform(x,0,0,x,0,0)
      this.stage.style.background='url("'+this.bg.getAttribute('src')+'") no-repeat '+(c.cx-8*c.px)+'px '+(c.cy-7*c.px)+'px / '+(16*c.px)+'px '+(14*c.px)+'px'
    }
    const g=this.ctx,p=c.px,frame=this.frame
    g.clearRect(0,0,c.w,c.h)
    const actors=[]
    for(const it of this.actors){
      const {hero,e,col}=it
      let {row}=it
      let {x,z}=e,fade=1,mirror=!hero&&c.current.hero.x>x
      if(frame){
        const {u,next,target}=frame
        const to=hero?next.hero:next.enemies.find(o=>o.id===e.id)
        if(!to)fade=Math.max(0,Math.min(1,(.69-u)*4))
        if(hero&&target){
          mirror=target.x>x
          row=4+Math.min(4,Math.floor(u*5))
          if(target.z<e.z&&u<.24)row=11
        }
        if(to){
          const a=target?Math.min(1,u*1.58):hero?Math.min(1,u*3):Math.max(0,(u-.32)/.68)
          x+=(to.x-x)*a;z+=(to.z-z)*a
        }
        if(!hero&&row===0&&u>.4&&u<.8&&!target&&e.intent.length)row=9
      }
      actors.push({x,z,mirror,row,col,fade})
    }
    for(const item of actors.sort((a,b)=>a.z-b.z)){
      const [x,y]=c.point(item)
      g.save();g.globalAlpha=item.fade;g.translate(x,y)
      g.fillStyle='#04090ca8';g.beginPath();g.ellipse(.025*p,.015*p,.32*p,.17*p,-.19,0,Math.PI*2);g.fill()
      if(item.mirror)g.scale(-1,1)
      g.drawImage(img,item.col*216,item.row*216,216,216,-p,-1.36*p,p*2,p*2)
      g.restore()
    }
    g.fillStyle='#fcd8889c'
    for(let i=0;i<46;i++){
      const x=(i*.618+Math.sin(t*.4+i)*.023)%1,y=(i*.371+t*(.017+i%3*.009))%1
      g.fillRect(x*c.w,y*c.h,1+i%2,1.6)
    }
  }
}
