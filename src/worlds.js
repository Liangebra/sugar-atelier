import * as T from 'three';
import {makeLivingDragon} from './motion.js';
import {clay,sugar,glass,solidSugar,sculptedSphere,sculptedPetal} from './materials.js';
const PI=Math.PI, TAU=PI*2;
let seed=314159;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const colors={cream:0xf6e7cb,pink:0xd98b87,red:0xc05b44,green:0x8da77d,leaf:0x5d886e,blue:0x83a9ae,amber:0xe99b32,brown:0x6c4834,white:0xfff6e6,purple:0xb49ac2};
const sphereGeo=sculptedSphere(28), largeSphere=sculptedSphere(64), petalGeo=sculptedPetal();
function mesh(g,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
function blob(g,c,x,y,z,sx=1,sy=sx,sz=sx){const m=mesh(g,Math.max(sx,sy,sz)>.65?largeSphere:sphereGeo,typeof c==='number'?clay(c):c,x,y,z);m.scale.set(sx,sy,sz);return m}
function group(g,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);g.add(o);return o}
function cylinder(g,c,x,y,z,r,h,r2=r){return mesh(g,new T.CylinderGeometry(r,r2,h,48),typeof c==='number'?clay(c):c,x,y,z)}
function tube(g,pts,r=.05,mat=sugar,closed=false){if(pts.length<2)return;const v=pts.map(p=>p.isVector3?p:new T.Vector3(...p));const curve=new T.CatmullRomCurve3(v,closed,'centripetal');return mesh(g,new T.TubeGeometry(curve,Math.max(12,Math.min(160,pts.length*4)),r,8,closed),mat)}
function torus(g,c,x,y,z,r,t){return mesh(g,new T.TorusGeometry(r,t,12,56),typeof c==='number'?clay(c):c,x,y,z)}
function platform(g,x,y,z,r,c){const p=group(g,x,y,z);blob(p,c,0,-.29,0,r,.47,r*.82);blob(p,colors.cream,0,.01,0,r*.97,.15,r*.79);return p}
function flower(g,x,y,z,s,c){const f=group(g,x,y,z);f.scale.setScalar(s);tube(f,[[0,0,0],[.12,.6,0],[-.1,1.25,.04]],.075,clay(colors.leaf));blob(f,colors.green,-.25,.5,0,.34,.13,.14).rotation.z=.6;const crown=group(f,-.1,1.25,0);for(let k=0;k<7;k++){const t=k*TAU/7;const p=mesh(crown,petalGeo,clay(c),Math.cos(t)*.39,Math.sin(t)*.39,0);p.scale.set(.37,.23,.24);p.rotation.z=t;const vein=blob(crown,colors.cream,Math.cos(t)*.26,Math.sin(t)*.26,.13,.085,.035,.018);vein.rotation.z=t}blob(crown,colors.amber,0,0,.12,.24,.24,.16);for(let j=0;j<9;j++){const a=j*TAU/9;blob(crown,colors.brown,Math.cos(a)*.12,Math.sin(a)*.12,.255,.024)}return f}
function cloud(g,x,y,z,s){const o=group(g,x,y,z);for(let j=0;j<4;j++)blob(o,colors.white,(j-1.5)*.38,.13*Math.sin(j*2),0,.4,.3+rnd()*.13,.27);o.scale.setScalar(s);return o}
function outline(g,kind,scale=1,mat=sugar){const o=group(g);const pts=[];if(kind==='butterfly'){for(let i=0;i<100;i++){const t=i*TAU/100,r=Math.exp(Math.sin(t))-2*Math.cos(4*t)+Math.pow(Math.sin((2*t-PI)/24),5);pts.push([Math.sin(t)*r*.4,Math.cos(t)*r*.4,0])}tube(o,pts,.05,mat,true);tube(o,[[0,-.65,0],[0,0,0],[0,.72,0]],.06,mat);tube(o,[[0,.6,0],[-.23,1.03,0],[-.4,1.1,0]],.035,mat);tube(o,[[0,.6,0],[.23,1.03,0],[.4,1.1,0]],.035,mat)}
else if(kind==='fish'){for(let i=0;i<60;i++){let t=i*TAU/60;pts.push([Math.cos(t)*.8,Math.sin(t)*.47,0])}tube(o,pts,.06,mat,true);tube(o,[[-.78,0,0],[-1.3,.52,0],[-1.25,-.5,0],[-.78,0,0]],.055,mat);blob(o,mat,.43,.1,.01,.10)}
else{for(let i=0;i<10;i++){let t=PI/2+i*TAU/10,r=i%2?.42:1;pts.push([Math.cos(t)*r,Math.sin(t)*r,0])}tube(o,pts,.06,mat,true)}o.scale.setScalar(scale);return o}
function sprinkles(g,count,range=4){const arr=[];for(let i=0;i<count;i++){const t=rnd()*TAU,r=range*(.65+rnd()*.5),p=blob(g,[colors.pink,colors.green,colors.amber,colors.white,colors.purple][i%5],Math.cos(t)*r,.4+rnd()*3.9,Math.sin(t)*r*.7,.045+rnd()*.075);arr.push({p,y:p.position.y,k:rnd()*TAU})}return arr}
function setup(scene){const g=group(scene),targets=[],floaters=[],sp=sprinkles(g,0);function click(o,action){o.userData.action=action;o.userData.base=o.scale.clone();targets.push(o);return o}function float(o,amp=.12,speed=1){floaters.push({o,y:o.position.y,amp,speed,phase:rnd()*TAU});return o}return {group:g,targets,click,float,update(t,dt){floaters.forEach(f=>{f.o.position.y=f.y+Math.sin(t*f.speed+f.phase)*f.amp});sp.forEach(({p,y,k})=>p.position.y=y+Math.sin(t*.65+k)*.14);targets.forEach(o=>{o.userData.pulse=Math.max(0,(o.userData.pulse||0)-dt*2);o.scale.copy(o.userData.base).multiplyScalar(1+.10*Math.sin(o.userData.pulse*PI))})}}}
function mushroom(g,x,y,z,s,c){const o=group(g,x,y,z);o.scale.setScalar(s);blob(o,colors.cream,0,.27,0,.15,.36,.15);blob(o,c,0,.57,0,.46,.22,.43);for(let i=0;i<6;i++){const t=i*TAU/6;blob(o,colors.cream,Math.cos(t)*.24,.73,Math.sin(t)*.22,.07,.035,.07)}return o}
function arch(g,x,y,z,s,c){const o=group(g,x,y,z);o.scale.setScalar(s);const pts=[];for(let i=0;i<=24;i++){const t=i*PI/24;pts.push([Math.cos(t)*.86,Math.sin(t)*1.3+.13,0])}tube(o,pts,.17,clay(c));tube(o,pts.map(([x,y,z])=>[x*.8,y*.82,z+.12]),.035,solidSugar);return o}
function drop(scene){
 const w=setup(scene),g=w.group;const plinth=platform(g,0,-.68,0,1.85,0xc98c70);plinth.scale.y=.64;
 const mini=group(g,0,.04,0);blob(mini,colors.green,0,-.10,0,1.04,.20,.78);
 arch(mini,0,.04,-.15,.55,colors.red);flower(mini,-.62,.07,.20,.46,colors.pink);flower(mini,.58,.07,.18,.43,colors.white);
 const b=outline(mini,'butterfly',.46,solidSugar);b.position.set(0,1.05,.11);w.float(b,.07,.8);
 const points=[];for(let i=0;i<=64;i++){const t=i/64;const r=Math.pow(Math.sin(PI*t),.71)*(2.15-1.30*t);points.push(new T.Vector2(r,t*4.35-.32))}
 const d=mesh(g,new T.LatheGeometry(points,96),glass);d.castShadow=false;w.click(d,'enter');w.portal=d;
 for(let j=0;j<5;j++){const t=j*2.39996,r=.55+(j%2)*.25;const bubble=blob(g,solidSugar,Math.cos(t)*r,.48+j*.46,Math.sin(t)*r,.025+j*.003);bubble.castShadow=false;w.float(bubble,.06,.6)}
 const update=w.update;w.update=(t,dt)=>{update(t,dt);const breathing=.012*Math.sin(t*1.4);d.scale.x*=1+breathing;d.scale.z*=1+breathing;d.scale.y*=1-breathing*.5};return w
}
function garden(scene){
 const w=setup(scene),g=w.group;const p=platform(g,0,-.55,0,2.05,0x9aa78a);p.scale.y=.72;
 const b=outline(g,'butterfly',1.65,solidSugar);b.position.set(0,1.80,0);b.rotation.y=-.12;
 for(const sign of [-1,1]){tube(b,[[0,.05,0],[sign*.50,.53,0],[sign*.85,.48,0],[sign*.65,.13,0],[0,.05,0]],.027,solidSugar);tube(b,[[0,-.08,0],[sign*.38,-.40,0],[sign*.65,-.32,0],[sign*.36,-.10,0]],.025,solidSugar)}
 w.float(b,.12,.82);w.click(b,'workshop');flower(p,-1.15,.12,.28,.77,colors.pink);flower(p,1.08,.12,-.12,.52,colors.white);
 const update=w.update;w.update=(t,dt)=>{update(t,dt);b.rotation.y=-.12+.11*Math.sin(t*.78)};return w
}
function atelier(scene){
 const w=setup(scene),g=w.group;platform(g,0,-.48,0,2.5,0xc48a77);
 cylinder(g,colors.brown,0,.10,0,2.27,.45);cylinder(g,0xfff5e5,0,.37,0,2.15,.14);
 const rim=torus(g,colors.red,0,.46,0,2.13,.045);rim.rotation.x=PI/2;
 const spoon=group(g,-1.78,1.62,-1.36);blob(spoon,sugar,0,.20,0,.43,.11,.59);
 tube(spoon,[[0,.20,-.38],[0,.30,-1.03],[.12,.57,-1.55]],.10,clay(colors.brown));spoon.rotation.z=-.30;w.float(spoon,.10,.8);w.click(spoon,'糖画创作台：选择图案，或自由绘制。');
 return w
}
function awakening(scene){
 const w=setup(scene),g=w.group;const p=platform(g,0,-.62,0,2.4,0x93a9aa);p.scale.y=.7;
 const dragon=makeLivingDragon(g);w.click(dragon.root,'糖画龙苏醒了！');dragon.root.userData.activate=()=>dragon.excite();
 const ring=torus(g,clay(0xc6d0ca),0,.04,0,1.68,.035);ring.rotation.x=PI/2;
 const update=w.update;w.update=(t,dt)=>{update(t,dt);dragon.update(t,dt)};return w
}
function person(g,x,y,z,s,c){const o=group(g,x,y,z);o.scale.setScalar(s);blob(o,c,0,.47,0,.27,.43,.21);blob(o,0xe6b28e,0,1.02,0,.27,.28,.25);blob(o,colors.brown,0,1.14,-.07,.28,.19,.23);for(const side of [-1,1]){blob(o,colors.brown,side*.09,1.05,.228,.026);blob(o,c,side*.27,.5,.08,.12,.28,.12).rotation.z=side*.5;blob(o,colors.brown,side*.13,.06,.07,.14,.12,.2)}return o}
function memories(scene){
 const w=setup(scene),g=w.group;const base=platform(g,0,-.62,0,1.98,0xc68a77);base.scale.y=.72;
 const orb=group(g,0,.23,0);const p=platform(orb,0,.20,0,1.45,colors.green);p.scale.y=.55;
 const a=person(p,-.61,.11,.05,1.03,colors.red),b=person(p,.55,.11,.03,.73,colors.green);a.rotation.y=.22;b.rotation.y=-.30;
 cylinder(p,colors.brown,0,.44,.38,.48,.12);cylinder(p,colors.cream,0,.51,.38,.46,.06);
 const heart=outline(p,'butterfly',.34,solidSugar);heart.position.set(0,.56,.38);heart.rotation.x=-PI/2;
 const shell=blob(orb,glass,0,1.33,0,1.68,1.73,1.68);shell.castShadow=false;
 w.click(orb,'亲子体验：让陪伴成为值得记住的小事。');return w
}
export function buildWorlds(scene){return [drop(scene),garden(scene),atelier(scene),awakening(scene),memories(scene)]}
export function createDrawing(g){const y=.50,root=group(g),paths=[];let active=null,last=null;const lineMat=solidSugar;function addSeg(p,q){const d=q.clone().sub(p),l=d.length();if(l<.012)return;const m=mesh(root,new T.CylinderGeometry(.033,.033,l,8),lineMat);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());blob(root,lineMat,q.x,q.y,q.z,.035)}
function clear(){for(const o of [...root.children]){o.traverse(m=>{if(m.isMesh&&m.geometry!==sphereGeo&&m.geometry!==largeSphere&&m.geometry!==petalGeo)m.geometry.dispose()});root.remove(o)}paths.length=0;active=null;last=null}
function valid(p){return p.x*p.x+p.z*p.z<4.0}function start(p){if(!valid(p)||paths.length>=80)return false;active=[p.clone()];paths.push(active);last=p.clone();blob(root,lineMat,p.x,y,p.z,.036);return true}function move(p){if(!active||!valid(p)||active.length>=1000)return;if(p.distanceTo(last)<.045)return;addSeg(last,p);active.push(p.clone());last=p.clone()}function end(){active=null;last=null}
function template(kind){clear();const o=outline(root,kind,1.25,solidSugar);o.position.y=y;o.rotation.x=-PI/2;root.updateMatrixWorld(true);o.traverse(m=>{if(m.geometry?.type==='TubeGeometry'){const curve=m.geometry.parameters.path;const points=curve.getPoints(100).map(p=>root.worldToLocal(m.localToWorld(p.clone()))).map(p=>new T.Vector3(p.x,y,p.z));paths.push(points)}})}
function save(){if(!paths.length)return false;const lines=paths.map(p=>'<polyline points="'+p.map(v=>(200+v.x*90).toFixed(1)+','+(200+v.z*90).toFixed(1)).join(' ')+'" fill="none" stroke="#b46b24" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>').join('');const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#fff7e5"/><circle cx="200" cy="200" r="185" fill="none" stroke="#dfc6a2"/>'+lines+'</svg>';const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='sugar-art.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true}
function snapshot(){return paths.map(path=>path.map(v=>[v.x,v.z]))}
return {y,start,move,end,clear,template,save,snapshot}}