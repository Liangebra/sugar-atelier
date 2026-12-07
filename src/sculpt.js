import * as T from 'three';
// Smooth signed-distance approximation with polynomial blends. Marching tetrahedra
// produces a shared indexed surface, with field-gradient normals and reusable geometry.
const cache=new Map();
export function registerSculptMeshes(entries){for(const [key,geometry] of entries){if(!cache.has(key))cache.set(key,geometry)}}
const mix=(a,b,h)=>a+(b-a)*h;
function smoothMin(a,b,k){const h=Math.max(0,Math.min(1,.5+.5*(b-a)/k));return mix(b,a,h)-k*h*(1-h)}
function ell(x,y,z,e){const [cx,cy,cz,rx,ry,rz,angle=0]=e;const a=x-cx,b=y-cy,c=z-cz,co=Math.cos(angle),si=Math.sin(angle),xx=co*a+si*b,yy=-si*a+co*b;const k0=Math.hypot(xx/rx,yy/ry,c/rz),k1=Math.hypot(xx/(rx*rx),yy/(ry*ry),c/(rz*rz));return k1<1e-8?-Math.min(rx,ry,rz):k0*(k0-1)/k1}
// Hoist per-ellipsoid constants out of the hundreds of thousands of field evaluations.
function fused(parts,k){
 const compiled=parts.map(([cx,cy,cz,rx,ry,rz,angle=0])=>({cx,cy,cz,ix:1/rx,iy:1/ry,iz:1/rz,ix2:1/(rx*rx),iy2:1/(ry*ry),iz2:1/(rz*rz),co:Math.cos(angle),si:Math.sin(angle),inside:-Math.min(rx,ry,rz)}));
 return (x,y,z)=>{let d=Infinity;for(let i=0;i<compiled.length;i++){const e=compiled[i],a=x-e.cx,b=y-e.cy,c=z-e.cz,xx=e.co*a+e.si*b,yy=-e.si*a+e.co*b,px=xx*e.ix,py=yy*e.iy,pz=c*e.iz,qx=xx*e.ix2,qy=yy*e.iy2,qz=c*e.iz2;const k0=Math.sqrt(px*px+py*py+pz*pz),k1=Math.sqrt(qx*qx+qy*qy+qz*qz);const v=k1<1e-8?e.inside:k0*(k0-1)/k1;d=i===0?v:smoothMin(d,v,k)}return d}
}
const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
function meshField(field,bounds,n=34){
 const [x0,y0,z0,x1,y1,z1]=bounds,scale=Math.max(x1-x0,y1-y0,z1-z0)/n;
 const nx=Math.ceil((x1-x0)/scale)+1,ny=Math.ceil((y1-y0)/scale)+1,nz=Math.ceil((z1-z0)/scale)+1;
 const dx=(x1-x0)/(nx-1),dy=(y1-y0)/(ny-1),dz=(z1-z0)/(nz-1),stride=nx*ny;
 const values=new Float32Array(nx*ny*nz),positions=[],normals=[],uv=[],indices=[],edges=new Map();
 const pos=id=>{const z=Math.floor(id/stride),r=id-z*stride,y=Math.floor(r/nx),x=r-y*nx;return [x0+x*dx,y0+y*dy,z0+z*dz]};
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)values[x+y*nx+z*stride]=field(x0+x*dx,y0+y*dy,z0+z*dz);
 function vertex(a,b){const key=Math.min(a,b)*values.length+Math.max(a,b);if(edges.has(key))return edges.get(key);
  const va=values[a],vb=values[b],f=Math.max(0,Math.min(1,va/(va-vb))),p=pos(a),q=pos(b);
  const x=mix(p[0],q[0],f),y=mix(p[1],q[1],f),z=mix(p[2],q[2],f),e=.002;
  let gx=field(x+e,y,z)-field(x-e,y,z),gy=field(x,y+e,z)-field(x,y-e,z),gz=field(x,y,z+e)-field(x,y,z-e);const norm=Math.hypot(gx,gy,gz)||1;
  const id=positions.length/3;positions.push(x,y,z);normals.push(gx/norm,gy/norm,gz/norm);uv.push((x-x0)/(x1-x0)+.15*(z-z0)/(z1-z0),(y-y0)/(y1-y0));edges.set(key,id);return id}
 function tri(a,b,c){const ai=a*3,bi=b*3,ci=c*3,ux=positions[bi]-positions[ai],uy=positions[bi+1]-positions[ai+1],uz=positions[bi+2]-positions[ai+2],vx=positions[ci]-positions[ai],vy=positions[ci+1]-positions[ai+1],vz=positions[ci+2]-positions[ai+2];const dot=(uy*vz-uz*vy)*normals[ai]+(uz*vx-ux*vz)*normals[ai+1]+(ux*vy-uy*vx)*normals[ai+2];if(dot>=0)indices.push(a,b,c);else indices.push(a,c,b)}
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const a=x+y*nx+z*stride,ids=[a,a+1,a+1+nx,a+nx,a+stride,a+stride+1,a+stride+1+nx,a+stride+nx];let negative=0;for(const id of ids)if(values[id]<0)negative++;if(!negative||negative===8)continue;
  for(const t of tetra){const inside=[],outside=[];for(const v of t){const id=ids[v];(values[id]<0?inside:outside).push(id)}if(!inside.length||!outside.length)continue;
   if(inside.length===1){tri(...outside.map(b=>vertex(inside[0],b)))}
   else if(outside.length===1){tri(...inside.map(a=>vertex(a,outside[0])))}
   else {const a=vertex(inside[0],outside[0]),b=vertex(inside[0],outside[1]),c=vertex(inside[1],outside[0]),d=vertex(inside[1],outside[1]);tri(a,b,c);tri(b,d,c)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();return g
}
export function sculpt(key,parts,bounds,{blend=.09,detail=36,cut=null}={}){if(cache.has(key))return cache.get(key);const base=fused(parts,blend);const field=(x,y,z)=>{const d=base(x,y,z);return cut?Math.max(d,cut(x,y,z)):d};const g=meshField(field,bounds,detail);cache.set(key,g);return g}
// Distinct adult and child silhouettes. The child is wider through the cheeks,
 // with a short chin and smaller nose, rather than a scaled adult head.
// Round, unified clay faces. No cheek attachments or painted blush.
function faceParts(child){return child?[[0,.004,0,.407,.397,.373],[0,-.115,.025,.342,.283,.341],[0,-.043,.350,.044,.044,.046],[-.397,-.025,-.015,.067,.092,.071],[.397,-.025,-.015,.067,.092,.071]]:[[0,.012,0,.394,.406,.363],[0,-.120,.024,.328,.285,.328],[0,-.035,.340,.046,.051,.051],[-.383,-.022,-.012,.068,.095,.070],[.383,-.022,-.012,.068,.095,.070]]}
export function faceGeometry(child){return sculpt('round-face-v12-'+child,faceParts(child),[-.52,-.46,-.42,.52,.49,.47],{blend:.075,detail:52})
}
export function faceSurfaceZ(child,x,y){const field=fused(faceParts(child),.075);let lo=.04,hi=.47;for(let i=0;i<28;i++){const mid=(lo+hi)*.5;if(field(x,y,mid)<0)lo=mid;else hi=mid}return (lo+hi)*.5}
export function hairGeometry(bun){
 const key='hair-v14-'+bun;if(cache.has(key))return cache.get(key);
 const parts=[[0,.102,-.105,.426,.384,.367],[-.205,.235,.059,.225,.235,.245,.38],[.17,.253,.056,.238,.222,.245,-.38],[-.09,.285,.122,.222,.168,.228,-.36]];
 if(bun)parts.push([-.075,.445,-.226,.255,.229,.225]);
 const base=fused(parts,.087);
 const field=(x,y,z)=>{
  const front=Math.max(0,Math.min(1,(z+.06)/.22)),h=front*front*(3-2*front);
  const hairline=.088+.185*Math.max(0,z/.39)+.033*Math.cos(x*8+.6)-.065*Math.exp(-Math.pow((x+.13)/.13,2));
  const ridges=.0055*Math.pow(.5+.5*Math.cos(65*x+18*y+4*Math.sin(5*y)),5)*h;
  return Math.max(base(x,y,z)+ridges,mix(-.235,hairline,h)-y)
 };
 const geo=meshField(field,[-.56,-.37,-.56,.56,.75,.48],58);cache.set(key,geo);return geo
}
export function garmentGeometry(seated){const hip=seated?.32:.48,shoulder=seated?.88:1.15;return sculpt('garment-'+seated,[[0,hip+.12,0,.29,.22,.24],[0,(hip+shoulder)/2,0,.33,(shoulder-hip)/2+.13,.235],[-.285,shoulder-.14,.045,.13,.23,.14,-.41],[.285,shoulder-.14,.045,.13,.23,.14,.41]],[-.53,hip-.15,-.32,.53,shoulder+.20,.34],{blend:.105,detail:36})}
export function handGeometry(){return sculpt('hand',[[0,0,0,.095,.085,.105],[-.064,.015,.048,.049,.066,.051],[.035,-.025,.064,.067,.053,.057]],[-.14,-.12,-.12,.14,.12,.15],{blend:.038,detail:26})}
// Broad, asymmetrical ribbon arch, closed in cross-section, with hand-poured variation.
// A single asymmetrical sugar stream: floor, rising fold, canopy, descending
// fold and floor inlay. The profile is wide and shallow, not a circular pipe.
// One continuous stroke: off-camera foreground, raised canopy, floor inlay
// through the first doorway, and into the next gallery. World origin (2.25,0,-.9).
export function sugarArchPath(){return new T.CatmullRomCurve3([
 [-10.70,.058,8.10],[-7.15,.067,6.65],[-4.65,.082,4.45],[-3.20,.095,2.85],
 [-2.75,.10,2.35],[-2.32,.23,1.18],[-2.30,1.27,.60],[-1.94,2.79,.27],[-.83,3.89,-.06],[.57,4.03,-.34],[1.89,3.15,-.68],[2.56,1.68,-1.22],[2.61,.16,-2.18],[1.49,.063,-3.47],[-1.47,.055,-5.10],
 [-1.87,.045,-6.10],[-2.41,.045,-7.10],[-2.13,.045,-10.10],[-1.90,.045,-13.10],[-2.25,.045,-21.10]
 ].map(v=>new T.Vector3(...v)),false,'centripetal')}
const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
// Thickness follows the height of the stream, not its fraction of total length:
// extending the floor trail must not flatten or swell the original canopy.
export function sugarArchProfile(u,height){const y=height??sugarArchPath().getPointAt(u).y,raised=smooth01((y-.10)/1.30),crown=smooth01((y-.4)/3.4);
 const tail=smooth01((u-.70)/.30),width=(.085+.31*raised+.14*crown)*(1-tail)+.026*tail,depth=(.025+.09*raised+.065*crown)*(1-tail)+.026*tail;
 return {width,depth}
}
// Shared frame and cross-section for the broad sculpture and the accompanying
// filament. On the floor the wide dimension lies horizontally; in the arch it
// follows the arch plane. Preserve the handedness through transitions.
export function sugarArchFrames(curve=sugarArchPath(),n=300){
 const frames=[],previous=new T.Vector3();
 for(let i=0;i<=n;i++){const u=i/n,c=curve.getPointAt(u),t=curve.getTangentAt(u),w=smooth01((c.y-.12)/.8);
  const ref=new T.Vector3(0,1-w,w),normal=ref.cross(t);
  if(normal.lengthSq()<1e-7)normal.copy(i?previous:new T.Vector3(1,0,0));
  normal.addScaledVector(t,-normal.dot(t));
  if(normal.lengthSq()<1e-7)normal.set(1,0,0).addScaledVector(t,-t.x);
  if(normal.lengthSq()<1e-7)normal.set(0,0,1).addScaledVector(t,-t.z);
  normal.normalize();if(i&&normal.dot(previous)<0)normal.negate();previous.copy(normal);
  frames.push({u,c,normal,binormal:t.clone().cross(normal).normalize(),...sugarArchProfile(u,c.y)})
 }return frames
}
export function sugarArchGeometry(){const key='sugar-stream-v15-extended';if(cache.has(key))return cache.get(key);
 const n=300,m=32,positions=[],uv=[],indices=[],frames=sugarArchFrames(sugarArchPath(),n);
 for(let i=0;i<=n;i++){const {u,c,normal,binormal,width,depth}=frames[i];
  for(let j=0;j<=m;j++){const b=j/m*Math.PI*2,w=width*(1+.10*Math.sin(2*b+u*11));const v=c.clone().addScaledVector(normal,w*Math.cos(b)).addScaledVector(binormal,depth*Math.sin(b));v.y=Math.max(.012,v.y);positions.push(v.x,v.y,v.z);uv.push(u,j/m);if(i<n&&j<m){const k=i*(m+1)+j,l=k+m+1;indices.push(k,k+1,l,k+1,l+1,l)}}}
 for(const i of [0,n]){const center=positions.length/3,c=frames[i].c;positions.push(c.x,c.y,c.z);uv.push(i/n,.5);for(let j=0;j<m;j++){const k=i*(m+1)+j;if(i===0)indices.push(center,k+1,k);else indices.push(center,k,k+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();cache.set(key,g);return g
}
