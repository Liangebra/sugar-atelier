import * as T from 'three';
import {flowingTube} from './motion.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Semi-implicit damped spring with bounded time steps.
export function springStep(value,velocity,target,dt,k=72,d=13){
 const n=Math.max(1,Math.ceil(dt*120)),h=Math.max(0,Math.min(.1,dt))/n;
 for(let i=0;i<n;i++){velocity+=(k*(target-value)-d*velocity)*h;value+=velocity*h}
 return [value,velocity]
}
// A local indentation and a small raised rim on an otherwise fixed clay surface.
export function makeTactile(mesh){
 mesh.geometry=mesh.geometry.clone();const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
 const rest=p.array.slice(),normals=n.array.slice(),center=new T.Vector3(0,0,1);
 p.setUsage(T.DynamicDrawUsage);let depth=0,velocity=0,hold=0,dirty=false;
 function press(local,amount=.14){center.copy(local);hold=.24;depth=Math.max(depth,amount*.42);dirty=true}
 function update(dt,reduced=false){
  if(reduced){hold=0;depth=velocity=0;if(dirty){p.array.set(rest);p.needsUpdate=true;g.computeVertexNormals();dirty=false}return 0}
  if(!dirty&&hold<=0)return 0;hold=Math.max(0,hold-dt);
  [depth,velocity]=springStep(depth,velocity,hold>0?.24:0,dt,85,11);depth=clamp(depth,-.035,.27);
  for(let i=0;i<rest.length;i+=3){const dx=rest[i]-center.x,dy=rest[i+1]-center.y,dz=rest[i+2]-center.z,r2=dx*dx+dy*dy+dz*dz;
   const w=-depth*Math.exp(-r2/.23)+depth*.25*Math.exp(-Math.pow(Math.sqrt(r2)-.65,2)/.055);
   p.array[i]=rest[i]+normals[i]*w;p.array[i+1]=rest[i+1]+normals[i+1]*w;p.array[i+2]=rest[i+2]+normals[i+2]*w;
  }
  if(hold===0&&Math.abs(depth)<.001&&Math.abs(velocity)<.01){depth=velocity=0;p.array.set(rest);dirty=false}
  p.needsUpdate=true;g.computeVertexNormals();return Math.abs(depth)
 }
 return {mesh,press,update}
}
// Position-based viscoelastic strand: fixed-step Verlet, compliant distance constraints,
// gravity, damped velocities and anchored endpoints. This is not a volumetric fluid solver.
export class SugarStrand{
 constructor(count=19){this.count=count;this.points=Array.from({length:count},()=>new T.Vector3());this.previous=this.points.map(()=>new T.Vector3());this.a=new T.Vector3();this.b=new T.Vector3();this.acc=0;this.ready=false;this.impulse=0;this.pulses=0;this.queued=0;this.tmp=new T.Vector3();this.delta=new T.Vector3()}
 reset(a,b){this.a.copy(a);this.b.copy(b);for(let i=0;i<this.count;i++){this.points[i].lerpVectors(a,b,i/(this.count-1));this.previous[i].copy(this.points[i])}this.ready=true;this.acc=0;this.impulse=0}
 pluck(strength=1){if(!this.ready){this.queued=strength;return;}const i=Math.floor(this.count*.48);this.previous[i].z-=.05*clamp(strength,-2,2);this.previous[i].x+=.035*strength;this.impulse=1;this.pulses++}
 update(a,b,dt,reduced=false){if(!this.ready||reduced)this.reset(a,b);if(this.queued&&!reduced){const strength=this.queued;this.queued=0;this.pluck(strength)}this.a.copy(a);this.b.copy(b);if(reduced)return;this.acc=Math.min(.08,this.acc+Math.max(0,dt));const h=1/120;
  while(this.acc>=h){this.acc-=h;this.step(h)}this.impulse=Math.max(0,this.impulse-dt*.85)
 }
 step(h){const p=this.points,prev=this.previous,last=this.count-1,rest=this.a.distanceTo(this.b)/last*1.085;
  for(let i=1;i<last;i++){const v=p[i];this.tmp.copy(v);v.addScaledVector(this.delta.subVectors(v,prev[i]),.985);v.y-=1.45*h*h;prev[i].copy(this.tmp)}
  for(let pass=0;pass<9;pass++){p[0].copy(this.a);p[last].copy(this.b);for(let i=0;i<last;i++){const d=this.delta.subVectors(p[i+1],p[i]),len=d.length();if(len<1e-8)continue;d.multiplyScalar((len-rest)/len*.86);const w=i===0?0:i===last-1?1:.5;if(i>0)p[i].addScaledVector(d,w);if(i+1<last)p[i+1].addScaledVector(d,-(1-w))}}
  p[0].copy(this.a);p[last].copy(this.b)
 }
 sample(u,out){const s=clamp(u,0,1)*(this.count-1),i=Math.min(this.count-2,Math.floor(s)),f=s-i;return out.lerpVectors(this.points[i],this.points[i+1],f)}
}
export function makeSugarFlow(parent,material){
 const strand=new SugarStrand(),tube=flowingTube(parent,material,64,10);
 const drop=new T.Mesh(new T.SphereGeometry(1,20,14),material);drop.scale.set(.044,.067,.044);parent.add(drop);
 const a=new T.Vector3(),b=new T.Vector3();let phase=0;
 return {mesh:tube.mesh,strand,pluck(s=1){strand.pluck(s)},update(t,dt,y,reduced){
  a.set(-1.52,y-.03,.53);b.set(-1.09,1.505,.26);strand.update(a,b,dt,reduced);
  tube.update((u,tt,o)=>strand.sample(u,o),(u)=>.022+.012*Math.sin(Math.PI*u)+.006*Math.sin(u*17-t*3),t);
  phase=reduced?.45:(phase+dt*.50)%1;strand.sample(phase,drop.position);drop.scale.set(.039+.008*phase,.055+.025*phase,.039+.008*phase);
 }}
}
export function sessionPhase(seed){let x=(Number(seed)||1)>>>0;x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296*Math.PI*2}
