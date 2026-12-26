import * as T from 'three'

// A small theatre of tiled eaves, canals and stone. World units coincide with the
// combat coordinates, but the paving stones deliberately have a different rhythm.
const TAU=Math.PI*2, {sin,cos,max,min,abs,pow}=Math
function rng(s) { return ()=>((s=Math.imul(s,1664525)+1013904223>>>0) / 4294967296) }
function paint(n,draw){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d',{willReadFrequently:true});draw(ctx,n)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
function bloom(ctx,x,y,r,color) {
  const f=ctx.createRadialGradient(x,y,0,x,y,r)
  f.addColorStop(0,color);f.addColorStop(1,'transparent')
  ctx.fillStyle=f;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function path(ctx,points,ink,w=1){
  ctx.beginPath()
  for(const p of points) ctx.lineTo(...p)
  if(!w){ctx.fillStyle=ink;ctx.fill()}
  else{ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke()}
}
function grain(ctx,n,rnd,intensity=15){
  const pixels=ctx.getImageData(0,0,n,n),b=pixels.data
  let noise=Math.floor(rnd()*4294967296)
  const amplitude=intensity/256
  for(let i=0;i<b.length;i+=4){
    noise=(Math.imul(noise,1664525)+1013904223)|0
    const v=(noise>>24)*amplitude
    b[i]+=v;b[i+1]+=v;b[i+2]+=v
  }
  ctx.putImageData(pixels,0,0)
}
function stone(ch) {
  const rnd=rng(890), snow=ch===3
  return paint(1024,(c,n)=>{
    c.fillStyle='#12232a';c.fillRect(0,0,n,n)
    let y=0
    for(let row=0;y<n;row++){
      const h=n-y<145?n-y:Math.round(59+rnd()*45);let x=0
      while(x<n){
        const w=n-x<274?n-x:Math.round((row%2===0 && !x?65:120)+rnd()*101)
        const a=x+1,b=y+1,l=x+w-1,d=y+h-1,v=rnd()*14-5
        const base=[[51,72,77],[50,76,70],[58,68,74],[71,85,97]][ch]
        const tint=base.map(k=>Math.round(k+v))
        const outline=[[a+2,b],[l-4,b],[l,b+4],[l,d-2],[l-3,d],[a+4,d],[a,d-4],[a,b+2]]
        path(c,outline,'rgb('+tint.join(',')+')',0)
        c.save();c.clip()
        path(c,[[a+2,d],[a+2,b+1],[l,b+1]],'rgba(147,181,182,.35)',1.8)
        path(c,[[a,d-1],[l-1,d-1],[l-1,b+1]],'rgba(2,12,21,.24)',2)
        for(let i=0;i<18;i++){
          const u=x+rnd()*w,f=y+rnd()*h
          c.save();c.translate(u,f);c.rotate(rnd()*.5-.24);c.scale(1,rnd()*.6+.07)
          bloom(c,0,0,15+rnd()*45,rnd()>.5?'#b6e6eb21':'#0814113b');c.restore()
        }
        if(rnd()<.45) {
          let px=a+w*rnd(),py=b,dx=rnd()<.5?-.65:.65
          const ps=[[px,py]]
          for(let i=0,m=3+rnd()*8;i<m;i++){
            px+=(rnd()-.5)*12+dx*9;py+=rnd()*10;ps.push([px,py])
          }
          path(c,ps,'#0c1e2399',1.45)
          path(c,ps.map(([i,j])=>[i+1,j+1]),'#9ac6c333',.9)
        }
        c.restore()
        x+=w
      }
      y+=h
    }
    c.globalCompositeOperation='screen'
    for(let i=0;i<2100;i++){
      const u=rnd()*n,f=rnd()*n
      path(c,[[u,f],[u+rnd()*14,f+rnd()*4]],rnd()<.15?'#a9b8af2e':'#a9bbc01a',.7+rnd())
    }
    c.globalCompositeOperation='source-over'
    const snowColor=snow?'#cbdce9b5':'#071b24aa'
    for(let i=0;i<280;i++){
      c.save(); c.translate(512,512); c.rotate(Math.floor(rnd()*4)*Math.PI/2)
      bloom(c,(rnd()-.5)*1024,-535+rnd()*17,25+rnd()*100,snowColor);c.restore()
    }
    // Bronze corner joins inlaid in the rim.
    c.save();c.translate(512,512)
    for(let j=0;j<4;j++){
      c.rotate(Math.PI/2)
      path(c,[[-495,0],[-495,-395],[-482,-395],[-482,-482],[-395,-482],[-395,-495],[0,-495]],'#dcba7b78',1.7)
      path(c,[[-495,-406],[-495,-495],[-406,-495],[-406,-471],[-471,-471],[-471,-406],[-495,-406]],'#dbad6d9c',3)
      for(let i=0;i<4;i++){
        const a=-478+i*17
        path(c,[[a,-455],[a+6,-461],[a+12,-455],[a+6,-449],[a,-455]],'#deb87494',1.7)
      }
    }
    c.restore()
    if(ch===2){
      // Bronze inscription on the imperial plaza.
      c.save();c.translate(512,512)
      c.strokeStyle='#cea76070'
      for (const [r,w] of [[201,2],[205,1.5],[235,3],[245,1.5],[246,1]]){
        c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
      }
      for(let i=0;i<32;i++){
        c.rotate(TAU/32)
        path(c,[[207,0],[219,-16],[232,0],[219,16],[207,0]],'#ecbc7360',2.6)
        path(c,[[213,0],[219,-10],[225,0],[219,10],[213,0]],'#ecbc7346',2)
        if(!(i%4)){
          path(c,[[123,0],[161,-16],[193,0],[161,16],[123,0]],'#ffe59950',3)
          path(c,[[135,0],[162,-7],[188,0],[162,7]],'#ffcf7743',0)
        }
      }
      c.restore()
      c.fillStyle='#94352226';c.fillRect(0,0,n,n)
    }
    // Baked pools of candlelight and vertical glints in damp paving.
    c.globalCompositeOperation='screen'
    for(const u of [0,n])for(const f of [110,910]){
      bloom(c,u,f,250,'#ff7b3059');bloom(c,u,f,130,'#ff872c55')
    }
    for(const u of [277,747]) {
      bloom(c,u,20,150,'#f9682c69')
      for(let i=0;i<300;i++){
        const f=rnd()*300
        c.fillStyle='rgba(242,148,80,'+(rnd()*.25*(1-f/300))+')'
        c.fillRect(u+(rnd()+rnd()+rnd()-1.5)*16,f,rnd()*14,rnd()*2.8)
      }
    }
    c.globalCompositeOperation='source-over'
    grain(c,n,rnd)
  })
}
// Static art is baked to two vertex-colour batches. Geometry has no dependency
// on dynamic fighters and can be disposed at the end of a chapter.
function art(scene) {
  let p=[],n=[],c=[],index=[]
  const color=new T.Color(),A=new T.Vector3(),B=new T.Vector3(),U=new T.Vector3(),V=new T.Vector3(),D=new T.Vector3()
  function face(a,b,d,e,col,lum=1){
    const k=p.length/3
    A.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]); B.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);A.cross(B).normalize()
    color.set(col).multiplyScalar(lum)
    for (const v of e?[a,b,d,e]:[a,b,d]){
      p.push(v[0],v[1],v[2]);c.push(color.r,color.g,color.b);n.push(A.x,A.y,A.z)
    }
    index.push(k,k+1,k+2)
    if(e) index.push(k,k+2,k+3)
  }
  function box(x,y,z,w,h,l,col){
    w*=.5;h*=.5;l*=.5
    const a=[x-w,y-h,z-l],b=[x+w,y-h,z-l],d=[x+w,y-h,z+l],e=[x-w,y-h,z+l]
    const f=[x-w,y+h,z-l],g=[x+w,y+h,z-l],j=[x+w,y+h,z+l],k=[x-w,y+h,z+l]
    face(e,d,j,k,col); face(b,a,f,g,col);face(f,k,j,g,col)
    face(a,e,k,f,col);face(d,b,g,j,col)
  }
  function taper(a,b,ra,rb,col,m=7,cap=true){
    D.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    if(!D.lengthSq()) return
    if(abs(D.z)>.91) U.set(1,0,0);else U.set(0,0,1)
    U.cross(D).normalize();V.crossVectors(D,U)
    let av,bv
    for(let i=0;i<=m;i++){
      const t=TAU*i/m
      A.copy(U).multiplyScalar(cos(t)).addScaledVector(V,sin(t))
      const aa=[a[0]+A.x*ra,a[1]+A.y*ra,a[2]+A.z*ra],bb=[b[0]+A.x*rb,b[1]+A.y*rb,b[2]+A.z*rb]
      if(i) {
        face(av,aa,bb,bv,col)
        if(cap)face(bv,bb,b,null,col)
      }
      av=aa;bv=bb
    }
  }
  function finish(lit=true){
    // Bake soft illumination, pools around lanterns and contact shading.
    if(lit)for(let j=0;j<p.length;j+=3){
      const x=abs(p[j]),y=p[j+1],z=p[j+2],a=abs(z)
      const trees=x>2.9&&y>.4&&a<5.83
      const shade=trees?min(1,max(.26,(y-.36)*.65+.24)):min(1,max(.27,.67+y*.58))
      const edge=2/(2+max(0,x-2.76)**2+max(0,a-4.04)**2)
      const moon=.26+edge*.53
      const falloff=shade*moon
      const dx=x-2.767, dz=a-2.01
      const east=max(0,1.52-(dx*dx+(y-.902)**2*.79+dz*dz))
      const door=max(0,1.91-((x-1.27)**2+(y-.733)**2*.62+(z+3.22)**2))
      const light=east*east*.63+door*door*.63
      const spot=light*(trees?.62:1)
      c[j]*=falloff*.73+spot*2.68
      c[j+1]*=falloff*1.04+spot*.88
      c[j+2]*=falloff*1.29+spot*.16
      c[j]+=spot*.012
      c[j+1]+=spot*.0038
      if(trees){c[j+1]+=.003;c[j+2]+=.009}
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    if(lit) geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
    geo.setIndex(index)
    const opts={side:T.DoubleSide,vertexColors:true}
    const mesh=new T.Mesh(geo,lit?new T.MeshLambertMaterial(opts):new T.MeshBasicMaterial(opts))
    scene.add(mesh);p=[];n=[];c=[];index=[];return mesh
  }
  return {face,box,taper,finish}
}
export function buildWorld(scene,chapter=0){
  const ch=chapter&3, snowy=ch===3, bamboo=ch===1, palace=ch===2
  const rnd=rng(710+ch),rand=(a,b)=>a+(b-a)*rnd(),choose=a=>a[Math.floor(rnd()*a.length)]
  const {face,box,taper,finish}=art(scene)
  const foliage=snowy?[0x6a868a,0x63827b,0x456a6f,0x89a6a3,0xd7e1e1]:bamboo?[0x557b56,0x699651,0x699862,0x2d5642]:[0xbb2222,0xc64315,0xf7761c,0xa31413,0xcb371b,0x711019]
  const poles=[],windows=[],candles=[],effects=[]
  const wood=palace?0x8a2c24:0x5d352d,old=0x321f20,iron=0x182627,gold=0xc7944c,granite=0x43545b
  const colTop=snowy?0xb4c6ca:0x536770, red=palace?0xa13726:0x752b22
  const round=(x,y,z,r,h,col,m=9)=>taper([x,y,z],[x,y+h,z],r,r,col,m)
  scene.background=new T.Color(0x101d2a)
  scene.fog=new T.FogExp2(snowy?0x9ebecd:0x142735,.023)
  scene.add(new T.HemisphereLight(0xc6e6ff,0xbc9991,1.52))
  const sun=new T.DirectionalLight(0xfff4db,2.04)
  sun.position.set(-3.5,8,-3.3);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:2,far:18})
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;sun.shadow.bias=-.00035;sun.shadow.radius=2
  scene.add(sun)
  const rim=new T.DirectionalLight(0xffbc89,.64)
  rim.position.set(3,2,3);scene.add(rim)
  function flat(w,z,y,mat){
    const plane=new T.Mesh(new T.PlaneGeometry(w,z),mat)
    plane.rotation.x=-Math.PI/2;plane.position.y=y;scene.add(plane);return plane
  }
  const paving=stone(ch)
  const floor=flat(5.02,5.02,-.004,new T.MeshPhongMaterial({map:paving,shininess:24,specular:0x142327}))
  floor.receiveShadow=true
  box(0,-.435,0,5.41,.824,5.41,0x1b2c33)
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const j=(i-4.5)*.5
      box(j,-.086,s*2.612,.486,.177,.218,colTop)
      box(s*2.612,-.086,j,.218,.177,.486,colTop)
    }
    for(let i=0;i<(s<0?4:6);i++){
      const z=s*(2.79+.197*i),y=s<0?i*.062:-i*.062
      box(0,y-.083,z,2.68,.142,.2,granite)
      box(0,y-.022,z-s*.063,2.65,.03,.054,colTop)
      for(const side of [-1,1])box(side*1.41,y,z,.14,.22,.207,colTop)
    }
  }
  // Stone balusters with layers of lacquer, brass and worn coping.
  function post(x,z,base=0,k=1){
    box(x,base+.036,z,.196,.17,.196,granite)
    box(x,base+.106,z,.208,.052,.208,colTop)
    box(x,base+.279*k,z,.122,.383*k,.122,wood)
    box(x,base+.45*k,z,.14,.029,.14,gold)
    box(x,base+.49*k,z,.178,.06,.178,colTop)
    taper([x,base+.52*k,z],[x,base+.616*k,z],.083,.023,gold,6)
  }
  function rail(x,z,x2,z2,base=0,k=1){
    const dx=x2-x,dz=z2-z,len=Math.hypot(dx,dz)
    for(const [h,r,c] of [[.19,.04,wood],[.356,.053,red],[.4,.024,colTop]]){
      const a=base+h*k
      taper([x,a,z],[x2,a,z2],r,r,c,6,false)
    }
    for(let i=1;i<Math.round(len*4);i++){
      const a=i/Math.round(len*4)
      box(x+dx*a,base+.26*k,z+dz*a,.036,.16*k,.036,wood)
    }
  }
  function stand(x,z){
    box(x,-.06,z,.35,.24,.35,granite);box(x,.066,z,.382,.062,.382,colTop)
    round(x,.073,z,.12,.106,gold)
    round(x,.172,z,.053,1.17,wood,7)
    round(x,.225,z,.069,.038,gold);round(x,1.259,z,.069,.036,gold)
    const s=x>0?1:-1
    taper([x+s*.122,1.33,z],[x-s*.322,1.33,z],.037,.052,red)
    taper([x,1.08,z],[x-s*.208,1.33,z],.026,.026,gold,5)
    poles.push([x-s*.277,.96,z,.151])
  }
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      stand(s*3.03,a*2.01)
      for (const x of [1.47,2.61])post(x*s,2.609*a,0,.83)
      rail(1.47*s,2.609*a,2.61*s,2.609*a,0,.83)
    }
    for(let i=-1;i<=1;i++){
      if(i!==0) post(2.616*s,i*1.309)
      if(i!==-1)rail(2.616*s,(i-1)*1.309,2.616*s,i*1.309)
    }
    post(2.616*s,0)
    for(const a of [-1,1])rail(2.616*s,a*1.309,2.616*s,a*2.609)
    box(s*2.86,-.34,0,.48,.64,5.36,0x1a3038)
    for(let i=-5;i<=5;i++)box(s*2.86,-.035,.474*i,.446,.043,.46,granite)
  }
  // The main inn and waterside galleries have curved barrel tiles and turned tips.
  function roof(x,z,w,y,depth,detail=true){
    const half=w/2, count=Math.ceil(w/(detail?.104:.154)),steps=detail?6:4
    const pitch=detail?.57:.36
    const row=(u,t,s)=>[x+u*(half-.24*(1-t)),y+pitch*(1-t)*(1-t)+(.029+.29*t)*pow(abs(u),5),z+s*t*depth]
    for(const s of [-1,1]){
      for(let i=0;i<count;i++){
        const a=i/count*2-1,b=(i+1)/count*2-1
        const tile=snowy?choose([0xacbbc0,0x96acbb,0x8399ab]):palace?choose([0x9e5a2c,0xc66b2c,0xb25029]):choose([0x263742,0x293942,0x1a2e38,0x263942])
        for(let j=0;j<steps;j++){
          const p=row(a,j/steps,s),q=row(b,j/steps,s),r=row(b,(j+1)/steps,s),d=row(a,(j+1)/steps,s)
          face(p,q,r,d,tile,1+j*.045)
          const cap=snowy?0xc8d7d9:palace?0xe6aa4b:0x3c5059
          const p1=[p[0]+.025,p[1]+.025,p[2]],d1=[d[0]+.025,d[1]+.025,d[2]]
          face(p,d,d1,p1,cap)
          face(p1,d1,[d[0]+.05,d[1],d[2]],[p[0]+.05,p[1],p[2]],cap,.7)
          if(j===steps-1){
            const e=[d[0],d[1]-.095,d[2]],f=[r[0],r[1]-.095,r[2]]
            face(d,r,f,e,old)
            if(detail&&s===1) taper([d[0]+.039,d[1]-.022,d[2]],[d[0]+.039,d[1]-.022,d[2]+.028],.034,.045,i%3===0?gold:0x515652,6)
          }
        }
      }
      const end=row(s,1,1)
      taper(end,[end[0]+s*.112,end[1]+.16,end[2]],.056,.014,gold)
    }
    taper([x-half+.17,y+pitch+.029,z],[x+half-.17,y+pitch+.029,z],.078,.078,snowy?0xe7edef:0x46606c,8)
    for(const s of [-1,1]){
      const q=[x+(half-.17)*s,y+pitch+.036,z]
      taper(q,[q[0]+s*.197,q[1]+.17,z],.084,.026,gold)
    }
  }
  function pavilion(x,z,w,base,h,main=false){
    box(x,base-.472,z,w+.12,.93,1.64,0x192b38)
    box(x,base+h*.5,z-.05,w,h,1.13,old)
    const n=Math.round(w/.81)
    for(let i=0;i<=n;i++){
      const u=x-w/2+i*w/n
      round(u,base,z+.616,.072,h,main?red:wood)
      round(u,base+.05,z+.616,.087,.053,gold)
      round(u,base+h-.31,z+.616,.087,.054,gold)
      box(u,base+h-.12,z+.65,.208,.092,.35,wood)
      if(i===n) break
      const m=u+w/n*.5
      if(main&&abs(m)<.45)continue
      windows.push([m,base+h*.564,z+.535,w/n-.14,h*.581])
      for(let k=-2;k<=2;k++)box(m+k*w/n/7,base+h*.56,z+.55,.021,h*.59,.02,old)
      for(let k=-2;k<=2;k++)box(m,base+h*(.56+k*.125),z+.55,w/n-.11,.028,.028,wood)
    }
    box(x,base+h-.073,z+.653,w,.143,.166,wood)
    box(x,base+h-.111,z+.75,w,.025,.04,gold)
    if(main){
      for(const s of [-1,1])poles.push([s*1.27,base+h-.49,z+.826,.171])
      box(x,base+h-.211,z+.789,.817,.266,.06,0x241f18)
      for(const s of [-1,1])box(x,base+h-.211+.113*s,z+.831,.815,.019,.013,gold)
    }
    roof(x,z,w+.52,base+h,.947,main)
  }
  if(!bamboo) {
    pavilion(0,-4.069,5.75,.218,1.20,true)
    pavilion(-.54,-6.92,7.76,0,1.35)
  } else {
    box(0,-.34,-5.951,2.92,1.106,5.1,0x244039)
    for(let i=0;i<21;i++)box(0,.218,-3.53-i*.23,2.82,.04,.214,i%4?wood:old)
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)round(side*1.46,.125,-3.677-i*.087,.061,1.95-i*.19,0x627344,8)
      for(const y of [.55,.62,1.63,1.71])box(side*1.46,y,-3.748,.148,.033,.293,0x8b6938)
      poles.push([side*1.19,1.162,-3.649,.159])
      for(let i=0;i<4;i++){
        grove(side*(1.946+i*.85),-4.478)
        grove(side*(2.074+i*.87),-6.324)
      }
    }
    for(let i=0;i<2;i++)taper([-1.92,1.604+i*.135,-3.676],[1.92,1.604+i*.135,-3.676],.062,.064,0x5a7239)
  }
  if(palace) {
    for(const sign of [-1,1]){
      const x=sign*2.884
      for(const z of [-.74,.64,3.448]){
        const h=z>3?.925:1.3
        round(x,-.323,z,.212,.567,granite)
        round(x,.244,z,.184,h-.244,0xaa1810,12)
        for(const [y,r] of [[.224,.226],[.326,.19],[h-.08,.207],[h,.223],[h+.072,.205]])round(x,y,z,r,.046,gold,10)
        taper([x,h+.09,z],[x,h+.286,z],.197,.042,gold,10)
        round(x,h+.278,z,.052,.083,0xeab669)
      }
      for(let i=0;i<10;i++) {
        const z=2.79+i*.204,y=i<6?-.062*i:-.32
        box(0,y-.006,z,1.523,.032,.21,0x8f1616)
        for(const side of [-1,1])box(side*.694,y+.011,z,.021,.009,.21,gold)
      }
    }
  }
  // A timber approach and low railings continue past the foot of the steps.
  for(let i=0;i<28;i++){
    const z=3.93+i*.179
    box(0,-.418,z,2.82,.17,.168,choose([0x603729,0x75482f,0x73442d]))
    if(i%5===0)for(const s of [-1,1])round(s*1.09,-.336,z,.018,.019,gold,5)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++){
      const z=3.911+i*1.05
      post(sign*1.41,z,-.32,1.11)
      if(i>0)rail(sign*1.41,z-1.05,sign*1.41,z,-.32,1.11)
    }
    for(const dir of [-1,1]){
      const p1=[sign*1.432,.384,dir*2.663],p2=[sign*1.432,dir>0?.094:.581,dir*(dir>0?3.915:3.428)]
      taper(p1,p2,.057,.057,wood)
      p1[1]+=.048;p2[1]+=.048;taper(p1,p2,.016,.016,gold)
      p1[1]-=.224;p2[1]-=.224;taper(p1,p2,.024,.024,wood)
    }
  }
  if(!(bamboo||snowy))for(const s of [-1,1]){
    pavilion(5.66*s,-4.96,5.29,-.01,1.25)
    pavilion(8.98*s,-5,1.3,0,1.25)
    pavilion(6.75*s,.412,3.95,-.23,1.32)
    pavilion(5.69*s,5.71,5.62,-.084,1.22)
    for(let k=-2;k<=2;k++){
      box(s*(5.64+k*.16),-.43,1.86,.142,.12,1.92,wood)
    }
  }
  if(bamboo||snowy)for(const side of [-1,1]){
    for(let k=0;k<75;k++){
      const a=side*rand(4.72,10.1),b=rand(-6,6),c=rand(-.43,.28)
      const top=[a+rand(-.33,.33),c+rand(.09,1.436),b+rand(-.29,.29)]
      const u=rand(.25,.629)
      taper([a,-.641,b],top,u*1.22,u,choose([0x344352,0x425353,0x4e675f]),6)
      taper(top,[top[0],top[1]+.116,top[2]],u*1.06,u*.83,snowy?0xd3ecf5:0x617844,6)
    }
  }
  // Water and lamplight, rendered on a softly rippling sheet beneath the deck.
  const waterMap=paint(384,(c,n)=>{
    const randWater=rng(ch+5), roll=(a,b)=>a+(b-a)*randWater()
    c.fillStyle=snowy?'#253744':bamboo?'#0b2e2a':'#0b1c26'; c.fillRect(0,0,n,n)
    for(let i=0;i<220;i++){
      c.save();c.translate(randWater()*n,randWater()*n);c.scale(1,.51)
      bloom(c,0,0,roll(20,126),randWater()<.45?'#1f918c21':'#06091f4c');c.restore()
    }
    for(const col of ['#24455061','#050c1d66','#4a798b4d','#90adb733']) {
      c.strokeStyle=col
      for(let j=0;j<6;j++){
        c.beginPath()
        c.lineWidth=roll(.51,1.41)
        for(let i=0;i<166;i++){
          const x=randWater()*n,y=randWater()*n
          c.moveTo(x,y);c.lineTo(x+roll(.65,9.2),y+roll(-.83,.83))
        }
        c.stroke()
      }
    }
    grain(c,n,randWater,12)
  })
  waterMap.wrapS=waterMap.wrapT=T.RepeatWrapping;waterMap.repeat.set(3.1,2.1)
  flat(30,20,-.564,new T.MeshBasicMaterial({map:waterMap}))
  effects.push(t=>{waterMap.offset.x=t*.0016;waterMap.offset.y=t*.0023})
  // Lantern frames.
  for(const [x,y,z,r] of poles) {
    round(x,y+r,z,.009,.328,iron,5)
    for(const s of [-1,1]){
      round(x,y+s*r*1.04-r*.13,z,r*.743,r*.24,old,10)
      round(x,y+s*r*1.04-r*.034,z,r*.75,r*.057,gold,10)
    }
    round(x,y-r*1.666,z,.012,r*.55,gold,5)
    taper([x,y-r*1.4,z],[x+.028,y-r*2.15,z],.022,.04,0xb22216,5)
  }
  function leaf(x,y,z,a,r,hue,tilt=0){
    const u=cos(a),v=sin(a),root=[x,y,z],l=[x+u*r,y+tilt*r,z+v*r]
    for(const s of [-1,1]) face(root,[x+u*r*.37-v*r*.27*s,y+r*(tilt*.4+.1),z+v*r*.37+u*r*.27*s],l,null,hue,s===1?.84:1.05)
  }
  function tree(x,z,height,width){
    const s=Math.sign(x),bark=0x352229
    let p=[x,-.58,z]
    for(const [i,a] of [0,.36,.59,.82,1].entries()){
      const q=[x+s*sin(a*5)*.16,a*height,z+sin(a*7)*.12]
      taper(p,q,.174-i*.027,.144-i*.028,bark,7)
      p=q
    }
    for(let j=0;j<13;j++){
      const theta=j*2.405,reach=width*rand(.47,1),u=x+reach*cos(theta),v=z+reach*sin(theta),h=height*rand(.75,1.16)
      const knot=[x+cos(theta)*reach*.48,h*.658,z+sin(theta)*reach*.48]
      taper([x,height*rand(.23,.53),z],knot,.065,.037,bark,5,false)
      taper(knot,[u,h,v],.041,.012,bark,5,false)
      const size=rand(.33,.6),hue=choose(foliage)
      for(let k=0;k<90;k++){
        const b=rnd()*TAU,d=Math.sqrt(rnd())*size,f=u+d*cos(b),g=v+d*sin(b)*.89,y=h+rand(-.09,.12)-d*.33
        if(abs(f)<2.65 && g*.81-y*.59>-2.31&&g*.81-y*.59<2.35)continue
        const shade=snowy&&y>h-.05?0xd9ebef:rnd()<.46?hue:choose(foliage)
        leaf(f,y,g,b+rand(-.3,.3),rand(.11,.29),shade,rand(-1.12,.55))
      }
    }
  }
  function grove(x,z){
    for(let i=0;i<8;i++) {
      const a=x+rand(-.55,.55),b=z+rand(-.55,.55),h=rand(1.1,3),bend=rand(-.45,.45)
      taper([a,-.59,b],[a+bend,h,b],.044,.023,0x476246,6)
      for(let k=1;k<=7;k++){
        const y=h*k/7,u=a+bend*(y+.59)/(h+.59)
        round(u,y-.018,b,.037,.022,0x9aa470,4)
        if(k<4)continue
        const theta=rand(0,TAU),vx=u+.47*cos(theta),vz=b+.46*sin(theta)
        taper([u,y,b],[vx,y+.2,vz],.012,.006,0x6a8455,4)
        for(let k=0;k<12;k++)leaf(vx+rand(-.14,.14),y+.2+rand(-.07,.07),vz+rand(-.1,.1),theta+rand(-1.1,1.1),rand(.15,.41),choose(foliage),rand(-1,.4))
      }
    }
  }
  for(const s of [-1,1]){
    for(const [x,z,h,w] of [[3.71,-2.67,1.87,1.14],[4.51,1.38,1.76,1.18],[3.575,5.28,1.85,1.4],[7.47,4.3,2.31,1.55]]){
      for(let k=0;k<6;k++){
        const a=s*x+rand(-.4,.35),b=z+rand(-.43,.45)
        taper([a,-.65,b],[a+rand(-.1,.12),rand(-.47,-.21),b],rand(.23,.5),rand(.12,.27),choose([0x2f454e,0x2b4148,0x34484e]),6)
      }
      if(bamboo){grove(x*s,z);grove(x*s+.13,z+1.12)}
      else tree(s*x,z,h+rand(-.16,.16),w)
    }
    for(let i=0;i<5;i++){
      const x=s*rand(3.29,4.28),z=rand(-2.1,3.39)
      box(x,-.551,z,.182,.062,.182,old)
      round(x,-.521,z,.062,.08,gold,6)
      candles.push([x,-.411,z])
    }
  }
  if(!snowy)for(let i=0;i<88;i++) {
    let x=rand(-2.46,2.46),z=rand(-2.46,2.46)
    if(i>20)x=(i%2?-1:1)*rand(2,2.46)
    const a=rnd()*TAU,r=rand(.05,.11),hue=choose(foliage)
    for(const da of [-.71,0,.71])leaf(x,.001,z,a+da,r*(1-.41*abs(da)),hue,.05)
  }
  finish()
  // Emissive glass, rice paper and ripples use a single extra unlit batch.
  for(const [x,y,z,w,h] of windows){
    box(x,y,z,w,h,.009,choose([0xdf7f37,0x914725,0x6f3722,0xffb457,0xaf4a1e]))
  }
  for(const [x,y,z,r] of poles){
    for(let j=0;j<9;j++){
      const f=a=>[y+r*(a/9-.5)*1.989,r*(.69+sin(Math.PI*a/9)*.35)]
      const [a,ra]=f(j),[b,rb]=f(j+1)
      taper([x,a,z],[x,b-.004,z],ra,rb,[0xd92512,0xe73e0c,0xff6215,0xff8d26,0xffae45,0xff9128,0xff6714,0xe3320d,0xda220e][j],12,false)
    }
    for(let i=0;i<26;i++){
      const u=x+rand(-r,r),v=z+rand(-r*.68,r*.65)
      const b=rand(.024,.097)
      face([u,-.545,v],[u+b,-.545,v],[u+b,-.545,v+.008],[u,-.545,v+.008],0x863c1c)
    }
  }
  for(const [x,y,z] of candles)taper([x,y-.06,z],[x+.014,y+.053,z],.04,.001,0xffeb9f,5)
  // Reflected window-light on the canal.
  if(!(bamboo||snowy))for(const s of [-1,1])for(let i=0;i<262;i++){
    const x=s*rand(3.16,5.65),y=-.555,z=rand(1.45,2.93),w=rand(.011,.065)
    if(rnd()<abs(z-1.95))continue
    face([x,y,z],[x+w,y,z],[x+w,y,z+.01],[x,y,z+.01],choose([0x8e471a,0x4f3320,0x673824,0xffb641]),rand(.36,1))
  }
  finish(false)
  const halo=paint(128,(c,n)=>{bloom(c,n/2,n/2,n/2,'#ff401ca6');bloom(c,n/2,n/2,25,'#ff481bb8')})
  const glowMat=new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false})
  for(const [x,y,z,r] of [...poles,...candles]){
    const g=new T.Sprite(glowMat),scale=r?1.99:.61
    g.position.set(x,y+.202,z+.13);scene.add(g)
    effects.push(t=>g.scale.setScalar(scale*(.98+.05*sin(2*t+x)+.024*sin(t*7+z))))
  }
  // Slow motes in the air, with a much finer pass of rain, snow or embers.
  function weather(count,rain,light,color,size){
    const geo=new T.BufferGeometry()
    const arr=new Float32Array(count*(rain?6:3)), data=new T.BufferAttribute(arr,3)
    geo.setAttribute('position',data)
    const attrs={color,opacity:rain?.22:light?.66:.71,transparent:true,depthWrite:false}
    const layer=rain?new T.LineSegments(geo,new T.LineBasicMaterial(attrs)):new T.Points(geo,new T.PointsMaterial({...attrs,size,sizeAttenuation:false}))
    const seeds=Array.from({length:count},()=>[rand(-7.6,7.6),rand(.002,.998),rand(-5,7),rand(.7,1.36)])
    layer.frustumCulled=false;scene.add(layer)
    effects.push(t=>{
      let j=0
      for(const [a,b,c,v] of seeds){
        const k=(b+t*v*(rain?1.72:light?.041:.089))%1
        const x=a-(rain?k*.58:sin(v*t+c)*.26),y=rain||!light?(1-k)*3.46:k*2.23,z=c+(rain?0:cos(t*.84*v+a)*.14)
        arr[j++]=x;arr[j++]=y;arr[j++]=z
        if(rain){arr[j++]=x+.043;arr[j++]=y+.236;arr[j++]=z}
      }
      data.needsUpdate=true
    })
  }
  if(ch===0){
    weather(184,true,false,0xc9e8f0,1)
    // Concentric rain rings are batched together and fade as they expand.
    const rain=new T.InstancedMesh(new T.RingGeometry(.847,1,16),new T.MeshBasicMaterial({
      color:0xbcdae0,transparent:true,opacity:.237,depthWrite:false
    }),29)
    const mat=new T.Matrix4(),col=new T.Color(),row=[]
    for(let i=0;i<rain.count;i++)row.push([rand(1.04,1.49),rnd()])
    rain.geometry.addEventListener('dispose',()=>rain.dispose())
    rain.frustumCulled=false;scene.add(rain)
    effects.push(t=>{
      for(let j=0;j<row.length;j++){
        const u=row[j][0]*t+row[j][1],k=Math.floor(u),v=u-k,r=.104*v+.006
        mat.makeRotationX(-Math.PI/2).multiplyScalar(r)
        mat.elements[15]=1
        mat.setPosition(2.485*sin(k*43.16+j*14.82),.003,2.47*cos(k*31.72-j*30.62))
        rain.setMatrixAt(j,mat)
        rain.setColorAt(j,col.setScalar(.715*(1-v)))
      }
      rain.instanceMatrix.needsUpdate=true;rain.instanceColor.needsUpdate=true
    })
  }
  if(snowy)weather(354,false,false,0xe9f6ff,2.5)
  else weather(56,false,true,bamboo?0xcdff6e:0xffbc54,2.1)
  return t=>{ for(const fn of effects)fn(t) }
}
