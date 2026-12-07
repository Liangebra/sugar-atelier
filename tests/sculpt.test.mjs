import assert from 'node:assert/strict';
import {faceGeometry,hairGeometry,garmentGeometry,handGeometry,sugarArchGeometry} from '../src/sculpt.js';
for(const g of [faceGeometry(true),faceGeometry(false),hairGeometry(true),hairGeometry(false),garmentGeometry(true),garmentGeometry(false),handGeometry(),sugarArchGeometry()]){
 const p=g.attributes.position,n=g.attributes.normal;assert(p.count>100);assert(g.index.count>300);assert(p.array.every(Number.isFinite));assert(n.array.every(Number.isFinite));assert(g.index.array.every(i=>i<p.count));
}
console.log('All eight sculpture meshes valid.');

import {faceSurfaceZ} from '../src/sculpt.js';for(const child of [true,false]){for(const [x,y] of [[0,-.169],[.151,.008],[-.151,.008],[.145,.128]]){const z=faceSurfaceZ(child,x,y);assert(Number.isFinite(z)&&z>.27&&z<.45)}}console.log('Facial surface anchors passed.');

import {sugarArchPath,sugarArchProfile} from '../src/sculpt.js';const path=sugarArchPath();assert(path.getPointAt(0).y<.15);assert(path.getPointAt(1).y<.1);assert(path.getPointAt(.5).y>3);assert(sugarArchProfile(.5).width>sugarArchProfile(0).width*3);console.log('Continuous floor-to-canopy sugar sculpture passed.');

import {encodeSculptPack,decodeSculptPack} from '../src/sculpt-pack.js';const packed=encodeSculptPack([faceGeometry(true),faceGeometry(false),hairGeometry(true),hairGeometry(false),garmentGeometry(true),garmentGeometry(false),handGeometry(),sugarArchGeometry()]);assert.equal(decodeSculptPack(packed).length,8);assert.throws(()=>decodeSculptPack(packed.slice(0,100)));console.log('Sculpture pack roundtrip and truncation checks passed.');
