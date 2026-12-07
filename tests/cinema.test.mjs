import assert from 'node:assert/strict';import {sampleShot,narrativeProgress,titleVisibility} from '../src/cinematography.js';
let prev=Infinity;for(let i=0;i<=400;i++){const p=i/100,s=sampleShot(p);assert(s.eye.toArray().every(Number.isFinite));assert(s.aim.toArray().every(Number.isFinite));assert(s.eye.z<=prev+1e-9);prev=s.eye.z;assert(s.fov>=40&&s.fov<=60);assert(s.eye.distanceTo(s.aim)>4);assert(s.focus.distanceTo(s.eye)>3)}
for(let k=1;k<4;k++){const a=sampleShot(k-.0001),b=sampleShot(k+.0001);assert(a.eye.distanceTo(b.eye)<.01);assert(a.aim.distanceTo(b.aim)<.01)}
const a=sampleShot(2,.46,true,true);assert.equal(a.eye.x,2.35);assert(a.eye.y>4);assert.equal(a.focus.z,-35.9);console.log('Continuous camera path, portrait and drawing framing passed.');

import {Group,MeshBasicMaterial} from 'three';import {makeFusion,fusionDistance} from '../src/fusion.js';const f=makeFusion(new Group(),new MeshBasicMaterial());assert(f.mesh.geometry.drawRange.count>0);for(let i=1;i<180;i++)f.update(i/60,1/60);assert(f.mesh.geometry.drawRange.count>0);assert(fusionDistance(0)>fusionDistance(Math.PI));const midpoint=d=>2*Math.max(0,.68/(d*d+1e-6)-12);assert(midpoint(fusionDistance(0))<80);assert(midpoint(fusionDistance(Math.PI))>80);console.log('Sugar implicit field extraction passed.');

for(let i=0;i<4;i++){assert.equal(narrativeProgress(i),i);assert(narrativeProgress(i+.1)<i+.1);assert(narrativeProgress(i+.9)>i+.9);assert.equal(titleVisibility(i,i),1);assert.equal(titleVisibility(i+.6,i),0)}assert.equal(narrativeProgress(4),4);console.log('Narrative pacing and layered title visibility passed.');

for(let i=0;i<=400;i++){const p=i/100,s=sampleShot(p,.46,true);assert(s.eye.toArray().every(Number.isFinite));assert(s.fov===58);assert(s.eye.distanceTo(s.aim)>4)}console.log('Portrait narrative framing passed.');

import {guidePose,portraitFrame,familyPose} from '../src/storyboard.js';
for(let i=0;i<=100;i++){const g=guidePose(i/100);assert(Object.values(g).every(Number.isFinite));if(Math.abs(g.z+7.5)<.6)assert(Math.abs(g.x)+1.4*g.scale<3.85)}assert.equal(guidePose(1).z,-17.6);assert(portraitFrame(.46,0,1,0).distance>portraitFrame(.46,2,3,0).distance);assert(familyPose(1,'guide',1).reach>familyPose(1,'guide',0).reach);console.log('Guide passage clearance and family pose tests passed.');

import {PerspectiveCamera,Vector3} from 'three';import {sugarArchPath} from '../src/sculpt.js';const stream=sugarArchPath(),origin=new Vector3(2.25,0,-.9);for(const [aspect,mobile] of [[1.33,false],[1.56,false],[2.35,false],[.46,true]]){const shot=sampleShot(0,aspect,mobile),cam=new PerspectiveCamera(shot.fov,aspect,.1,65);cam.position.copy(shot.eye);cam.lookAt(shot.aim);cam.updateMatrixWorld(true);const start=stream.getPointAt(0).add(origin).project(cam);assert(start.x<-1||start.y<-1,'foreground endpoint must exit the frame');}console.log('Extended sugar stream leaves desktop and portrait framing.');

import {headerState} from '../src/header-state.js';for(const h of [76,90]){const d=Math.max(180,h*2.5);assert.equal(headerState(h+d+6,h).blend,0);assert.equal(headerState(h+6,h).blend,1);assert(Math.abs(headerState(h+d/2+6,h).blend-.5)<1e-8);let prev=0;for(let i=0;i<=100;i++){const s=headerState(h+d+6-d*i/100,h);assert(s.blend>=prev);assert(s.edge>=0&&s.edge<=1);prev=s.blend}}console.log('Scroll-linked toolbar crossfade and border reveal passed.');

import {headerPalette} from '../src/header-state.js';assert.equal(headerPalette({blend:0,ink:0}).highlight,'rgb(201, 97, 57)');assert.equal(headerPalette({blend:1,ink:1}).highlight,'rgb(255, 196, 107)');assert.equal(headerPalette({blend:.5,ink:.5}).ink,'rgb(148, 144, 139)');console.log('Explicit RGB toolbar palette endpoints and interpolation passed.');
