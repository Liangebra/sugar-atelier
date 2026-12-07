import assert from 'node:assert/strict';import {sampleShot} from '../src/cinematography.js';
let prev=Infinity;for(let i=0;i<=400;i++){const p=i/100,s=sampleShot(p);assert(s.eye.toArray().every(Number.isFinite));assert(s.aim.toArray().every(Number.isFinite));assert(s.eye.z<=prev+1e-9);prev=s.eye.z;assert(s.fov>=40&&s.fov<=60);assert(s.eye.distanceTo(s.aim)>4);assert(s.focus.distanceTo(s.eye)>3)}
for(let k=1;k<4;k++){const a=sampleShot(k-.0001),b=sampleShot(k+.0001);assert(a.eye.distanceTo(b.eye)<.01);assert(a.aim.distanceTo(b.aim)<.01)}
const a=sampleShot(2,.46,true,true);assert.equal(a.eye.x,2.35);assert(a.eye.y>4);assert.equal(a.focus.z,-35.9);console.log('Continuous camera path, portrait and drawing framing passed.');

import {Group,MeshBasicMaterial} from 'three';import {makeFusion,fusionDistance} from '../src/fusion.js';const f=makeFusion(new Group(),new MeshBasicMaterial());assert(f.mesh.geometry.drawRange.count>0);for(let i=1;i<180;i++)f.update(i/60,1/60);assert(f.mesh.geometry.drawRange.count>0);assert(fusionDistance(0)>fusionDistance(Math.PI));console.log('Sugar implicit field extraction passed.');
