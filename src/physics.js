import * as T from 'three';
import {World,Body,Sphere,Vec3,SAPBroadphase} from 'cannon-es';
import {solidSugar,clay,sculptedSphere} from './materials.js';
const geom=sculptedSphere(24);
export function addSugarPhysics(worlds){return worlds.map((w,chapter)=>{
 const sim=new World({gravity:new Vec3(0,-1.2,0)});sim.broadphase=new SAPBroadphase(sim);sim.defaultContactMaterial.restitution=.66;sim.defaultContactMaterial.friction=.2;
 const beads=[],count=chapter===2?9:15;
 for(let i=0;i<count;i++){const theta=i*2.39996323+chapter*.4,radius=.13+(i%4)*.037,orbit=2.5+(i%3)*.34;const anchor=new Vec3(Math.cos(theta)*orbit,.5+(i%5)*.62,Math.sin(theta)*orbit*.64);const body=new Body({mass:.32+radius,shape:new Sphere(radius),position:anchor.clone(),linearDamping:.37,angularDamping:.3});sim.addBody(body);const m=new T.Mesh(geom,i%3===0?solidSugar:clay([0xd78578,0x91ad86,0xf0d09a,0xaca0c5][i%4]));m.scale.setScalar(radius);m.position.copy(anchor);m.castShadow=true;w.group.add(m);w.targets.push(m);m.userData.physics=true;m.userData.action='糖珠随你的触碰漂浮';m.userData.base=m.scale.clone();beads.push({body,m,anchor,phase:theta});m.userData.kick=()=>{body.wakeUp();body.applyImpulse(new Vec3(Math.cos(theta)*1.2,.95,Math.sin(theta)*1.2))}}
 let drag=null;const target=new Vec3();return {grab(mesh,p){const b=beads.find(b=>b.m===mesh);if(!b)return false;drag=b;target.set(p.x,p.y,p.z);b.body.wakeUp();return true},move(p){target.set(p.x,p.y,p.z)},release(){drag=null},update(t,dt,reduced){if(reduced)return;for(const b of beads){const p=b.body.position,v=b.body.velocity,goal=drag===b?target:b.anchor,sway=drag===b?0:Math.sin(t*.75+b.phase)*.14,k=drag===b?38:7,d=drag===b?8:2.3;b.body.force.set((goal.x-p.x)*k-v.x*d,(goal.y+sway-p.y)*k-v.y*d+b.body.mass*1.2,(goal.z-p.z)*k-v.z*d)}sim.step(1/60,Math.min(dt,.05),3);for(const b of beads){b.m.position.copy(b.body.position);b.m.quaternion.copy(b.body.quaternion)}}}
})}
