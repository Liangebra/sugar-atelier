import assert from 'node:assert/strict';
import {faceGeometry,hairGeometry,garmentGeometry,handGeometry,sugarArchGeometry} from '../src/sculpt.js';
for(const g of [faceGeometry(true),faceGeometry(false),hairGeometry(true),hairGeometry(false),garmentGeometry(true),garmentGeometry(false),handGeometry(),sugarArchGeometry()]){
 const p=g.attributes.position,n=g.attributes.normal;assert(p.count>100);assert(g.index.count>300);assert(p.array.every(Number.isFinite));assert(n.array.every(Number.isFinite));assert(g.index.array.every(i=>i<p.count));
}
console.log('All eight sculpture meshes valid.');
