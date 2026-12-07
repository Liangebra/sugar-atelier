import {writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {faceGeometry,hairGeometry,garmentGeometry,handGeometry,sugarArchGeometry} from '../src/sculpt.js';
import {encodeSculptPack,decodeSculptPack} from '../src/sculpt-pack.js';
export async function bakeSculptPack(dist){
 const start=performance.now(),meshes=[faceGeometry(true),faceGeometry(false),hairGeometry(true),hairGeometry(false),garmentGeometry(true),garmentGeometry(false),handGeometry(),sugarArchGeometry()];
 const raw=encodeSculptPack(meshes),restored=decodeSculptPack(raw);
 // Bit-for-bit attribute validation before writing the published asset.
 for(let i=0;i<meshes.length;i++){const source=meshes[i],target=restored[i][1];for(const k of ['position','normal','uv','index']){const a=k==='index'?source.index.array:source.attributes[k].array,b=k==='index'?target.index.array:target.attributes[k].array;if(a.length!==b.length||!a.every((v,j)=>Object.is(v,b[j])))throw Error('Sculpture roundtrip mismatch: '+k)}}
 const compressed=gzipSync(new Uint8Array(raw),{level:9}),hash=createHash('sha256').update(compressed).digest('hex').slice(0,16),entry='./assets/sculpt-'+hash+'.bin.gz';
 await writeFile(new URL(entry,dist),compressed);console.log('Baked exact sculpture pack:',raw.byteLength,'bytes raw,',compressed.length,'bytes gzip;',Math.round(performance.now()-start),'ms');return entry
}
