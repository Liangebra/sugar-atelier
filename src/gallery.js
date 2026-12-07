import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clay,glass,sugar,solidSugar,sculptedSphere,sculptedPetal} from './materials.js';
import {flowingTube,makeLivingDragon} from './motion.js';
import {createDrawing} from './worlds.js';
import {ease,advance,sanitizePaths} from './kinetics.js';
import {makeTactile,makeSugarFlow,sessionPhase} from './tactile.js';
import {makeFusion} from './fusion.js';
import {guidePose,familyPose} from './storyboard.js';
import {faceGeometry,faceSurfaceZ,hairGeometry,garmentGeometry,handGeometry,sugarArchGeometry,sugarArchPath,sugarArchFrames} from './sculpt.js';
const C={white:0xfff5e7,plaster:0xf6d4ae,cream:0xffe8c5,peach:0xff9b72,coral:0xe95c31,mint:0x7eaf69,leaf:0x4d8b4e,blue:0x68c1f5,lilac:0xe8c6a2,wood:0xc7905b,skin:0xffcda2,hair:0x503025,ink:0x29201d,amber:0xffa514};
const TAU=Math.PI*2,ballGeo=sculptedSphere(36),hiGeo=sculptedSphere(56),petalGeo=sculptedPetal();
const gold=new T.MeshPhysicalMaterial({color:0xff9609,roughness:.12,ior:1.48,transmission:.42,thickness:.25,attenuationColor:new T.Color(0xe77902),attenuationDistance:.78,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.7});
const amber=new T.MeshPhysicalMaterial({color:0xffa113,roughness:.075,ior:1.46,transmission:.76,thickness:.70,attenuationColor:new T.Color(0xff8d04),attenuationDistance:1.10,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.55});
const dark=new T.MeshStandardMaterial({color:C.ink,roughness:.6});
const mat=c=>typeof c==='number'?clay(c):c;
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function mesh(p,geo,m,x=0,y=0,z=0,shadow=true){const o=new T.Mesh(geo,mat(m));o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
function ball(p,m,x,y,z,sx,sy=sx,sz=sx,shadow=true){const o=mesh(p,Math.max(sx,sy,sz)>.55?hiGeo:ballGeo,m,x,y,z,shadow);o.scale.set(sx,sy,sz);return o}
const primitiveCache=new Map();function cachedPrimitive(key,create){if(!primitiveCache.has(key))primitiveCache.set(key,create());return primitiveCache.get(key)}
function box(p,m,x,y,z,w,h,d,r=.1){const radius=Math.min(r,w*.45,h*.45,d*.45);return mesh(p,cachedPrimitive(['box',w,h,d,radius].join(':'),()=>new RoundedBoxGeometry(w,h,d,4,radius)),m,x,y,z)}
function cyl(p,m,x,y,z,r,h){return mesh(p,cachedPrimitive(['cyl',r,h].join(':'),()=>new T.CylinderGeometry(r,r,h,64,1)),m,x,y,z)}
function tube(p,points,r=.05,m=gold,closed=false){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed,'centripetal');return mesh(p,new T.TubeGeometry(curve,Math.max(24,Math.min(150,points.length*8)),r,12,closed),m)}
function torus(p,m,x,y,z,r,t){return mesh(p,cachedPrimitive(['torus',r,t].join(':'),()=>new T.TorusGeometry(r,t,14,64)),m,x,y,z)}
function curvedWing(p,sign,upper){
 const shape=new T.Shape();shape.moveTo(0,0);
 if(upper){shape.bezierCurveTo(.20,.30,.55,1.18,1.04,1.19);shape.bezierCurveTo(1.50,1.14,1.39,.57,.86,.29);shape.bezierCurveTo(.55,.13,.21,.02,0,0)}
 else{shape.bezierCurveTo(.32,-.12,1.04,-.12,1.10,-.55);shape.bezierCurveTo(1.15,-.98,.56,-1.05,.25,-.59);shape.bezierCurveTo(.07,-.31,.02,-.17,0,0)}
 const wing=group(p);wing.scale.x=sign;
 const geometry=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelThickness:.028,bevelSize:.022,bevelSegments:3,curveSegments:28,steps:1});mesh(wing,geometry,amber);
 const outline=shape.getPoints(70).map(v=>[v.x,v.y,.065]);tube(wing,outline,.027,gold,true);
 const veins=upper?[[[.03,.02,.067],[.34,.45,.067],[.60,.77,.067],[.91,1.08,.067]],[[.05,.01,.067],[.52,.27,.067],[.96,.37,.067],[1.27,.59,.067]],[[.40,.47,.067],[.77,.57,.067],[1.20,.78,.067]]]:[[[.04,-.04,.067],[.41,-.26,.067],[.76,-.66,.067]],[[.21,-.13,.067],[.42,-.50,.067],[.46,-.78,.067]]];
 for(const line of veins)tube(wing,line,.019,gold);for(let i=0;i<3;i++){const x=(upper?.72:.52)+i*.11,y=upper?.62+i*.075:-.44-i*.12;ball(wing,gold,x,y,.072,.046,.033,.022,false)}return wing
}
function butterfly(p,x,y,z,s=1){const g=group(p,x,y,z);g.scale.setScalar(s);const sides=[];for(const sign of [-1,1]){const hinge=group(g);curvedWing(hinge,sign,true);curvedWing(hinge,sign,false);sides.push({hinge,sign});tube(g,[[0,.38,0],[sign*.12,.63,0],[sign*.29,.70,0]],.025,gold);ball(g,gold,sign*.29,.70,0,.038)}
 ball(g,gold,0,.0,.06,.075,.47,.09);ball(g,gold,0,.37,.06,.10,.10,.10);return {g,update(t){for(const {hinge,sign} of sides)hinge.rotation.y=sign*(.17+.18*Math.sin(t*2.0))}}
}
function fish(p,x,y,z,s=1){const g=group(p,x,y,z);g.scale.setScalar(s);
 const pts=[];for(let i=0;i<64;i++){const a=i*TAU/64;pts.push([Math.cos(a)*.83,Math.sin(a)*.47,0])}tube(g,pts,.038,gold,true);
 const tail=group(g,-.83,0,0);tube(tail,[[0,0,0],[-.55,.46,0],[-.43,0,0],[-.55,-.46,0],[0,0,0]],.036,gold);tube(tail,[[0,0,.01],[-.35,.20,.01],[-.49,.39,.01]],.022,gold);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const xx=-.51+i*.26,yy=(j-1)*.22;if(xx*xx/.65+yy*yy/.20<.92)tube(g,[[xx-.05,yy+.10,0],[xx+.10,yy,0],[xx-.05,yy-.10,0]],.018,gold)}
 tube(g,[[.24,.36,0],[.13,0,0],[.24,-.36,0]],.025,gold);ball(g,gold,.53,.12,0,.065);return {g,update(t){tail.rotation.y=.22*Math.sin(t*4)}}
}
function flower(p,x,y,z,s,col=C.peach){const g=group(p,x,y,z);g.scale.setScalar(s);for(let i=0;i<5;i++){const a=i*TAU/5;const pet=mesh(g,petalGeo,col,Math.cos(a)*.20,Math.sin(a)*.20,0);pet.scale.set(.23,.16,.12);pet.rotation.z=a}ball(g,C.amber,0,0,.11,.105,.105,.065);return g}
function branch(p,x,y,z,s=1){const g=group(p,x,y,z);g.scale.setScalar(s);tube(g,[[0,0,0],[.18,.52,.05],[.01,1.2,.1],[-.33,1.7,0]],.048,C.wood);for(let i=0;i<5;i++){const yy=.45+i*.25,sign=i%2?1:-1;const xx=sign*(.34+i*.055);tube(g,[[.10,yy,0],[xx*.6,yy+.18,.04],[xx,yy+.29,.08]],.026,C.wood);flower(g,xx,yy+.29,.08,.42+i*.025,i%2?C.white:C.peach)}return g}
function pedestal(p,x,z,r=.7,h=.8,col=C.plaster){const g=group(p,x,0,z);cyl(g,col,0,h*.5,0,r,h);cyl(g,C.cream,0,h+.035,0,r*1.01,.07);return {g,y:h+.07}}
const skinMat=new T.MeshPhysicalMaterial({color:C.skin,roughness:.72,sheen:.28,sheenColor:new T.Color(0xffcab5),sheenRoughness:.85,envMapIntensity:.27});
const hairMat=new T.MeshPhysicalMaterial({color:0x49322c,roughness:.67,sheen:.17,sheenColor:new T.Color(0x9a6b56),envMapIntensity:.25});
const lipMat=clay(0xa85a38);
function person(p,x,y,z,s,{child=false,shirt=C.mint,hair='short',seated=false}={}){
 const g=group(p,x,y,z);g.scale.setScalar(s);const hip=seated?.32:.48,shoulder=seated?.88:1.15,headY=shoulder+(child?.45:.44);
 const garment=mesh(g,garmentGeometry(seated),shirt);garment.scale.x=child?1.08:1.03;
 // Rounded trousers and shoes; the torso/sleeves are one continuous sculpt.
 for(const sign of [-1,1]){const leg=ball(g,child?C.blue:0xf0c4a4,sign*.15,hip*.57,seated?.13:0,.157,hip*.61,.15);if(seated)leg.rotation.x=-.65;ball(g,child?C.coral:0xcc8d68,sign*.16,.10,seated?.34:.09,.18,.105,.215);tube(g,[[sign*.07,.13,.24],[sign*.16,.15,.28],[sign*.25,.13,.24]],.012,C.cream)}
 const apron=box(g,C.cream,0,hip+.23,.231,.40,.46,.065,.065);apron.rotation.x=-.05;
 box(g,0xe4c8a7,0,hip+.12,.279,.21,.13,.035,.03);
 for(const sign of [-1,1]){tube(g,[[sign*.14,shoulder+.045,.12],[sign*.15,shoulder-.1,.231],[sign*.15,hip+.44,.265]],.031,C.wood);ball(g,C.wood,sign*.14,hip+.43,.28,.025,.025,.014);tube(g,[[sign*.19,hip+.05,.275],[sign*.19,hip+.20,.280],[sign*.19,hip+.35,.275]],.008,0xc9aa8d)}
 ball(g,skinMat,0,headY-.335,0,.125,.155,.13);
 const head=group(g,0,headY,0);head.scale.setScalar(child?1.26:1.14);mesh(head,faceGeometry(child),skinMat);mesh(head,hairGeometry(hair==='bun'),hairMat);const eyes=[],feature=(x,y,offset=.004)=>[x,y,faceSurfaceZ(child,x,y)+offset];
 for(const sign of [-1,1]){
  // Glossy flattened bead eyes, softly rounded cheeks, and a blink rig.
  const eye=group(head,...feature(sign*(child?.151:.140),.008,.002));eyes.push(eye);
  ball(eye,dark,0,0,.009,child?.050:.045,child?.063:.055,.024,false);
  ball(eye,C.white,-.016,.023,.032,.015,.017,.007,false);
  ball(eye,C.white,.014,-.019,.033,.006,.007,.004,false);
  tube(head,[[sign*.091,.115],[sign*.145,.128],[sign*.199,.113]].map(([x,y])=>feature(x,y,.003)),.010,hairMat);
  // No blush or separate cheek disks: the rounded skin surface carries its own soft shadows.
 }
 tube(head,[[-.067,-.139],[-.035,-.162],[0,-.169],[.035,-.162],[.067,-.139]].map(([x,y])=>feature(x,y,.004)),.012,lipMat);
 // The fringe and bun are sculpted into the hair volume, with fine carved ridges.
 if(hair==='bun'){const bow=group(head,.18,.48,-.12);bow.rotation.z=-.22;for(const sign of [-1,1]){const l=ball(bow,C.coral,sign*.071,0,0,.083,.055,.048);l.rotation.z=sign*.36}ball(bow,C.peach,0,0,.026,.035)}

 else if(child){const cap=ball(head,C.cream,0,.38,-.055,.423,.149,.34);cap.rotation.z=-.12;const brim=ball(head,C.cream,.06,.32,.235,.326,.047,.185);brim.rotation.z=-.10;tube(head,[[-.32,.387,-.025],[-.16,.477,.10],[.06,.485,.12],[.29,.40,.045]],.010,0xc6a67d);ball(head,C.wood,.23,.405,.19,.036,.036,.025)}
 const hands=[];for(const sign of [-1,1]){const arm=group(g,sign*.32,shoulder-.23,.09);tube(arm,[[0,0,0],[sign*.08,-.16,.11],[sign*.035,-.27,.28]],.105,shirt);const hand=mesh(arm,handGeometry(),skinMat,sign*.035,-.27,.30);hand.rotation.z=sign*.22;hand.scale.setScalar(child?1.04:1);hands.push({arm,sign})}
 return {g,head,hands,update(t,role='',arrival=1){const pose=familyPose(t,role,arrival);head.rotation.y=pose.yaw+.065*Math.sin(t*.75);head.rotation.x=pose.pitch;head.rotation.z=pose.tilt+.025*Math.sin(t*.8);const blink=1-.92*Math.exp(-Math.pow(((t+z*.31+4.2)%5.6-2.8)/.105,2));for(const eye of eyes)eye.scale.y=blink;for(const {arm,sign} of hands){const reach=role==='guide'?(sign===1?pose.reach:0):(role==='adult'&&sign===1||role==='child'&&sign===-1?pose.reach:0);arm.rotation.x=-reach+.065*Math.sin(t*.9+sign*.7);arm.rotation.z=role==='guide'&&sign===1?.30*reach:0}}}
}
function arch(p,z,col=C.plaster,opening=3.6){const g=group(p,0,0,z);
 const width=7.8,h=7.2,spring=2.7,r=opening;const shape=new T.Shape();
 shape.moveTo(-width,0);shape.lineTo(-r,0);shape.lineTo(-r,spring);
 for(let i=0;i<=44;i++){let a=Math.PI-i*Math.PI/44;shape.lineTo(r*Math.cos(a),spring+r*Math.sin(a))}
 shape.lineTo(r,0);shape.lineTo(width,0);shape.lineTo(width,h);shape.lineTo(-width,h);shape.closePath();
 mesh(g,new T.ExtrudeGeometry(shape,{depth:.46,bevelEnabled:true,bevelThickness:.09,bevelSize:.08,bevelSegments:3,curveSegments:32}),col,0,0,0);
 const outline=[[-r,0,.54],[-r,spring,.54]];for(let i=0;i<=30;i++){let a=Math.PI-i*Math.PI/30;outline.push([r*Math.cos(a),spring+r*Math.sin(a),.54])}outline.push([r,0,.54]);tube(g,outline,.095,C.cream);
 for(const side of [-1,1]){box(g,C.cream,side*6.6,.24,.25,1.65,.48,.95,.08);box(g,col,side*6.6,3.2,.28,.92,5.6,.75,.12)}
 return g
}
function room(scene,z,col){const g=group(scene,0,0,z);arch(g,-7.5,col,3.85);for(const sign of [-1,1]){box(g,col,sign*7.5,2.6,-.9,.42,5.2,12.0,.12);for(let i=0;i<2;i++){const zz=3-i*6;box(g,C.cream,sign*7.13,2.5,zz,.45,5.0,.55,.12)}}return g}
function sugarPortal(p,x,y,z){const g=group(p,x,y,z);
 const material=amber.clone();material.color.setHex(0xffbd42);material.roughness=.095;material.thickness=.34;material.transmission=.62;material.attenuationColor.setHex(0xffb52d);material.attenuationDistance=1.65;
 const portal=mesh(g,sugarArchGeometry(),material);portal.castShadow=false;
 const frames=sugarArchFrames(sugarArchPath(),300);
 // The secondary filament follows the same continuous frame. It thins into
 // the next room's single floor inlay instead of ending as a separate object.
 const points=frames.map(({u,c,normal,binormal,width,depth})=>{const p=c.clone().addScaledVector(normal,width*.62).addScaledVector(binormal,depth*.42);p.y=Math.max(.036,p.y);return p});
 const ribbon=flowingTube(g,gold,300,10);
 const sample=(u,t,o)=>{const v=u*(points.length-1),i=Math.min(points.length-2,Math.floor(v));o.lerpVectors(points[i],points[i+1],v-i)};
 ribbon.update(sample,u=>.011+.019*Math.sin(Math.PI*u)**2,0);return {g,update(){}}
}
function cloud(p,x,y,z,s){const g=group(p,x,y,z);g.scale.setScalar(s);for(let i=0;i<4;i++)ball(g,C.white,(i-1.5)*.35,.12*Math.sin(i*1.5),0,.37,.25+.07*(i%2),.27);return g}
export const stations=[0,-18,-36,-54,-72];
export function buildGallery(scene,{seed=1}={}){
 const rooms=[],updates=[],objects=[],tactile=[],phase=sessionPhase(seed),built=new Set(),builders=[];let sugarFlow,contactDepth=0,guide,guideLean=0;const floor=mesh(scene,new T.PlaneGeometry(30,120),C.white,0,-.015,-35,false);floor.rotation.x=-Math.PI/2;
 for(let i=0;i<stations.length;i++){rooms.push(room(scene,stations[i],[0xffe2bd,0xbce4fa,0xffdcb7,0x8bc6f0,0xffe1c0][i]));objects.push(group(scene,0,0,stations[i]));updates.push([])}
 // One thin floor inlay continues the opening sugar trail through the museum.
 // Keep it beneath the sightline and outside the interactive drawing surface.
 for(let i=1;i<4;i++){const p=rooms[i],line=tube(p,[[0,.045,-4],[.78,.045,-6],[-.16,.045,-8],[.12,.045,-11],[i===3?1.3:.35,.045,-14],[0,.045,-22]],.026,gold);line.castShadow=false;}
 let art,artGroup,memoryRoot,customMemory,defaultMemory,dragon;
 // 01 Entrance: a monumental amber arch, a sugar butterfly and a small visitor.
 builders[0]=()=>{const p=objects[0],portal=sugarPortal(p,2.25,0,-.9);portal.g.scale.set(1,1,1);updates[0].push(t=>portal.update(t));guide=butterfly(scene,3.95,3.42,1.0,.80);guide.g.rotation.z=.24;
 const visitor=person(p,1.25,0,2.45,1.33,{child:true,shirt:C.cream,hair:'bun'});visitor.g.rotation.y=-.14;updates[0].push((t,dt,state)=>visitor.update(t,'guide',state.reduced?0:1-ease(state.narrative/.65)));
 branch(p,5.55,0,-1.0,1.65);const leafBase=group(p,5.5,0,-.6);for(let k=0;k<4;k++){const o=ball(leafBase,k%2?C.mint:C.leaf,(k-1.5)*.25,.24+k*.11,.15,.34,.51,.21);o.rotation.z=(k-1.5)*.32}}
 // 02 Gallery: sugar painting motifs are made of actual extruded sugar sheets and piped lines.
 builders[1]=()=>{const p=objects[1];const a=pedestal(p,1.4,.4,.78,1.04,C.cream);const fbase=pedestal(p,4.15,-.75,.65,.72,C.cream),f=fish(fbase.g,0,fbase.y+.73,0,.88);updates[1].push(t=>f.update(t*.75));tube(fbase.g,[[0,fbase.y,0],[0,fbase.y+.63,0]],.027,C.wood);
 const high=pedestal(p,3.05,-2.0,.65,1.45,C.mint);const floral=flower(high.g,0,high.y+.63,0,1.65,C.coral);floral.rotation.z=.22;for(const pet of floral.children.slice(0,5)){const controller=makeTactile(pet);pet.userData.tactile=controller;tactile.push(controller)}updates[1].push((t,dt,state)=>{contactDepth=0;for(const item of tactile)contactDepth=Math.max(contactDepth,item.update(dt,state.reduced));floral.rotation.z=.22+.025*Math.sin(t*.8+phase)});
 const stand=pedestal(p,-.15,-2.8,.48,.55,C.peach);branch(stand.g,0,stand.y,0,.72);}
 // 03 Workshop: a real drawable plate on the table, with two sculpted people.
 builders[2]=()=>{const p=objects[2],table=group(p,2.35,0,0);for(const side of [-1,1])for(const zz of [-.92,.92])box(table,C.wood,side*1.68,.54,zz,.20,1.08,.20,.08);box(table,C.peach,0,1.02,0,3.85,.27,2.67,.13);box(table,C.cream,0,1.26,0,4.08,.19,2.92,.13);
 const tray=group(table,0,1.07,.10);cyl(tray,C.white,0,.34,0,1.44,.19);const rim=torus(tray,C.wood,0,.455,0,1.39,.038);rim.rotation.x=Math.PI/2;
 artGroup=group(tray,0,0,0);artGroup.scale.set(.68,1,.68);art=createDrawing(artGroup);art.template('butterfly');
 const mom=person(table,-.96,.22,-1.23,1.52,{shirt:C.cream,hair:'bun'});mom.g.rotation.y=.22;mom.g.rotation.x=.085;const child=person(table,.87,.48,-1.21,1.12,{child:true,shirt:C.mint});child.g.rotation.y=-.23;child.g.rotation.x=.09;box(table,C.mint,.78,.22,-1.23,.72,.43,.72,.12);updates[2].push(t=>{mom.update(t,'adult');child.update(t+.3,'child')});
 const pot=group(table,1.61,1.36,.49);cyl(pot,C.peach,0,.19,0,.20,.38);for(let i=0;i<5;i++){const tool=cyl(pot,C.wood,(i-2)*.049,.47,0,.017,.65);tool.rotation.z=(i-2)*.12}
 const spoon=group(table,-1.52,1.78,.53);const bowl=ball(spoon,gold,0,0,0,.24,.075,.33);tube(spoon,[[0,0,-.22],[.03,.08,-.65],[.08,.15,-1.0]],.045,C.wood);spoon.rotation.z=-.2;sugarFlow=makeSugarFlow(table,gold);sugarFlow.mesh.userData.sugarFlow=true;bowl.userData.sugarFlow=true;const fusion=makeFusion(table,gold);fusion.mesh.position.set(-1.12,1.51,.34);updates[2].push((t,dt,state)=>{spoon.position.y=1.87+.065*Math.sin(t*.9+phase);sugarFlow.update(t,dt,spoon.position.y,state.reduced);fusion.update(t,dt,sugarFlow.strand.impulse,state.reduced)});}
 // 04 Digital world: a continuous deforming body, not a rigid spinning model.
 builders[3]=()=>{const p=objects[3],d=group(p,-2.25,0,-.20);dragon=makeLivingDragon(d);dragon.root.scale.setScalar(1.25);updates[3].push((t,dt,state)=>dragon.update(t,dt,state.awakening,state.reduced));const b=butterfly(p,-4.3,3.6,-1.6,.48);updates[3].push(t=>b.update(t));for(let i=0;i<3;i++){const c=cloud(p,-4.3+i*1.4,.45+i*.17,-.5-(i%2)*.9,.9);updates[3].push(t=>c.position.y=.45+i*.17+.07*Math.sin(t*.6+i))}}
 // 05 Memory: a warm sculpted family scene inside a clear amber-tinted dome.
 builders[4]=()=>{const p=objects[4],base=pedestal(p,2.50,0,1.73,.46,C.peach);const globe=group(base.g,0,base.y,0);ball(globe,C.mint,0,.13,0,1.54,.25,1.38);const adult=person(globe,-.52,.20,.1,.88,{shirt:C.cream,hair:'bun',seated:true});adult.g.rotation.y=.18;const kid=person(globe,.54,.20,.18,.71,{child:true,shirt:C.mint,seated:true});kid.g.rotation.y=-.24;const b=butterfly(globe,.19,1.15,.72,.32);defaultMemory=b.g;memoryRoot=group(globe,.19,1.15,.91);customMemory=group(memoryRoot);updates[4].push(t=>{adult.update(t,'adult');kid.update(t+.4,'child');b.update(t*.65);memoryRoot.rotation.y=.10*Math.sin(t*.8+phase);memoryRoot.position.y=1.15+.045*Math.sin(t+phase)});branch(globe,-1.03,.21,-.44,.78);const shell=ball(globe,glass,0,1.29,0,1.79,1.85,1.79,false);shell.material=glass.clone();shell.material.color.set(0xffefcf);shell.material.thickness=.16;shell.material.transmission=.91;shell.material.attenuationDistance=3.8;shell.material.roughness=.085;}
 let awakening=0,memoryReveal=0;const memoryMaterial=new T.MeshStandardMaterial({color:0xd98b28,roughness:.27,metalness:.12});
 const memories=[];let savedPaths=[];
 function ensure(i){if(i<0||i>=stations.length||built.has(i))return;builders[i]();built.add(i);if(i===4)applyMemory(savedPaths)}
 function setMemory(paths){savedPaths=sanitizePaths(paths);if(!built.has(4))return savedPaths.length;return applyMemory(savedPaths)}
 function applyMemory(paths){
  for(const o of [...customMemory.children]){o.geometry.dispose();customMemory.remove(o)}memories.length=0;memoryReveal=0;
  const data=sanitizePaths(paths);defaultMemory.visible=!data.length;
  for(const stroke of data){const pts=stroke.filter((p,i)=>i===0||Math.hypot(p[0]-stroke[i-1][0],p[1]-stroke[i-1][1])>.0001).map(([x,z])=>new T.Vector3(x*.29,-z*.29,.025));if(pts.length<2)continue;
   const curve=new T.CatmullRomCurve3(pts),tube=flowingTube(customMemory,memoryMaterial,Math.min(72,Math.max(12,pts.length)),8),v=new T.Vector3();
   memories.push({tube,curve,v});tube.update((u,t,o)=>curve.getPoint(u,o),()=>.019,0,0)
  }defaultMemory.visible=!memories.length;return memories.length
 }
 function touchFlower(hit){if(hit?.object.userData.tactile){const c=hit.object.userData.tactile;c.press(hit.object.worldToLocal(hit.point.clone()));return true}return false}
 function pressFlower(){ensure(1);if(tactile[0])tactile[0].press(new T.Vector3(0,0,.60))}
 function touchSugar(hit){if(hit?.object.userData.sugarFlow){sugarFlow.pluck();return true}return false}
 function pluckSugar(){ensure(2);sugarFlow?.pluck()}
 ensure(0);
 return {rooms,objects,updates,ensure,get builtCount(){return built.size},get builtStations(){return [...built].sort()},get art(){ensure(2);return art},get artGroup(){ensure(2);return artGroup},get dragon(){ensure(3);return dragon},get dragonState(){return dragon?.root.userData||{awakening:0,growth:0}},setMemory,touchFlower,pressFlower,touchSugar,pluckSugar,
 get contactDepth(){return contactDepth},get flowImpulse(){return sugarFlow?.strand.impulse||0},get flowPulses(){return sugarFlow?.strand.pulses||0},get memoryReveal(){return memoryReveal},
 update(index,t,dt,progress=index,reduced=false,pointer=0,narrative=progress){
  ensure(index);ensure(Math.round(narrative));if(progress>.15&&progress<3.9){const next=Math.ceil(progress);if(next!==index)ensure(next)}
  const target=progress<2.5?0:ease((progress-2.5)/.5);awakening=reduced?1:advance(awakening,target,dt,3.5);
  // The same butterfly leads the visitor through the first doorway, then becomes the gallery exhibit.
  const gp=guidePose(narrative,t,phase);guide.g.visible=progress<1.92;guideLean=advance(guideLean,reduced?0:pointer,dt,4);guide.update(t*.85);guide.g.position.set(gp.x,gp.y,gp.z);guide.g.rotation.z=gp.roll+.065*guideLean;const gs=gp.scale;guide.g.scale.set(gs*(1+.025*guideLean),gs*(1-.025*guideLean),gs);
  const state={awakening,reduced,pointer,narrative};for(let i=0;i<rooms.length;i++){const visible=Math.abs(i-index)<2||Math.abs(i-Math.round(narrative))<2;rooms[i].visible=objects[i].visible=visible;if(visible&&built.has(i))for(const fn of updates[i])fn(t,dt,state)}
  if(index>=3&&built.has(4)&&memories.length){memoryReveal=reduced?1:advance(memoryReveal,progress>=3.55?1:0,dt,2.8);if(Math.abs(memoryReveal-1)<.002)memoryReveal=1;
   for(const {tube,curve} of memories)tube.update((u,time,o)=>{curve.getPoint(u,o);o.z+=.14*memoryReveal*Math.sin(o.x*3.7+time*.75+phase)*Math.cos(o.y*2.4)},()=>.019,t,memoryReveal)
  }else if(index<3)memoryReveal=0;
 }}

}
// A single foreground sugar curl crosses the visual edge of the typography in the entrance.
// It is rendered in a transparent second layer so the overlap is true 3D perspective.
export function makeForeground(scene){
 const entrance=group(scene,0,0,0),digital=group(scene,0,0,stations[3]);const a=flowingTube(entrance,gold,48,10),b=flowingTube(digital,gold,56,10);
 a.mesh.castShadow=b.mesh.castShadow=false;
 // Re-render the actual doorway trim in front of HTML, not an arbitrary screen-space wipe.
 const trims=stations.slice(0,4).map(z=>{const root=group(scene,0,0,z-7.5+.54),pts=[[-3.85,0,0],[-3.85,2.7,0]];for(let i=1;i<=36;i++){const a=Math.PI-i*Math.PI/36;pts.push([3.85*Math.cos(a),2.7+3.85*Math.sin(a),0])}pts.push([3.85,0,0]);const mat=new T.MeshStandardMaterial({color:C.cream,roughness:.83,transparent:true,opacity:0,depthWrite:false});const edge=tube(root,pts,.102,mat);edge.castShadow=false;root.visible=false;return {root,mat,z:z-7.5+.54}});
 return {g:entrance,update(t,progress,enabled,cameraZ=Infinity){for(const trim of trims){const d=cameraZ-trim.z;const opacity=enabled?ease((d-.65)/1.05)*ease((12-d)/4):0;trim.root.visible=opacity>.005;trim.mat.opacity=opacity;}
entrance.visible=enabled&&progress<.65;digital.visible=enabled&&Math.abs(progress-3)<.55;
 if(entrance.visible)a.update((u,tt,o)=>o.set(-5.3+u*3.45,.12+Math.sin(u*Math.PI)*.34+.035*Math.sin(tt+u*6),3.2+u*2.15),u=>.038+.027*Math.sin(u*Math.PI),t);
 if(digital.visible)b.update((u,tt,o)=>o.set(3.7-u*2.5,.22+.22*Math.sin(u*Math.PI)+.08*Math.sin(tt+u*5),3.8+u*.65),u=>.024+.018*Math.sin(u*Math.PI),t);
 }};
}
