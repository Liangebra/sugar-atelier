import * as T from 'three';
import {registerSculptMeshes} from './sculpt.js';
// Keep the exact float32 attributes and original index precision from the sculptor.
export const sculptKeys=['round-face-v12-true','round-face-v12-false','hair-v14-true','hair-v14-false','garment-true','garment-false','hand','sugar-stream-v15-extended'];
const magic=0x32475553,align=n=>(n+3)&~3;
export function encodeSculptPack(meshes){
 if(meshes.length!==sculptKeys.length)throw Error('Unexpected sculpture count');
 let size=8;for(const g of meshes)size+=12+g.attributes.position.count*32+align(g.index.array.byteLength);
 const buffer=new ArrayBuffer(size),view=new DataView(buffer),bytes=new Uint8Array(buffer);view.setUint32(0,magic,true);view.setUint32(4,meshes.length,true);let offset=8;
 for(const g of meshes){const n=g.attributes.position.count,idx=g.index.array;
  view.setUint32(offset,n,true);view.setUint32(offset+4,idx.length,true);view.setUint32(offset+8,idx.BYTES_PER_ELEMENT,true);offset+=12;
  for(const key of ['position','normal','uv']){const a=g.attributes[key].array;bytes.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),offset);offset+=a.byteLength}
  bytes.set(new Uint8Array(idx.buffer,idx.byteOffset,idx.byteLength),offset);offset+=align(idx.byteLength);
 }return buffer
}
export function decodeSculptPack(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<8||buffer.byteLength>32000000)throw Error('Invalid sculpture pack length');
 const view=new DataView(buffer);if(view.getUint32(0,true)!==magic||view.getUint32(4,true)!==sculptKeys.length)throw Error('Invalid sculpture pack header');
 const entries=[];let offset=8;
 for(const key of sculptKeys){
  if(offset+12>buffer.byteLength)throw Error('Truncated sculpture header');const n=view.getUint32(offset,true),count=view.getUint32(offset+4,true),width=view.getUint32(offset+8,true);offset+=12;
  if(n===0||n>250000||count===0||count%3!==0||count>1500000||![2,4].includes(width)||offset+n*32+align(count*width)>buffer.byteLength)throw Error('Invalid sculpture dimensions');
  const g=new T.BufferGeometry();for(const [name,dim] of [['position',3],['normal',3],['uv',2]]){g.setAttribute(name,new T.BufferAttribute(new Float32Array(buffer,offset,n*dim),dim));offset+=n*dim*4}
  const indices=width===2?new Uint16Array(buffer,offset,count):new Uint32Array(buffer,offset,count);offset+=align(count*width);
  g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingSphere();if(!Number.isFinite(g.boundingSphere.radius))throw Error('Invalid sculpture bounds');entries.push([key,g]);
 }if(offset!==buffer.byteLength)throw Error('Unexpected sculpture pack length');return entries
}
export async function loadSculptPack(promise){
 if(!promise)return false;
 try{let buffer=await promise;if(!buffer)return false;
  if(new DataView(buffer).getUint32(0,true)!==magic){if(typeof DecompressionStream!=='function')return false;buffer=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
  registerSculptMeshes(decodeSculptPack(buffer));return true
 }catch(error){console.info('Sculpture pack unavailable; using original procedural meshes.',error);return false}
}
