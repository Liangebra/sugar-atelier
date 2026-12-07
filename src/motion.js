import * as T from 'three';
import {clay,sugar,solidSugar,sculptedSphere} from './materials.js';
import {awakeningState,clamp01} from './kinetics.js';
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
 function update(sample,radius,time,progress=1){
  progress=clamp01(progress);const visibleSegments=Math.floor(progress*segments);g.setDrawRange(0,visibleSegments*sides*6);mesh.visible=visibleSegments>0;
  for(let i=0;i<=segments;i++){const u=i/segments;sample(u,time,p);sample(Math.min(1,u+.001),time,q);if(i===segments){sample(u-.001,time,q);tangent.subVectors(p,q)}else tangent.subVectors(q,p);tangent.normalize();
   if(i===0){normal.crossVectors(tangent,Math.abs(tangent.y)>.95?forward:up).normalize()}else{normal.copy(prev).addScaledVector(tangent,-prev.dot(tangent)).normalize()}prev.copy(normal);binormal.crossVectors(tangent,normal).normalize();
   const r=radius(u,time);
   for(let j=0;j<=sides;j++){const a=j/sides*TAU,k=(i*(sides+1)+j)*3;radial.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(binormal,Math.sin(a));positions[k]=p.x+radial.x*r;positions[k+1]=p.y+radial.y*r;positions[k+2]=p.z+radial.z*r;normals[k]=radial.x;normals[k+1]=radial.y;normals[k+2]=radial.z;}
  }
  g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;
 }
 return {mesh,update};
}
// The GPU expands each transported ring into surface vertices. CPU updates only
// the center, radius and two basis vectors per ring (including the shadow pass).
export function gpuFlowingTube(parent,material,segments=96,sides=12){
 const width=segments+1,count=width*(sides+1),positions=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2),ring=new Float32Array(count),cs=new Float32Array(count*2),indices=[];
 for(let i=0;i<width;i++)for(let j=0;j<=sides;j++){const k=i*(sides+1)+j,a=j/sides*TAU;uv[k*2]=i/segments;uv[k*2+1]=j/sides;ring[k]=i;cs[k*2]=Math.cos(a);cs[k*2+1]=Math.sin(a);normals[k*3+1]=1;if(i<segments&&j<sides){const b=k+sides+1;indices.push(k,k+1,b,k+1,b+1,b)}}
 const data=new Float32Array(width*3*4),texture=new T.DataTexture(data,width,3,T.RGBAFormat,T.FloatType);texture.minFilter=texture.magFilter=T.NearestFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('normal',new T.BufferAttribute(normals,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('sugarRing',new T.BufferAttribute(ring,1));geo.setAttribute('sugarCS',new T.BufferAttribute(cs,2));geo.setIndex(indices);geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),8);
 const header=`
 uniform sampler2D sugarFrames;
 uniform float sugarWidth;
 attribute float sugarRing;
 attribute vec2 sugarCS;
 vec4 sugarRead(float row){return texture2D(sugarFrames,vec2((sugarRing+.5)/sugarWidth,(row+.5)/3.));}
 vec3 sugarRadial(){return normalize(sugarRead(1.).xyz*sugarCS.x+sugarRead(2.).xyz*sugarCS.y);}
 `;
 function patch(mat,withNormal){mat.onBeforeCompile=shader=>{shader.uniforms.sugarFrames={value:texture};shader.uniforms.sugarWidth={value:width};shader.vertexShader=header+shader.vertexShader;
  if(withNormal)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=sugarRadial();');
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 sugarCenter=sugarRead(0.); transformed=sugarCenter.xyz+sugarRadial()*sugarCenter.w;');
 };mat.customProgramCacheKey=()=>withNormal?'sugar-frame-surface-v1':'sugar-frame-depth-v1';return mat}
 const surface=patch(material.clone(),true),mesh=new T.Mesh(geo,surface);mesh.customDepthMaterial=patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),false);mesh.frustumCulled=false;mesh.castShadow=true;mesh.userData.gpuTube=true;parent.add(mesh);
 const p=new T.Vector3(),q=new T.Vector3(),tangent=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3(),prev=new T.Vector3();
 function update(sample,radius,time,progress=1){const visibleSegments=Math.floor(clamp01(progress)*segments);geo.setDrawRange(0,visibleSegments*sides*6);mesh.visible=visibleSegments>0;
  for(let i=0;i<width;i++){const u=i/segments;sample(u,time,p);sample(Math.min(1,u+.001),time,q);if(i===segments){sample(u-.001,time,q);tangent.subVectors(p,q)}else tangent.subVectors(q,p);tangent.normalize();
   if(i===0)normal.crossVectors(tangent,Math.abs(tangent.y)>.95?forward:up).normalize();else normal.copy(prev).addScaledVector(tangent,-prev.dot(tangent)).normalize();prev.copy(normal);binormal.crossVectors(tangent,normal).normalize();
   data.set([p.x,p.y,p.z,radius(u,time)],i*4);data.set([normal.x,normal.y,normal.z,0],(width+i)*4);data.set([binormal.x,binormal.y,binormal.z,0],(2*width+i)*4)
  }texture.needsUpdate=true;
 }
 return {mesh,update,frames:texture}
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
 const body=gpuFlowingTube(root,sugar,112,16);root.userData.gpuTube=true;
 let volume=1;
 const sample=(u,t,out)=>{const flat=Math.sin(u*TAU*1.35+.4)*(.52+.12*u),live=Math.sin(u*TAU*1.55-t*1.6)*(.45+.18*u)+.20*Math.sin(t*.7+u*4);return out.set((u-.5)*4.25,flat+(live-flat)*volume,volume*Math.cos(u*TAU*1.5-t*1.2)*.68)};
 const radius=(u)=>.035+volume*(.18*Math.pow(Math.sin(Math.PI*Math.min(.92,u)),.63)+.045*u);
 const head=new T.Group();root.add(head);
 orb(head,sugar,.05,0,0,.40,.30,.30);orb(head,sugar,.34,-.065,0,.31,.17,.245);orb(head,solidSugar,.18,.18,0,.25,.13,.25);orb(head,sugar,.28,-.19,0,.24,.08,.19);for(const side of [-1,1]){orb(head,clay(0x9a4d19),.55,-.01,side*.15,.043,.028,.021);orb(head,solidSugar,.04,.195,side*.16,.21,.085,.11);line(head,[[-.32,.04,side*.12],[-.45,.29,side*.20],[-.66,.35,side*.27],[-.83,.12,side*.26]],.074);line(head,[[-.23,-.16,side*.14],[-.36,-.34,side*.23],[-.53,-.39,side*.32]],.043);}
 for(const s of [-1,1]){
  orb(head,clay(0x62331b),.13,.09,s*.255,.058);orb(head,clay(0xfff2cb),.145,.11,s*.294,.020);
  orb(head,solidSugar,-.23,.03,s*.24,.16,.19,.07);
  line(head,[[-.13,.16,s*.16],[-.25,.44,s*.24],[-.48,.60,s*.33]],.065);
  line(head,[[.44,-.03,s*.19],[.68,-.12,s*.35],[.78,.14,s*.52],[.69,.27,s*.62]],.028);
  line(head,[[.35,-.18,s*.11],[.13,-.21,s*.18],[-.20,-.12,s*.18]],.043);
 }
 const scales=[];for(let i=1;i<40;i++){
  const u=i/40,m=orb(root,solidSugar,0,0,0,.07,.13,.07);scales.push({u,m,side:0});
  if(i%2===0)for(const side of [-1,1]){const m=orb(root,solidSugar,0,0,0,.10,.042,.075);scales.push({u,m,side})}
 }
 const legs=[];for(const u of [.35,.77])for(const side of [-1,1]){
  const leg=new T.Group();root.add(leg);line(leg,[[0,0,0],[-.08,-.24,side*.15],[.12,-.35,side*.28]],.067,sugar);
  for(let j=0;j<3;j++)line(leg,[[.09,-.34,side*.28],[.28,-.37,side*(.18+j*.1)]],.032);
  legs.push({u,side,leg});
 }
 const p=new T.Vector3(),q=new T.Vector3(),tangent=new T.Vector3();let excitement=0,replay=-1;
 function update(t,dt,progress=1,reduced=false){
  if(replay>=0){replay+=dt/2.8;if(replay>=1)replay=-1}
  const state=awakeningState(reduced?1:replay>=0?replay:progress);volume=state.volume;
  excitement=Math.max(0,excitement-dt*.65);const time=t+excitement*.7;
  body.update(sample,radius,time,state.growth);
  sample(1,time,p);sample(.99,time,q);tangent.subVectors(p,q).normalize();head.position.copy(p);head.quaternion.setFromUnitVectors(forward,tangent);
  head.visible=state.growth>.91;head.scale.setScalar(.12+.88*state.detail);
  for(const {u,m,side} of scales){m.visible=state.growth>=u&&state.detail>.04;sample(u,time,p);m.position.copy(p);if(side===0){m.position.y+=radius(u)*.91;m.rotation.z=.38;m.scale.set(.07,.13,.07).multiplyScalar(state.detail)}else{m.position.z+=side*radius(u)*.85;m.rotation.y=side*.55;m.scale.set(.10,.042,.075).multiplyScalar(state.detail)}}
  for(const {u,side,leg} of legs){leg.visible=state.growth>=u&&state.detail>.04;sample(u,time,p);leg.position.copy(p);leg.scale.setScalar(state.detail);leg.rotation.x=Math.sin(time*2+u*12)*.2*side}
  root.rotation.y=volume*(.16*Math.sin(time*.55)+excitement*.18);root.position.y=1.85+volume*(.13*Math.sin(time*.9)+excitement*.16);
  root.userData.awakening=state.volume;root.userData.growth=state.growth;
 }
 update(0,0);return {root,update,excite(){replay=0;excitement=1.4}};
}

export function enrichWorlds(worlds){
 const ribbon=flowingTube(worlds[2].group,sugar,72,12);ribbon.mesh.castShadow=false;
 const sample=(u,t,p)=>p.set(-1.75+u*.8+.08*Math.sin(u*7-t*2)*Math.sin(Math.PI*u),1.86-u*1.32+.09*Math.sin(t*.8),-1.32+u*.55);
 const radius=(u,t)=>.025+.022*Math.sin(Math.PI*u)*(1+.18*Math.sin(u*21-t*3));
 return {update(idx,t){if(idx===2)ribbon.update(sample,radius,t)}};
}
