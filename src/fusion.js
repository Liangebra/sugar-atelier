import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
// Two smooth field sources share a single extracted isosurface. Their distance
// crosses the critical connection threshold, so topology changes without mesh morph targets.
export function fusionDistance(phase){return .075+.19*(.5+.5*Math.cos(phase))}
export function makeFusion(parent,material,{resolution=24}={}){
 const field=new MarchingCubes(resolution,material,false,false,10000);field.isolation=80;field.scale.setScalar(.34);field.frustumCulled=false;parent.add(field);
 let last=-Infinity,phase=0;
 function rebuild(d){field.reset();field.addBall(.5-d,.50,.50,.68,12);field.addBall(.5+d,.50,.50,.68,12);field.update()}
 rebuild(fusionDistance(0));
 return {mesh:field,update(t,dt,impulse=0,reduced=false){if(reduced)return;phase+=dt*(1.05+impulse*2.1);if(t-last<1/15)return;last=t;rebuild(fusionDistance(phase))}}
}
