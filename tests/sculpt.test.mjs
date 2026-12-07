import assert from 'node:assert/strict';
import {faceGeometry,hairGeometry,garmentGeometry,handGeometry,sugarArchGeometry} from '../src/sculpt.js';
for(const g of [faceGeometry(true),faceGeometry(false),hairGeometry(true),hairGeometry(false),garmentGeometry(true),garmentGeometry(false),handGeometry(),sugarArchGeometry()]){
 const p=g.attributes.position,n=g.attributes.normal;assert(p.count>100);assert(g.index.count>300);assert(p.array.every(Number.isFinite));assert(n.array.every(Number.isFinite));assert(g.index.array.every(i=>i<p.count));
}
console.log('All eight sculpture meshes valid.');

import {faceSurfaceZ} from '../src/sculpt.js';for(const child of [true,false]){for(const [x,y] of [[0,-.169],[.151,.008],[-.151,.008],[.145,.128]]){const z=faceSurfaceZ(child,x,y);assert(Number.isFinite(z)&&z>.27&&z<.45)}}console.log('Facial surface anchors passed.');

import {sugarArchPath,sugarArchProfile} from '../src/sculpt.js';const path=sugarArchPath();assert(path.getPointAt(0).y<.15);assert(path.getPointAt(1).y<.1);const samples=Array.from({length:301},(_,i)=>({u:i/300,p:path.getPointAt(i/300)}));const peak=samples.reduce((a,b)=>a.p.y>b.p.y?a:b);assert(peak.p.y>3.9);assert(sugarArchProfile(peak.u,peak.p.y).width>sugarArchProfile(0,.058).width*3);assert(path.getPointAt(0).x<-10);assert(Math.abs(path.getPointAt(1).x+2.25)<1e-6);assert(Math.abs(path.getPointAt(1).z+21.1)<1e-6);console.log('Continuous floor-to-canopy sugar sculpture passed.');

import {encodeSculptPack,decodeSculptPack} from '../src/sculpt-pack.js';const packed=encodeSculptPack([faceGeometry(true),faceGeometry(false),hairGeometry(true),hairGeometry(false),garmentGeometry(true),garmentGeometry(false),handGeometry(),sugarArchGeometry()]);assert.equal(decodeSculptPack(packed).length,8);assert.throws(()=>decodeSculptPack(packed.slice(0,100)));console.log('Sculpture pack roundtrip and truncation checks passed.');

import {sugarArchFrames} from '../src/sculpt.js';const frames=sugarArchFrames(path,300);for(const {normal,binormal,c,width,depth} of frames){assert([...normal.toArray(),...binormal.toArray(),...c.toArray(),width,depth].every(Number.isFinite));assert(Math.abs(normal.length()-1)<1e-6);assert(Math.abs(binormal.length()-1)<1e-6);assert(Math.abs(normal.dot(binormal))<1e-6);assert(width>0&&depth>0)}assert(Math.abs(frames[0].normal.y)<.05);assert(Math.abs(frames.at(-1).normal.y)<.05);console.log('Extended continuous ribbon frames and floor connection valid.');
