// Render these only for browsers with no WebGL 2 support. Use the same geometry,
// character rig, lighting and camera angle as the interactive renderer.
import * as T from 'three'
import {fighter} from './fighters.js'
import {buildWorld} from './world.js'
import {weapons} from './engine.js'
const cam=(w,h)=>{
 const c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.05,90)
 c.position.set(0,27,19.5);c.lookAt(0,0,0)
 return c
}
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
const snap=(s,c)=>{renderer.render(s,c);return renderer.domElement.toDataURL('image/webp',.91).split(',')[1]}
window.background=i=>{
 const scene=new T.Scene()
 buildWorld(scene,i)(1.6)
 scene.fog.density/=3
 renderer.setSize(1760,1540,false)
 return snap(scene,cam(16,14))
}
window.models=()=>{
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xc6e6ff,0xbc9991,1.65))
 const sun=new T.DirectionalLight(0xfff4db,2.04)
 sun.position.set(-3.5,8,-3.3);scene.add(sun)
 const rim=new T.DirectionalLight(0xffbc89,.73)
 rim.position.set(3,2,3);scene.add(rim)
 const keys=Object.keys(weapons)
 const bosses=['铁面将军','飞叶夫人','禁军统领','百兵宗师','百兵宗师','百兵宗师']
 const arms=['axe','dart','staff','sword','spear','bow']
 for(let row=0;row<12;row++)for(let col=0;col<10;col++){
   if(row===10&&col>=6)continue
   const boss=row===10,hero=(row>=3&&row<=8)||row===11
   const g=fighter({name:boss?bosses[col]:'',weapon:boss?arms[col]:keys[col],boss,hero,elite:row===1,armored:row===2})
   g.rotation.y=hero?-.62:-.43
   if(row===11)g.rotation.y=-2.52
   g.position.set((col-4.5)*2,0,((row-5.5)*2+.36)/ (9/Math.hypot(9,6.5)))
   const attacking=row===9||(row>3&&row<9)
   g.userData.pose(1.3,attacking?'strike':'idle',row===9?.43:(row-3)/6)
   scene.add(g)
 }
 renderer.setSize(2160,2592,false)
 return snap(scene,cam(20,24))
}
