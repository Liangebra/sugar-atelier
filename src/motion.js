import * as T from 'three';
import {clay,sugar,solidSugar,sculptedSphere} from './materials.js';
const TAU=Math.PI*2, up=new T.Vector3(0,1,0), forward=new T.Vector3(1,0,0);
const geo=sculptedSphere(28);
function orb(parent,mat,x,y,z,sx,sy=sx,sz=sx){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m}
// A reusable deformable tubular surface. The cross-section follows a transported frame
// rather than remaining in a fixed plane; positions/normals are updated without allocations.
export function flowingTube(parent,material,segments=96,sides=12){
 const count=(segments+1)*(sides+1),positions=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2),indices=[];
 for(let i=0;i<=segments;i++)for(let j=0;j<=sides;j++){let k=i*(sides+1)+j;uv[k*2]=i/segments;uv[k*2+1]=j/sides;if(i<segments&&j<sides){let b=k+sides+1;indices.push(k,k+1,b,k+1,b+1,b)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(indices);g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),8);
 const mesh=new T.Mesh(g,material);mesh.castShadow=true;mesh.frustumCulled=false;parent.add(mesh);
 const p=new T.Vector3(),q=new T.Vector3(),tangent=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3(),radial=new T.Vector3(),prev=new T.Vector3();
 function update(sample,radius,time){
  for(let i=0;i<=segments;i++){const u=i/segments;sample(u,time,p);sample(Math.min(1,u+.001),time,q);if(i===segments){sample(u-.001,time,q);tangent.subVectors(p,q)}else tangent.subVectors(q,p);tangent.normalize();
   if(i===0){normal.crossVectors(tangent,Math.abs(tangent.y)>.95?forward:up).normalize()}else{normal.copy(prev).addScaledVector(tangent,-prev.dot(tangent)).normalize()}prev.copy(normal);binormal.crossVectors(tangent,normal).normalize();
   const r=radius(u,time);
   for(let j=0;j<=sides;j++){const a=j/sides*TAU,k=(i*(sides+1)+j)*3;radial.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(binormal,Math.sin(a));positions[k]=p.x+radial.x*r;positions[k+1]=p.y+radial.y*r;positions[k+2]=p.z+radial.z*r;normals[k]=radial.x;normals[k+1]=radial.y;normals[k+2]=radial.z;}
  }
  g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;
 }
 return {mesh,update};
}
function line(parent,coords,r,mat=solidSugar){const curve=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));const m=new T.Mesh(new T.TubeGeometry(curve,32,r,10),mat);parent.add(m);return m}
function goldFish(parent){
 const fish=new T.Group();parent.add(fish);
 orb(fish,sugar,0,0,0,.45,.27,.22);orb(fish,solidSugar,.26,.09,.16,.045);orb(fish,solidSugar,.26,.09,-.16,.045);
 const tail=new T.Group();fish.add(tail);tail.position.x=-.38;
 for(let s of [-1,1]){const fin=orb(tail,sugar,-.18,0,s*.17,.35,.08,.20);fin.rotation.y=s*.65;const f=orb(fish,solidSugar,-.06,-.10,s*.19,.21,.045,.15);f.rotation.y=s*.5}
 return {fish,tail};
}
export function makeLivingDragon(parent){
 const root=new T.Group();parent.add(root);root.position.y=1.85;
 const body=flowingTube(root,sugar,112,16);
 const sample=(u,t,out)=>out.set((u-.5)*4.25,Math.sin(u*TAU*1.55-t*1.6)*(.45+.18*u)+.20*Math.sin(t*.7+u*4),Math.cos(u*TAU*1.5-t*1.2)*.68);
 const radius=(u)=>.035+.155*Math.pow(Math.sin(Math.PI*Math.min(.97,u)),.52)+.045*u;
 const head=new T.Group();root.add(head);
 orb(head,sugar,.05,0,0,.39,.28,.29);orb(head,sugar,.33,-.07,0,.30,.17,.24);orb(head,solidSugar,.18,.18,0,.24,.10,.25);
 for(const s of [-1,1]){
  orb(head,clay(0x62331b),.13,.09,s*.255,.058);orb(head,clay(0xfff2cb),.145,.11,s*.294,.020);
  orb(head,solidSugar,-.23,.03,s*.24,.16,.19,.07);
  line(head,[[-.13,.16,s*.16],[-.25,.44,s*.24],[-.48,.60,s*.33]],.065);
  line(head,[[.44,-.03,s*.19],[.68,-.12,s*.35],[.78,.14,s*.52],[.69,.27,s*.62]],.028);
  line(head,[[.35,-.18,s*.11],[.13,-.21,s*.18],[-.20,-.12,s*.18]],.043);
 }
 const scales=[];for(let i=1;i<35;i++){
  const u=i/35,m=orb(root,solidSugar,0,0,0,.07,.13,.07);scales.push({u,m,side:0});
  if(i%2===0)for(const side of [-1,1]){const m=orb(root,solidSugar,0,0,0,.10,.042,.075);scales.push({u,m,side})}
 }
 const legs=[];for(const u of [.35,.77])for(const side of [-1,1]){
  const leg=new T.Group();root.add(leg);line(leg,[[0,0,0],[-.08,-.24,side*.15],[.12,-.35,side*.28]],.067,sugar);
  for(let j=0;j<3;j++)line(leg,[[.09,-.34,side*.28],[.28,-.37,side*(.18+j*.1)]],.032);
  legs.push({u,side,leg});
 }
 const p=new T.Vector3(),q=new T.Vector3(),tangent=new T.Vector3();let excitement=0;
 function update(t,dt){excitement=Math.max(0,excitement-dt*.65);const time=t+excitement*.7;body.update(sample,radius,time);sample(1,time,p);sample(.99,time,q);tangent.subVectors(p,q).normalize();head.position.copy(p);head.quaternion.setFromUnitVectors(forward,tangent);
  for(const {u,m,side} of scales){sample(u,time,p);m.position.copy(p);if(side===0){m.position.y+=radius(u)*.91;m.rotation.z=.38}else{m.position.z+=side*radius(u)*.85;m.rotation.y=side*.55}}
  for(const {u,side,leg} of legs){sample(u,time,p);leg.position.copy(p);leg.rotation.x=Math.sin(time*2+u*12)*.2*side}
  root.rotation.y=.16*Math.sin(time*.55)+excitement*.30;root.position.y=1.85+.13*Math.sin(time*.9)+excitement*.28;
 }
 update(0,0);return {root,update,excite(){excitement=1.8}};
}
export function enrichWorlds(worlds){
 const ribbons=[],fish=[];
 // Each ribbon is a continuous strand of amber sugar with flowing cross-section.
 for(const idx of [0,1,2,4]){
  const world=worlds[idx],g=world.group;const ribbon=flowingTube(g,idx===2?sugar:solidSugar,96,10);ribbon.mesh.castShadow=false;
  const sample=(u,t,p)=>{const a=u*TAU*(idx===2?.85:1.10)+t*.21+idx*.65;const r=idx===2?2.45:2.75+.17*Math.sin(u*9+t*.7);p.set(Math.cos(a)*r,.22+u*(idx===2?2.9:3.55)+.18*Math.sin(a*2+t*.9),Math.sin(a)*r*.66-.35);};
  const radius=(u,t)=>(.018+.055*Math.pow(Math.sin(Math.PI*u),.72))*(1+.16*Math.sin(u*30-t*3));
  const drops=[];for(let i=0;i<6;i++){const m=orb(g,solidSugar,0,0,0,.07);m.castShadow=false;drops.push(m)}
  ribbons.push({idx,ribbon,sample,radius,drops});
 }
 const garden=worlds[1];for(let i=0;i<3;i++){const f=goldFish(garden.group);f.fish.scale.setScalar(.64+i*.13);fish.push({...f,phase:i*TAU/3})}
 const v=new T.Vector3();
 return {update(idx,t,dt){
  for(const r of ribbons)if(r.idx===idx){r.ribbon.update(r.sample,r.radius,t);r.drops.forEach((m,i)=>{let u=(i/6+t*.095)%1;r.sample(u,t,v);m.position.copy(v)})}
  if(idx===1)for(const f of fish){const a=t*.38+f.phase;f.fish.position.set(Math.cos(a)*2.7,2.8+Math.sin(a*2)*.4,Math.sin(a)*1.6);f.fish.rotation.y=Math.atan2(-Math.cos(a)*1.6,-Math.sin(a)*2.7);f.tail.rotation.y=Math.sin(t*6+f.phase)*.48}
 }};
}
