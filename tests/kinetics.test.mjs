import assert from 'node:assert/strict';
import {awakeningState,sanitizePaths,saveMemory,loadMemory,advance} from '../src/kinetics.js';
import {Group} from 'three';
import {flowingTube,makeLivingDragon} from '../src/motion.js';
assert.deepEqual(awakeningState(0),{growth:0,volume:0,detail:0});assert.deepEqual(awakeningState(1),{growth:1,volume:1,detail:1});
let last=0;for(let i=0;i<=100;i++){const v=awakeningState(i/100).volume;assert(v>=last);last=v}
const g=new Group(),tube=flowingTube(g,null,20,8);tube.update((u,t,o)=>o.set(u,0,0),()=>.1,0,.5);assert.equal(tube.mesh.geometry.drawRange.count,10*8*6);assert(tube.mesh.geometry.attributes.position.array.every(Number.isFinite));
const dragon=makeLivingDragon(g);dragon.update(0,.016,0);assert.equal(dragon.root.userData.awakening,0);dragon.update(0,.016,1);assert.equal(dragon.root.userData.awakening,1);dragon.excite();dragon.update(0,.016,1);assert(dragon.root.userData.awakening<.1);dragon.update(0,3,1);assert.equal(dragon.root.userData.awakening,1);
const cache=new Map(),storage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};assert.deepEqual(sanitizePaths([[[NaN,0],[0,0]]]),[]);const art=[[[0,0],[.5,.3],[1,1]]];assert.deepEqual(saveMemory(storage,art),art);assert.deepEqual(loadMemory(storage),art);assert(advance(0,1,.1)>0);console.log('Kinetic geometry, replay and local memory passed.');

import {gpuFlowingTube} from '../src/motion.js';import {MeshStandardMaterial} from 'three';const gpu=gpuFlowingTube(g,new MeshStandardMaterial(),20,8);gpu.update((u,t,o)=>o.set(u,0,0),()=>.1,0,.5);assert.equal(gpu.mesh.geometry.drawRange.count,10*8*6);const frames=gpu.frames.image.data;assert(frames.every(Number.isFinite));assert(Math.abs(frames[4*10]-.5)<1e-6);assert(Math.abs(frames[4*10+3]-.1)<1e-6);assert(gpu.mesh.customDepthMaterial);console.log('GPU tube frame and shadow data valid.');
