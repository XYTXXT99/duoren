// Hand-built miniature martial artists. Dimensions use the battle board's cell size.
import * as THREE from 'three';

const TAU=Math.PI*2;
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const sub=(a,b)=>add(a,b,-1);
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const colors=new Map();
function pigment(c){
  if(!colors.has(c)) colors.set(c,new THREE.Color(c).toArray());
  return colors.get(c);
}

// Bake one colored mesh per articulated piece rather than one mesh per rivet.
function sculpt(parent,mat,anchor=[0,0,0]){
  const pos=[],rgb=[];
  function tri(a,b,c,col){
    const v=pigment(col);
    pos.push(...a,...b,...c); rgb.push(...v,...v,...v);
  }
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
  function skin(rows,col,cap=true){
    const n=rows[0].length,l=rows.length-1;
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      for(let i=0;i<l;i++) {
        const a=rows[i],b=rows[i+1];
        quad(a[j],a[k],b[k],b[j],Array.isArray(col)?col[j%col.length]:col);
      }
      if(cap && j>0 && j<n-1){
        tri(rows[0][0],rows[0][k],rows[0][j],Array.isArray(col)?col[0]:col);
        tri(rows[l][0],rows[l][j],rows[l][k],Array.isArray(col)?col[0]:col);
      }
    }
  }
  function lathe(col,profile,n=10,warp=null){
    const rows=profile.map(([y,xr,zr=xr,x=0,z=0],i)=>Array.from({length:n},(_,j)=>{
      let t=j*TAU/n;
      let v=[x+xr*Math.sin(t),y,z+zr*Math.cos(t)];
      return warp?warp(v,t,i,j):v;
    }));
    skin(rows,col);
  }
  function ball(col,[x,y,z],a,b=a,c=a,n=8){
    lathe(col,[-1.51,-.75,0,.75,1.51].map(t=>[y+b*Math.sin(t),a*Math.cos(t),c*Math.cos(t),x,z]),n);
  }
  function tube(col,a,b,ra,rb=ra,n=7){
    const axis=unit(sub(b,a));
    const x=unit(cross(axis,Math.abs(axis[2])<.95?[0,0,1]:[1,0,0])),z=cross(x,axis);
    const ring=(p,r)=>Array.from({length:n},(_,j)=>add(add(p,x,r*Math.sin(j*TAU/n)),z,r*Math.cos(j*TAU/n)));
    skin([ring(a,ra),ring(b,rb)],col);
  }
  function line(c,pts,r,end=r,n=5){
    const dr=(end-r)/(pts.length-1);
    for(let i=0;i<pts.length-1;i++)tube(c,pts[i],pts[i+1],r+dr*i,r+dr*(i+1),n);
  }
  function finish(name){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geo.translate(...anchor.map(x=>-x));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name=name; mesh.position.set(...anchor); mesh.castShadow=true; mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  return {tri,quad,lathe,ball,tube,line,skin,finish};
}

const black=0x151624,
      gold=0xe2af59,glint=0xffde91,bronze=0x976034,
      steel=0x8ba2ba,ice=0xebfcff,metal=0x3c4860,plate=0x202934,
      leather=0x4e3028,wood=0x804329,skin=0xf3b689,rose=0xca8064,
      red=0xe62f2a,redD=0x9a1423,white=0xf7f4e5;
const styles={
  // Cloth, trim, lining, accessory
  knife:[0x4a3941,0xe55a3d,0x251e2b,'wrap'],
  sword:[0x34446c,0x79c5eb,0x252639,'bun'],
  spear:[0x314556,0xff5236,0x202839,'helm'],
  axe:[0x743b32,0xff9846,0x2a2531,'wrap'],
  bow:[0x316064,0x85c9ad,0x1b3139,'hat'],
  dual:[0x562f50,0xff6691,0x292132,'wrap'],
  dart:[0x523b72,0xd097ed,0x262235,'hat'],
  hammer:[0x41465a,0xd89550,0x2a2634,'helm'],
  chain:[0x42415c,0xa4d4f1,0x242038,'wrap'],
  staff:[0x9a4c27,0xffbe49,0x482f2b,'monk']
};

// Forged blades, tapered shafts and bevels, all relative to the attacking hand.
function weaponMesh(s,p,id,side,hero){
  const {tube,line,skin:loft,ball}=s;
  const heavy=id==='axe'||id==='hammer',pole=id==='spear'||id==='staff';
  const dir=unit(pole ? [side*.36,.25,.93]:heavy?[side*.52,.81,.27]:[side*.50,.405,.72]);
  const w=heavy?unit(cross([0,.92,.42],dir)):unit(cross(dir,[0,1,0])),v=unit(cross(w,dir));
  const at=(d,x=0,y=0)=>add(add(add(p,dir,pole?d*.88:d),w,x),v,y);
  function shaft(c,d,e,r,b=r,n=7){tube(c,at(d),at(e),r,b,n)}
  function bar(c,d,a,b,r){tube(c,at(d,a),at(d,b),r)}
  function blade(start,profile,col){
    loft(profile.map(([d,x,b,t])=>[at(start+d,x,t),at(start+d,x+b),at(start+d,x,-t),at(start+d,x-b)]),col);
  }
  if(pole){
    shaft(wood,-.50,.58,.021,.016);
    shaft(gold,-.53,-.45,.025,.022);
    shaft(plate,-.39,.09,.023,.020);
    shaft(gold,-.11,-.09,.026);
    shaft(gold,.10,.13,.022);
    if(id==='spear'){
      shaft(bronze,.48,.54,.033,.018);
      shaft(glint,.525,.55,.022);
      blade(.54,[[0,0,.018,.015],[.06,0,.050,.021],[.245,0,.002,.001]],[ice,steel,0x6f8298,0xcbedf4]);
      for(let i=-2;i<=2;i++) line(i%2?redD:red,[at(.49),at(.406,.02*i,.046),at(.307,.032*i,.084+Math.abs(i)*.02)],.021,.002);
    }else{
      shaft(bronze,.37,.56,.035,.038);
      shaft(gold,.4,.44,.037); shaft(glint,.52,.57,.041);
      shaft(gold,-.50,-.39,.032); shaft(glint,-.52,-.49,.04);
    }
    return;
  }
  if(heavy){
    shaft(wood,-.15,.415,.025,.021);
    shaft(gold,-.164,-.126,.034,.026);
    shaft(gold,.24,.29,.027,.036);
    if(id==='axe'){
      const section=(d,r,t)=>[at(d,-.067,t),at(d,r,t),at(d,r,-t),at(d,-.067,-t)];
      loft([section(.255,.075,.031),section(.322,.123,.05),section(.465,.132,.038)],metal);
      loft([section(.333,.024,.053),section(.382,.041,.055)],bronze);
      const edge=(d,x,b)=>[at(d,x,.038),at(d,b),at(d,x,-.038),at(d,x-.012)];
      loft([edge(.205,.083,.112),edge(.316,.062,.198),edge(.435,.071,.211),edge(.505,.115,.142)],[ice,steel,plate,steel]);
      shaft(gold,.43,.471,.045);
    }else{
      bar(plate,.395,-.18,.18,.095);
      for(const i of [-1,1]){
        bar(bronze,.395,.11*i,.19*i,.109);
        bar(glint,.395,.16*i,.19*i,.107);
        bar(steel,.395,.19*i,.20*i,.088);
      }
      bar(gold,.395,-.029,.029,.104);
    }
    return;
  }
  if(id==='bow'){
    const arrow=unit([.38,.10,1]),span=unit([.85,.48,-.36]);
    const b=(a,t)=>add(add(p,arrow,a),span,t);
    for(const i of [-1,1]){
      line(wood,[b(0,0),b(-.016,i*.18),b(-.10,i*.35),b(-.18,i*.42),b(-.145,i*.50)],.025,.013);
      tube(gold,b(-.18,i*.42),b(-.145,i*.50),.017,.011);
      tube(white,b(-.145,i*.50),b(-.31,0),.005,.005,4);
      tube(gold,b(0,i*.05),b(-.005,i*.096),.029,.023);
    }
    tube(leather,b(-.33,0),b(.35,0),.011);
    tube(ice,b(.32,0),b(.45,0),.032,0,5);
    for(const i of [-1,1])s.tri(b(-.35,i*.046),b(-.35,0),b(-.24,0),red);
    return;
  }
  if(id==='chain'){
    shaft(leather,-.08,.126,.022);
    shaft(gold,.10,.135,.03);
    const trail=[at(.13),at(.18,.04,.05),at(.20,.09,.115),at(.214,.18,.14),at(.25,.27,.14)];
    line(steel,trail,.014);
    trail.forEach((pos,i)=>ball(i%2?metal:gold,pos,.02,.02,.02,5));
    const end=trail[trail.length-1];
    ball(metal,end,.105);
    for(const a of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])
      tube(gold,add(end,a,.08),add(end,a,.163),.035,.002,5);
    return;
  }
  if(id==='dart'){
    for(let i=-1;i<=1;i++){
      const h=at(.12,i*.06),tip=at(.364-Math.abs(i)*.05,i*.182);
      tube(gold,p,h,.012);
      tube(ice,h,tip,.038,.0,4);
    }
    return;
  }
  const straight=id==='sword',L=straight ? .535:id==='dual' ? .312:.396;
  shaft(black,-.118,.103,.019);
  shaft(gold,-.133,-.089,.026,.021);
  bar(gold,.091,-.118,.118,.024);
  for(const i of [-1,1]) tube(glint,at(.09,.078*i),at(.119,.127*i),.023,.008,5);
  shaft(plate,.096,.145,.035,.029);
  shaft(glint,.13,.156,.034,.032);
  blade(.148,straight?[[0,0,.039,.013],[L*.72,0,.034,.014],[L*.9,0,.027,.009],[L,0,0,.001]]:
    [[0,0,.033,.012],[L*.54,.017,.057,.018],[L*.84,.051,.058,.012],[L,.130,.001,.001]],
    [ice,0x94b7c8,ice,0xaac4db]);
  if(straight||hero){
    const a=at(-.133);
    line(red,[a,add(a,[.005,-.08,-.033]),add(a,[.01,-.147,-.10])],.006,.017);
  }
}

function headMesh(s,hat,trim,lining,hero,boss,elite,name){
  const hair=name==='百兵宗师'?0xe1e5dd:0x222132,hairLight=name==='百兵宗师'?0xadbdc7:0x37364b;
  const {lathe,ball,line,tube}=s;
  const y=.976;
  ball(skin,[0,y,.035],.125,.144,.133,12);
  for(const i of [-1,1]){
    ball(skin,[i*.119,y-.02,.03],.029,.046,.024,6);
    ball(black,[i*.051,y-.01,.154],.019,.013,.009,6);
    tube(hair,[i*.017,y+.010,.166],[i*.088,y+.032,.131],.007,.011);
    if(hero||name==='飞叶夫人')ball(gold,[i*.127,y-.067,.04],.009,.019,.011,5);
  }
  tube(rose,[-.022,y-.065,.153],[.022,y-.065,.153],.005);
  if(hat==='monk'){
    for(let i=-1;i<=1;i++) ball(rose,[i*.045,y+.095,.119-Math.abs(i)*.008],.008,.01,.009,6);
    return;
  }
  ball(hair,[0,y+.035,-.012],.137,.144,.139,12);
  // Sculpted locks leave the cheeks visible, even on tiny screens.
  for(const i of [-1,1]){
    line(hair,[[0,y+.140,.069],[.098*i,y+.059,.111],[.126*i,y-.03,.068],[.121*i,y-.111,.101]],.045,.007,6);
    line(hairLight,[[.050*i,y+.127,.061],[.112*i,y+.064,.066],[.131*i,y+.008,-.012]],.017,.003);
  }
  if(hat==='wrap'||hat==='helm'||hat==='hat'){
    lathe(plate,[[.842,.082,.111,0,.046],[.944,.122,.152,0,.029],[.962,.122,.146,0,.027]],10);
  }
  if(hat==='hat'){
    const straw=trim===0x85c9ad;
    const rim=straw?0xbe813d:0x674b4b;
    lathe(bronze,[[1.006,.282],[1.032,.303],[1.039,.304],[1.05,.27]],16);
    lathe([rim,straw?0xd9a560:0x845c51],[[1.035,.30],[1.158,.086],[1.176,.027]],16);
    lathe(straw?glint:gold,[[1.031,.307],[1.047,.296]],16);
    lathe(lining,[[1.112,.171],[1.128,.148]],16);
    for(let j=0;j<12;j++){
      const p=j*TAU/12;
      tube(straw?gold:bronze,[.28*Math.sin(p),1.05,.28*Math.cos(p)],[.055*Math.sin(p),1.175,.055*Math.cos(p)],.005,.004,4);
    }
    ball(trim,[0,1.17,0],.051,.028,.051);
    return;
  }
  if(hat==='helm'){
    lathe(metal,[[.983,.161,.166,0,.004],[1.064,.15,.16],[1.128,.106],[1.152,.056]],12);
    lathe(boss?gold:bronze,[[.982,.17,.189,0,.021],[1.011,.17,.189,0,.021],[1.034,.151,.167]],12);
    for(const i of [-1,1]){
      line(gold,[[0,1.134,.05],[.041*i,1.058,.151],[0,.982,.208]],.012,.008);
      if(boss||elite)line(glint,[[.115*i,1.037,0],[.183*i,1.08,.05],[.224*i,1.19,.036]],.048,.004,6);
    }
    if(name==='禁军统领'){
      for(const i of [-1,1]){
        const crest=[[i*.045,1.138,-.02],[i*.118,1.23,-.068],[i*.204,1.30,-.191],[i*.318,1.26,-.288],[i*.374,1.17,-.348]];
        line(glint,crest,.042,.004,6);
        line(red,crest.map(([x,y,z])=>[x,y-.027,z]),.026,.003,6);
      }
    }
    if(name==='铁面将军'){
      lathe(steel,[[.853,.089,.144,0,.027],[.878,.138,.156,0,.026],[.956,.145,.172,0,.02]],10);
      for(let j=-2;j<=2;j++){
        const k=Math.abs(j),x=.039*j;
        tube(plate,[x,.939,.19-k*.014],[x,.881,.18-k*.013],.009,.006,4);
      }
    }
    lathe(gold,[[1.13,.058],[1.18,.041]],10);
    line(redD,[[0,1.154,0],[0,1.225,-.12],[.012,1.215,-.246],[.056,1.112,-.37]],.063,.014,8);
    line(red,[[0,1.169,0],[0,1.254,-.12],[.012,1.243,-.246],[.051,1.112,-.425]],.041,.004,6);
    return;
  }
  if(hat==='wrap'){
    lathe(trim,[[1,.145,.157,0,.008],[1.062,.142,.15,0,.007]],12);
    line(trim,[[.043,1.036,-.137],[.153,.998,-.188],[.209,1.009,-.293]],.028,.01);
  }
  if(name==='飞叶夫人'){
    for(const i of [-1,1]){
      const side=[i*.115,1.116,-.046];
      ball(hair,side,.071,.071,.068,10);
      ball(gold,[i*.153,1.152,-.025],.042,.042,.038);
      line(gold,[[0,1.126,0],[i*.222,1.182,.071],[i*.291,1.177,.092]],.009,.003);
      for(let j=0;j<4;j++){
        const x=i*(.174+j*.015);
        line(j%2?0x6ac7ad:gold,[[x,1.161,.049],[x,1.064,.048],[x,.935+.032*j,.024]],.005,.008);
      }
      for(let j=0;j<3;j++){
        line(hair,[[i*.111,1.07,-.071],[i*.121,1.013,-.167],[i*(.10+j*.03),.758,-.267],[i*(.206+j*.022),.588,-.443]],.055,.003,6);
      }
    }
  }else if(name==='百兵宗师'){
    for(const i of [-1,1]){
      line(hair,[[i*.069,.92,.124],[i*.035,.893,.160],[0,.822,.185],[i*.009,.712,.219]],.028,.004,6);
      line(hair,[[i*.104,1.02,-.04],[i*.117,.963,-.118],[i*.154,.835,-.143],[i*.123,.633,-.386]],.044,.004);
    }
    lathe(gold,[[1.121,.114,.108,0,-.066],[1.19,.060,.056,0,-.064]],8);
  }
  // Topknot and ponytail.
  const base=[0,1.114,-.066];
  ball(hair,base,.087,.095,.09,10);
  lathe(hero?gold:trim,[[1.111,.083,.084,0,-.064],[1.145,.087,.085,0,-.064]]);
  if(hat==='bun'){
    tube(gold,[-.14,1.122,-.066],[.15,1.168,-.08],.006,.011);
    ball(glint,[.158,1.171,-.08],.019);
    line(hair,[[0,1.14,-.099],[.028,1.034,-.219],[.01,.861,-.25],[-.11,.678,-.355],[-.167,.624,-.486]],.078,.011,7);
    line(hairLight,[[0,1.135,-.125],[-.031,1.014,-.225],[-.027,.861,-.269],[-.076,.755,-.369]],.029,.004);
    line(hero?red:trim,[[.06,1.124,-.098],[.092,.966,-.191],[.053,.918,-.281]],.016,.005);
  }
}

function robeMesh(s,cloth,trim,lining,hero,armor,boss,hat){
  const {tube,line,ball,lathe}=s;
  // Flared split silk coat, higher in front. The hem is cut on the bias.
  const fold=([x,y,z],t,i,j)=>{
    const q=(j%2===0?1.06:.946);
    return [x*q,y+Math.cos(t)*.107*(1-i/3)+Math.sin(2*t)*.023,z*q-.056*(1-i/3)];
  };
  lathe([cloth,cloth,cloth,lining,cloth,cloth,cloth,cloth,cloth,cloth,cloth,cloth,lining,cloth,cloth,cloth],
    [[.195,.271,.237],[.231,.256,.215],[.352,.204,.167],[.545,.139,.118]],16,fold);
  lathe(hero?gold:trim,[[.198,.275,.242],[.221,.266,.232],[.225,.261,.224],[.226,.25,.218]],16,
    (v,t,i,j)=>fold(v,t,i*.14,j));
  lathe(cloth,[[.461,.142,.122],[.561,.149,.124],[.754,.201,.137],[.799,.173,.116],[.846,.085,.075]],12);
  tube(skin,[0,.787,0],[0,.957,.008],.075,.072,9);
  if(armor){
    lathe(plate,[[.562,.16,.134],[.752,.213,.149],[.789,.18,.135],[.816,.125,.102]],10);
    for(let i=0;i<3;i++){
      const y=.58+i*.059;
      lathe(i===1?steel:metal,[[y,.175+i*.017,.151],[y+.043,.16+i*.019,.145]],10);
      lathe(boss?gold:bronze,[[y-.002,.178+i*.017,.154],[y+.013,.175+i*.017,.151]],10);
    }
    ball(gold,[0,.724,.148],.06,.065,.026);
    ball(redD,[0,.724,.173],.028,.028,.014);
  }else{
    line(lining,[[-.092,.83,.033],[-.095,.782,.121],[.103,.578,.094]],.036,.019,6);
    line(lining,[[.092,.83,.033],[.09,.785,.12],[-.135,.517,.102]],.036,.022,6);
    line(hero?gold:trim,[[.067,.82,.084],[.073,.778,.145],[-.144,.529,.116]],.010,.006);
  }
  lathe(leather,[[.488,.155,.138],[.555,.157,.141]],12);
  lathe(hero?red:trim,[[.511,.159,.143],[.55,.162,.147]],12);
  ball(gold,[0,.528,.144],.047,.043,.015);
  ball(black,[0,.528,.157],.029,.028,.012,6);
  // Belt ends and scabbard.
  line(hero?red:trim,[[.118,.524,.09],[.18,.392,.136],[.186,.281,.212]],.023,.01,5);
  if(hero||hat==='bun'||hat==='wrap'){
    tube(lining,[.163,.479,.17],[.245,.255,-.50],.036,.029);
    tube(gold,[.163,.479,.17],[.167,.468,.14],.043,.041);
    tube(gold,[.245,.255,-.50],[.242,.271,-.451],.034);
  }
  if(hat==='monk'){
    for(let i=0;i<=10;i++){
      const t=i/10*Math.PI;
      ball(leather,[.158*Math.cos(t),.803-.156*Math.sin(t),.154*Math.sin(t)],.033,.033,.033,6);
    }
  }else{
    const scarf=hero||boss?red:lining;
    lathe(scarf,[[.79,.147,.135],[.826,.172,.15],[.884,.144,.135]],12,
      ([x,y,z],t)=>[x,y+.016*Math.sin(t),z]);
    lathe(hero?redD:trim,[[.803,.156,.147],[.829,.175,.154]],12,
      ([x,y,z],t)=>[x,y-.023*Math.sin(t+.23),z]);
  }
}
function legMesh(s,side,lining){
  const a=[side*.084,.468,0],b=[side*.124,.254,side*.081+.061],c=[side*.142,.079,side*.128];
  s.tube(lining,a,b,.09,.086);
  s.tube(black,b,c,.081,.058);
  for(const q of [.14,.47]){
    s.tube(q<.2?bronze:leather,add(b,sub(c,b),q),add(b,sub(c,b),q+.095),.081,.079);
  }
  const toe=add(c,[.026*side,-.022,.117]);
  s.tube(black,c,toe,.069,.066);
  s.ball(black,toe,.066,.057,.070,7);
  s.ball(leather,add(c,[.012*side,-.049,.057]),.078,.026,.135,7);
}
function armMesh(s,side,weapon,cloth,lining,trim,hero,armored,boss){
  const {tube,ball}=s;
  const isBow=weapon==='bow',handWeapon=weapon==='dual'||(isBow?side===1:side===-1);
  const shoulder=[side*.177,.745,0];
  const elbow=[side*(handWeapon ? .297:.261),handWeapon ? .563:.586,handWeapon ? .007:-.066];
  const hand=isBow?(handWeapon?[.14,.684,.345]:[-.065,.65,.06]):
    handWeapon?[side*.298,.622,.199]:[side*.239,.585,.175];
  if(isBow&&handWeapon){elbow[0]=.182;elbow[1]=.664;elbow[2]=.149}
  if(isBow&&!handWeapon){hand[0]=-.097;hand[1]=.597;hand[2]=.159}
  tube(cloth,shoulder,elbow,.093,.099,8);
  ball(cloth,elbow,.1,.103,.096);
  ball(cloth,shoulder,.098,.087,.100);
  const between=(f)=>add(elbow,sub(hand,elbow),f);
  tube(cloth,elbow,between(.386),.093,.111,8);
  tube(hero?gold:trim,between(.324),between(.383),.111,.114,8);
  tube(lining,between(.36),between(.47),.112,.099,8);
  tube(armored?metal:leather,between(.469),hand,.064,.047);
  tube(gold,between(.515),between(.577),.070,.064);
  tube(bronze,between(.763),between(.83),.057,.056);
  ball(hero?skin:black,hand,.055,.058,.061,7);
  if(armored||hero){
    const outer=[side*.268,.677,0];
    tube(hero?lining:metal,shoulder,outer,.104,.135,9);
    tube(hero?gold:boss?glint:bronze,outer,add(outer,[side*.014,-.012,0]),.136,.137,9);
    ball(boss?gold:hero?white:plate,add(shoulder,[side*.036,.028,0]),.127,.074,.126);
    ball(gold,add(shoulder,[side*.065,.096,.02]),.025,.017,.032,6);
  }
  if(handWeapon)weaponMesh(s,hand,weapon,side,hero);
}

function streamers(parent,mat,boss){
  const s=sculpt(parent,mat,[0,.841,-.111]);
  const R=(x,y,z,w,v)=>[[x-w,y-v,z],[x+w,y+v,z]];
  const ribbon=(points,col)=>{
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[d,c]=points[i];
      s.quad(a,b,c,d,col);
      if(boss)s.quad(a,add(a,sub(b,a),.09),add(d,sub(c,d),.09),d,gold);
    }
  };
  ribbon([R(0,.846,-.122,.06,.0),R(.126,.83,-.264,.063,.018),R(.224,.756,-.392,.044,.032),
      R(.199,.729,-.55,.043,.037),R(.125,.754,-.71,.038,.013),R(.203,.799,-.87,.004,0)],red);
  ribbon([R(.012,.84,-.118,.05,.009),R(.161,.806,-.249,.038,.014),R(.283,.806,-.32,.017,.031),
      R(.359,.745,-.44,.028,.021),R(.357,.705,-.575,.027,-.011),R(.298,.742,-.661,.004,.006)],redD);
  return s.finish('silk');
}

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function pulse(t,begin,peak,end){
  return t<peak?smooth((t-begin)/(peak-begin)):1-smooth((t-peak)/(end-peak));
}

/** Calls to pose(t, action, u) use elapsed seconds and normalized action progress. */
export function fighter({name='',weapon='knife',hero=false,boss=false,elite=false,armored=false}={}){
  const root=new THREE.Group(),figure=new THREE.Group(),joint=new THREE.Group(),top=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const [cloth,trim,lining,hat]=hero?[white,red,0x254157,'bun']:
    name==='飞叶夫人'?[0x38a699,0xffce6f,0x1d3545,'bun']:
    name==='百兵宗师'?[0x374071,0xf5ca75,0x1d1b3f,'bun']:
    name==='禁军统领'?[0xab2028,0xffdc79,0x2f2332,'helm']:
    boss?[0x623236,0xf9c65e,0x292231,'helm']:
    styles[weapon]||styles.knife;
  const armor=!hero&&name!=='飞叶夫人'&&name!=='百兵宗师'&&(armored||elite||boss||hat==='helm');
  const size=boss?1.12:elite?1.037:hero?1.012:.95;
  root.add(figure);figure.scale.setScalar(size);
  root.name=hero?'侠客':boss?'宗师':'敌手';
  figure.add(joint);joint.position.y=.49;
  joint.add(top);top.position.y=-.49;
  const body=sculpt(top,mat);
  robeMesh(body,cloth,trim,lining,hero,armor,boss,hat);
  body.finish('coat');
  const skull=sculpt(top,mat,[0,.84,0]);
  headMesh(skull,hat,trim,lining,hero,boss,elite,name);
  const head=skull.finish('head');
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=sculpt(top,mat,[side*.177,.745,0]);
    armMesh(arm,side,weapon,cloth,lining,trim,hero,armor,boss);
    arms.push(arm.finish('arm'));
    const leg=sculpt(figure,mat,[side*.084,.468,0]);
    legMesh(leg,side,lining);
    legs.push(leg.finish('leg'));
  }
  const silk=hero||(boss&&hat==='helm')?streamers(top,mat,boss):null;
  const pole=weapon==='spear'||weapon==='staff',arch=weapon==='bow';
  const ready=arch ? .03:weapon==='axe'||weapon==='hammer'?-.26:hero ? .01:-.08;
  const phase=hero ? .1:(weapon.length+weapon.charCodeAt(0)*.12);
  root.userData.pose=(t=0,action='idle',u=0)=>{
    const breath=Math.sin(t*2.4+phase),sway=Math.sin(t*1.66+phase),idle=Math.cos(t*2.0+phase);
    const run=action==='walk'?Math.sin(u*Math.PI):0;
    const step=run*Math.sin(u*TAU);
    const hit=action==='hit'?pulse(u,0,.24,1):0;
    const strike=action==='strike';
    const draw=strike?pulse(u,0,.20,.41):0;
    const cut=strike?pulse(u,.18,.475,1):0;
    const lift=strike?pulse(u,.08,.28,.64):0;
    const arc=(arch||pole) ? .32:.92;
    joint.position.set(.022*sway-.043*hit,.49+.009*breath-.039*hit-.053*run-.032*draw,.12*cut-.091*hit+.009*idle);
    joint.rotation.set(.051+.014*idle+.266*run+.17*cut-.18*draw-.35*hit,
      ready+.037*sway-.55*draw+arc*cut+.129*step-.25*hit,.026*idle-.125*hit+.112*cut);
    head.rotation.set(-.09-.015*idle-.178*run+.114*draw,-.74*joint.rotation.y+.044*idle,-.023*breath);
    arms[0].rotation.set(-.028*breath-.504*lift-.35*step-.20*cut,.055*idle-(arch ? .015:.60)*draw+arc*.69*cut,-.115*draw+.27*hit);
    const second=weapon==='dual'&&strike?pulse(u,.44,.7,1):0;
    arms[1].rotation.set(.028*breath+.36*step-.19*lift-.22*second, .076+.045*sway-.21*draw-.19*cut-1.06*second, .18*hit+.12*cut);
    joint.rotation.y-=.81*second;
    legs[0].rotation.x=.52*step-.12*cut;
    legs[1].rotation.x=-.52*step-.22*cut;
    if(silk)silk.rotation.set(.064*idle+.136*cut+.12*run,.15*sway-.29*cut,.09*breath+.12*run);
  };
  root.userData.pose();
  return root;
}
