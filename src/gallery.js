import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clay,glass,sugar,solidSugar,sculptedSphere,sculptedPetal} from './materials.js';
import {flowingTube,makeLivingDragon} from './motion.js';
import {createDrawing} from './worlds.js';
const C={white:0xfaf3e9,plaster:0xf6eade,cream:0xfdf6e9,peach:0xf4b7a4,coral:0xe77e60,mint:0xa9c8b0,leaf:0x83a892,blue:0xb5d7e3,lilac:0xd1c6df,wood:0xd1a383,skin:0xf3c6a4,hair:0x523a31,ink:0x302724,amber:0xf6a237};
const TAU=Math.PI*2,ballGeo=sculptedSphere(36),hiGeo=sculptedSphere(56),petalGeo=sculptedPetal();
const gold=new T.MeshPhysicalMaterial({color:0xf7a124,roughness:.16,ior:1.46,transmission:.34,thickness:.18,attenuationColor:new T.Color(0xe98a14),attenuationDistance:.65,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.7});
const amber=new T.MeshPhysicalMaterial({color:0xffbc45,roughness:.11,ior:1.45,transmission:.72,thickness:.48,attenuationColor:new T.Color(0xf19c24),attenuationDistance:1.4,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.55});
const dark=new T.MeshStandardMaterial({color:C.ink,roughness:.6});
const mat=c=>typeof c==='number'?clay(c):c;
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function mesh(p,geo,m,x=0,y=0,z=0,shadow=true){const o=new T.Mesh(geo,mat(m));o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
function ball(p,m,x,y,z,sx,sy=sx,sz=sx,shadow=true){const o=mesh(p,Math.max(sx,sy,sz)>.55?hiGeo:ballGeo,m,x,y,z,shadow);o.scale.set(sx,sy,sz);return o}
function box(p,m,x,y,z,w,h,d,r=.1){return mesh(p,new RoundedBoxGeometry(w,h,d,4,Math.min(r,w*.45,h*.45,d*.45)),m,x,y,z)}
function cyl(p,m,x,y,z,r,h){return mesh(p,new T.CylinderGeometry(r,r,h,64,1),m,x,y,z)}
function tube(p,points,r=.05,m=gold,closed=false){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed,'centripetal');return mesh(p,new T.TubeGeometry(curve,Math.max(24,Math.min(150,points.length*8)),r,12,closed),m)}
function torus(p,m,x,y,z,r,t){return mesh(p,new T.TorusGeometry(r,t,14,64),m,x,y,z)}
function curvedWing(p,sign,upper){
 const shape=new T.Shape();shape.moveTo(0,0);
 if(upper){shape.bezierCurveTo(.20,.30,.55,1.18,1.04,1.19);shape.bezierCurveTo(1.50,1.14,1.39,.57,.86,.29);shape.bezierCurveTo(.55,.13,.21,.02,0,0)}
 else{shape.bezierCurveTo(.32,-.12,1.04,-.12,1.10,-.55);shape.bezierCurveTo(1.15,-.98,.56,-1.05,.25,-.59);shape.bezierCurveTo(.07,-.31,.02,-.17,0,0)}
 const wing=group(p);wing.scale.x=sign;
 const geometry=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelThickness:.028,bevelSize:.022,bevelSegments:3,curveSegments:28,steps:1});mesh(wing,geometry,amber);
 const outline=shape.getPoints(70).map(v=>[v.x,v.y,.065]);tube(wing,outline,.027,gold,true);
 const veins=upper?[[[.03,.02,.067],[.34,.45,.067],[.60,.77,.067],[.91,1.08,.067]],[[.05,.01,.067],[.52,.27,.067],[.96,.37,.067],[1.27,.59,.067]],[[.40,.47,.067],[.77,.57,.067],[1.20,.78,.067]]]:[[[.04,-.04,.067],[.41,-.26,.067],[.76,-.66,.067]],[[.21,-.13,.067],[.42,-.50,.067],[.46,-.78,.067]]];
 for(const line of veins)tube(wing,line,.019,gold);return wing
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
function hairLock(p,x,y,z,sx,sy,sz,rot=0){const o=ball(p,C.hair,x,y,z,sx,sy,sz);o.rotation.z=rot;return o}
function person(p,x,y,z,s,{child=false,shirt=C.mint,hair='short',seated=false}={}){
 const g=group(p,x,y,z);g.scale.setScalar(s);const hip=seated?.31:.48,shoulder=seated?.88:1.15,headY=shoulder+.43;
 const body=ball(g,shirt,0,(hip+shoulder)/2,0,.34,(shoulder-hip)/2+.12,.24);body.rotation.x=.04;
 ball(g,C.cream,0,shoulder-.06,.19,.26,.16,.07);box(g,C.cream,0,hip+.21,.23,.41,.43,.08,.07);
 for(const sign of [-1,1]){const strap=box(g,C.wood,sign*.18,shoulder-.05,.23,.055,.33,.05,.02);strap.rotation.z=sign*.13;const leg=ball(g,child?C.mint:0xd7c6b1,sign*.16,hip*.52,seated?.15:0,.15,hip*.55,.15);if(seated)leg.rotation.x=-.72;ball(g,0xc79a78,sign*.16,.09,seated?.36:.09,.17,.10,.24)}
 ball(g,C.skin,0,headY-.33,0,.13,.17,.13);
 const head=group(g,0,headY,0);ball(head,C.skin,0,0,0,.39,.40,.34);
 for(const sign of [-1,1]){ball(head,C.skin,sign*.38,-.015,.00,.083,.105,.075);ball(head,0xe8a18d,sign*.24,-.10,.258,.085,.050,.025,false);ball(head,dark,sign*.12,.035,.316,.040,.054,.022,false);ball(head,C.cream,sign*.12-.012,.053,.335,.011,.013,.006,false);tube(head,[[sign*.075,.142,.313],[sign*.14,.158,.306],[sign*.20,.139,.29]],.014,C.hair)}
 ball(head,C.skin,0,-.04,.348,.055,.048,.046);tube(head,[[-.072,-.137,.316],[0,-.169,.329],[.072,-.137,.316]],.015,0x9e5546);
 ball(head,C.hair,0,.16,-.105,.406,.32,.33);
 for(let i=0;i<7;i++){const xx=(i-3)*.092;hairLock(head,xx,.21+Math.cos(i*.65)*.065,.18,.085,.22,.12,-.30+(i-3)*.065)}
 if(hair==='bun'){ball(head,C.hair,-.06,.46,-.16,.26,.21,.23);for(let i=0;i<5;i++)hairLock(head,-.20+i*.071,.47,-.02,.053,.15,.07,-.23);ball(head,C.coral,.18,.44,-.12,.10,.065,.11)}
 else if(child){const cap=ball(head,C.cream,0,.30,-.025,.43,.19,.35);cap.rotation.z=-.12;ball(head,C.cream,.055,.25,.255,.32,.07,.16)}
 for(const sign of [-1,1]){const arm=ball(g,shirt,sign*.33,shoulder-.24,.13,.12,.30,.13);arm.rotation.z=sign*.40;arm.rotation.x=-.45;ball(g,C.skin,sign*.39,shoulder-.44,.31,.12,.10,.14)}
 return {g,head,update(t){head.rotation.y=.08*Math.sin(t*.75);head.rotation.z=.025*Math.sin(t*.8)}}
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
function sugarPortal(p,x,y,z){const g=group(p,x,y,z);const points=[];for(let i=0;i<=54;i++){const a=Math.PI-i*Math.PI/54;points.push([Math.cos(a)*2.60,Math.sin(a)*2.85+1.1,.18*Math.sin(a*2)])}
 points.unshift([-2.65,0,.03]);points.push([2.65,0,-.03]);const portal=tube(g,points,.29,amber);portal.castShadow=false;
 const ribbon=flowingTube(g,gold,80,14);const sample=(u,t,o)=>{const a=Math.PI*(1-u);o.set(Math.cos(a)*2.86,.95+Math.sin(a)*3.10+.09*Math.sin(u*12-t),.22+.27*Math.sin(a*2+t*.5))};
 return {g,update(t){ribbon.update(sample,u=>.045+.032*Math.sin(Math.PI*u),t)}}
}
function cloud(p,x,y,z,s){const g=group(p,x,y,z);g.scale.setScalar(s);for(let i=0;i<4;i++)ball(g,C.white,(i-1.5)*.35,.12*Math.sin(i*1.5),0,.37,.25+.07*(i%2),.27);return g}
export const stations=[0,-18,-36,-54,-72];
export function buildGallery(scene){
 const rooms=[],updates=[],objects=[];const floor=mesh(scene,new T.PlaneGeometry(30,120),C.white,0,-.015,-35,false);floor.rotation.x=-Math.PI/2;
 for(let i=0;i<stations.length;i++){rooms.push(room(scene,stations[i],[0xf4e8dc,0xe9eee5,0xf5e6de,0xe5eff3,0xf5e9de][i]));objects.push(group(scene,0,0,stations[i]));updates.push([])}
 // 01 Entrance: a monumental amber arch, a sugar butterfly and a small visitor.
 {const p=objects[0],portal=sugarPortal(p,2.25,0,-.9);updates[0].push(t=>portal.update(t));const b=butterfly(p,3.95,3.42,1.0,.80);b.g.rotation.z=.24;updates[0].push(t=>{b.update(t);b.g.position.y=3.42+.13*Math.sin(t*.8)});
 const visitor=person(p,-.2,0,1.1,1.08,{child:true,shirt:C.mint,hair:'bun'});visitor.g.rotation.y=.62;updates[0].push(t=>visitor.update(t));
 branch(p,5.7,0,-1.0,1.5);const trail=flowingTube(p,gold,86,12);updates[0].push(t=>trail.update((u,tt,o)=>o.set(2.8+Math.sin(u*8+tt*.2)*.42,.07+u*.10,4-u*8),u=>.045+.02*Math.sin(Math.PI*u),t));}
 // 02 Gallery: sugar painting motifs are made of actual extruded sugar sheets and piped lines.
 {const p=objects[1];const a=pedestal(p,1.4,.4,.78,1.04),b=butterfly(a.g,0,a.y+1.08,0,.85);updates[1].push(t=>b.update(t*.7));const fbase=pedestal(p,4.0,-.5,.65,.78,C.cream),f=fish(fbase.g,0,fbase.y+.73,0,.88);updates[1].push(t=>f.update(t*.75));tube(fbase.g,[[0,fbase.y,0],[0,fbase.y+.63,0]],.027,C.wood);
 const high=pedestal(p,3.05,-3.0,.65,1.45,C.mint);const floral=flower(high.g,0,high.y+.63,0,1.45,C.coral);floral.rotation.z=.22;
 const stand=pedestal(p,-.15,-2.8,.48,.55,C.peach);branch(stand.g,0,stand.y,0,.72);}
 // 03 Workshop: a real drawable plate on the table, with two sculpted people.
 let art,artGroup;
 {const p=objects[2],table=group(p,2.35,0,0);box(table,C.wood,0,.63,0,3.9,1.20,2.75,.15);box(table,C.cream,0,1.26,0,4.08,.16,2.92,.13);
 const tray=group(table,0,1.07,.10);cyl(tray,C.white,0,.34,0,1.44,.19);const rim=torus(tray,C.wood,0,.455,0,1.39,.038);rim.rotation.x=Math.PI/2;
 artGroup=group(tray,0,0,0);artGroup.scale.set(.68,1,.68);art=createDrawing(artGroup);art.template('butterfly');
 const mom=person(table,-.93,.05,-1.42,1.43,{shirt:C.coral,hair:'bun'});mom.g.rotation.y=.30;const child=person(table,.77,.02,-1.48,1.04,{child:true,shirt:C.mint});child.g.rotation.y=-.22;updates[2].push(t=>{mom.update(t);child.update(t+.3)});
 const pot=group(table,1.61,1.36,.49);cyl(pot,C.peach,0,.19,0,.20,.38);for(let i=0;i<5;i++){const tool=cyl(pot,C.wood,(i-2)*.049,.47,0,.017,.65);tool.rotation.z=(i-2)*.12}
 const spoon=group(table,-1.52,1.78,.53);const bowl=ball(spoon,gold,0,0,0,.24,.075,.33);tube(spoon,[[0,0,-.22],[.03,.08,-.65],[.08,.15,-1.0]],.045,C.wood);spoon.rotation.z=-.2;const flow=flowingTube(table,gold,60,10);updates[2].push(t=>{spoon.position.y=1.78+.06*Math.sin(t);flow.update((u,tt,o)=>o.set(-1.52+u*.43+.025*Math.sin(u*10-tt*2),spoon.position.y-u*.38,.53-u*.27),u=>.016+.008*Math.sin(Math.PI*u),t)});}
 // 04 Digital world: a continuous deforming body, not a rigid spinning model.
 let dragon;
 {const p=objects[3],d=group(p,-2.25,0,-.20);dragon=makeLivingDragon(d);dragon.root.scale.setScalar(1.25);updates[3].push((t,dt)=>dragon.update(t,dt));const b=butterfly(p,-4.3,3.6,-1.6,.48);updates[3].push(t=>b.update(t));for(let i=0;i<3;i++){const c=cloud(p,-4.3+i*1.4,.45+i*.17,-.5-(i%2)*.9,.9);updates[3].push(t=>c.position.y=.45+i*.17+.07*Math.sin(t*.6+i))}}
 // 05 Memory: a warm sculpted family scene inside a clear amber-tinted dome.
 {const p=objects[4],base=pedestal(p,2.50,0,1.73,.46,C.peach);const globe=group(base.g,0,base.y,0);ball(globe,C.mint,0,.13,0,1.54,.25,1.38);const adult=person(globe,-.48,.20,.1,.94,{shirt:C.coral,hair:'bun',seated:true});adult.g.rotation.y=.18;const kid=person(globe,.51,.20,.18,.77,{child:true,shirt:C.mint,seated:true});kid.g.rotation.y=-.24;const b=butterfly(globe,.19,1.15,.72,.32);updates[4].push(t=>{adult.update(t);kid.update(t+.4);b.update(t*.65)});branch(globe,-1.03,.21,-.44,.78);const shell=ball(globe,glass,0,1.15,0,1.79,1.70,1.79,false);shell.material=glass.clone();shell.material.color.set(0xffefcf);shell.material.thickness=.16;shell.material.transmission=.97;shell.material.attenuationDistance=5;}
 return {rooms,objects,updates,art,artGroup,dragon,update(index,t,dt){for(let i=0;i<rooms.length;i++){const visible=Math.abs(i-index)<2;rooms[i].visible=objects[i].visible=visible;if(visible)for(const fn of updates[i])fn(t,dt)}}}
}
// A single foreground sugar curl crosses the visual edge of the typography in the entrance.
// It is rendered in a transparent second layer so the overlap is true 3D perspective.
export function makeForeground(scene){const g=group(scene,0,0,0);const curve=flowingTube(g,gold,48,10);curve.mesh.castShadow=false;return {g,update(t,visible){g.visible=visible;if(visible)curve.update((u,tt,o)=>o.set(-2.35+u*1.4,.54+Math.sin(u*Math.PI)*.45+.04*Math.sin(tt+u*6),3.1+u*.75),u=>.038+.027*Math.sin(u*Math.PI),t)}}}
