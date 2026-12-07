import * as T from 'three';
import {portraitFrame,guidePose} from './storyboard.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
// Continuous velocity modulation: linger at the composed station, accelerate through the doorway.
export function narrativeProgress(p){p=clamp(p,0,4);const k=Math.min(3,Math.floor(p)),u=p-k;return k+u-.68*Math.sin(2*Math.PI*u)/(2*Math.PI)}
export function titleVisibility(progress,station,reduced=false){if(reduced)return 1;const d=progress-station;return 1-smooth(clamp((Math.abs(d)-(d<0?.05:.10))/(d<0?.47:.38),0,1))}
const shots=[
 {eye:[-.85,2.75,9.25],aim:[.65,2.18,-.45],focus:[2.25,2.08,-.90],fov:45,key:[-4.8,6.6,4],keyColor:0xffe0b8,keyPower:2.65,fill:0xc7ddff,fillPower:.65,rim:0xffbd70,rimPower:1.35,bg:0xffe7c9,exposure:.92},
 {eye:[-.55,3.06,-9.25],aim:[.56,2.27,-18.45],focus:[1.40,2.19,-17.6],fov:43,key:[-3.7,6.8,2.2],keyColor:0xfff1da,keyPower:2.8,fill:0xc2e8d9,fillPower:.70,rim:0xffd5a0,rimPower:1.05,bg:0xffead0,exposure:.91},
 {eye:[-.30,4.05,-26.9],aim:[.66,2.18,-36.2],focus:[2.35,2.05,-36.3],fov:46,key:[-3.1,7.4,3.7],keyColor:0xffdab8,keyPower:2.55,fill:0xffdfe0,fillPower:.60,rim:0xffc483,rimPower:.9,bg:0xffe0c2,exposure:.91},
 {eye:[.72,2.78,-44.8],aim:[-.57,2.06,-54.5],focus:[-2.25,1.85,-54.2],fov:43,key:[-4.1,6.1,2.5],keyColor:0xe0edff,keyPower:2.35,fill:0xaccde7,fillPower:.70,rim:0xffba69,rimPower:1.65,bg:0xbfe7ff,exposure:.92},
 {eye:[-.55,2.84,-63.3],aim:[.58,2.14,-72.4],focus:[2.50,1.82,-72],fov:43,key:[-4.5,6.3,3.5],keyColor:0xffdfba,keyPower:2.6,fill:0xf8d4c8,fillPower:.55,rim:0xffc07e,rimPower:1.35,bg:0xffe6c8,exposure:.91}
];
function tangent(k,field,d){if(k===0||k===4)return 0;return (shots[k+1][field][d]-shots[k-1][field][d])*.5}
function hermite(a,b,m0,m1,t){const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b+(t3-t2)*m1}
function vectorAt(i,j,u,field,out){for(let d=0;d<3;d++)out.setComponent(d,hermite(shots[i][field][d],shots[j][field][d],tangent(i,field,d),tangent(j,field,d),u));return out}
export function sampleShot(progress,aspect=1.5,mobile=false,draw=false,reduced=false,pointerX=0,pointerY=0,out={}){
 const raw=clamp(progress,0,4),p=reduced||draw?raw:narrativeProgress(raw),i=Math.min(3,Math.floor(p)),j=i+1,u=p-i,s=smooth(u),trans=Math.sin(Math.PI*u)**2,z=-18*p;
 const a=shots[i],b=shots[j],eye=out.eye||new T.Vector3(),aim=out.aim||new T.Vector3(),focus=out.focus||new T.Vector3();
 vectorAt(i,j,u,'eye',eye);vectorAt(i,j,u,'aim',aim);vectorAt(i,j,u,'focus',focus);
 // Move through the center of the gallery opening; near the exhibits, reframe asymmetrically.
 eye.x*=1-.72*trans;aim.x*=1-.78*trans;aim.z-=.90*trans;eye.y+=.19*trans;
 // Look ahead into the next room before its title appears; return to the exhibit's focal plane at the station.
 const lead=Math.sin(Math.PI*u)**2;aim.x+=lead*[.40,.38,-.58,.45][i];focus.x+=lead*[.30,.23,-.40,.25][i];focus.z-=lead*1.25;
 let fov=mix(a.fov,b.fov,s)+7*trans;
 if(mobile){const frame=portraitFrame(aspect,i,j,s),fx=frame.x*(1-.82*trans);eye.x=fx;aim.x=fx;eye.y=frame.eyeY;eye.z=z+frame.distance;aim.z=z-.2;aim.y=frame.aimY;fov=58}
 if(i===0&&!draw&&!reduced){const guide=guidePose(p);const attention=.62*trans;focus.lerp(new T.Vector3(guide.x,guide.y,guide.z),attention);if(!mobile){aim.x+=.22*trans*(guide.x-aim.x);aim.y+=.18*trans*(guide.y-aim.y)}}
 if(draw){const fx=mobile?2.35:.54;eye.set(mobile?2.35:-.30,mobile?4.7:4.6,-36+Math.max(mobile?10.4:8.5,mobile?4.8/aspect:0));aim.set(fx,mobile?2.3:1.65,-35.9);focus.set(2.35,1.57,-35.9);fov=mobile?58:48}
 if(!reduced&&!draw){eye.x+=pointerX*.22;eye.y+=pointerY*.12;aim.x+=pointerX*.08}
 out.eye=eye;out.aim=aim;out.focus=focus;out.fov=fov;out.z=z;out.transition=trans;out.narrative=p;out.exposure=mix(a.exposure,b.exposure,s);
 for(const [name,k] of [['background','bg'],['keyColor','keyColor'],['fillColor','fill'],['rimColor','rim']]){const c=out[name]||new T.Color();c.setHex(a[k]).lerp(new T.Color(b[k]),s);out[name]=c}
 out.key=out.key||new T.Vector3();out.key.set(...a.key).lerp(new T.Vector3(...b.key),s);out.key.z+=z;out.keyPower=mix(a.keyPower,b.keyPower,s);out.fillPower=mix(a.fillPower,b.fillPower,s);out.rimPower=mix(a.rimPower,b.rimPower,s);return out
}
export function createLighting(scene,lite){
 const hemi=new T.HemisphereLight(0xfff5eb,0x8d92a0,lite?1.50:.72);scene.add(hemi);
 const key=new T.DirectionalLight(0xffe0b8,2.65);key.castShadow=!lite;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-8.5,right:8.5,top:8.5,bottom:-8.5,near:.5,far:32});key.shadow.bias=-.00022;key.shadow.normalBias=.018;key.shadow.radius=3;scene.add(key,key.target);
 const fill=new T.DirectionalLight(0xc7ddff,.65);scene.add(fill,fill.target);
 const rim=new T.SpotLight(0xffbd70,35,19,Math.PI/5,.72,2);scene.add(rim,rim.target);
 return {update(shot){const z=shot.z;key.color.copy(shot.keyColor);key.intensity=shot.keyPower;key.position.copy(shot.key);key.target.position.set(0,1,z);
 fill.color.copy(shot.fillColor);fill.intensity=shot.fillPower;fill.position.set(5,4,z+3);fill.target.position.set(0,1,z);
 rim.color.copy(shot.rimColor);rim.intensity=(lite?17:27)*shot.rimPower;rim.position.set(-2,5.3,z-4.0);rim.target.position.set(shot.focus.x,1.7,z);}}
}
function softTexture(){const n=64,bytes=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1),i=(y*n+x)*4;bytes[i]=bytes[i+1]=bytes[i+2]=255;bytes[i+3]=Math.round(255*Math.max(0,Math.exp(-r*r*4.8)-Math.exp(-4.8)))}const t=new T.DataTexture(bytes,n,n);t.needsUpdate=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;return t}
export function installGroundLight(scene,stations,lite){
 const texture=softTexture(),geo=new T.PlaneGeometry(1,1),roots=[];
 const layout=[[[2.2,0,6.0,3.0],[-.36,1.4,1.6,1.2]],[[1.4,.4,2.1,1.5],[4,-.5,1.6,1.2],[3,-2,1.6,1.2]],[[2.35,0,5.2,3.5]], [[-2.25,-.2,5.5,2.1]],[[2.5,0,4.6,3.5]]];
 for(let i=0;i<5;i++){const root=new T.Group();root.position.z=stations[i];scene.add(root);roots.push(root);
  for(const [x,z,w,h] of layout[i]){const mat=new T.MeshBasicMaterial({map:texture,color:0x59453e,transparent:true,opacity:lite?.32:.24,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});const shadow=new T.Mesh(geo,mat);shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.008,z);shadow.scale.set(w,h,1);root.add(shadow)}
  if(i===0||i===4){const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0},strength:{value:i===0?.22:.16}},vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv; uniform float time; uniform float strength; void main(){vec2 p=vUv*2.-1.;float mask=exp(-dot(p,p)*3.6)*(1.-smoothstep(.55,1.,length(p)));float a=sin(13.*p.x+5.*sin(4.*p.y+time*.12));float b=sin(14.*p.y+4.*cos(5.*p.x-time*.09));float c=pow(max(0.,1.-abs(a*b)),9.);gl_FragColor=vec4(1.,.57,.12,mask*c*strength);}'});const caustic=new T.Mesh(geo,mat);caustic.rotation.x=-Math.PI/2;caustic.position.set(i===0?2.25:2.5,.014,1.3);caustic.scale.set(5.8,3.5,1);root.add(caustic);root.userData.caustic=mat}
 }return {update(index,time){roots.forEach((g,i)=>{g.visible=Math.abs(index-i)<2;if(g.userData.caustic)g.userData.caustic.uniforms.time.value=time})}}
}
// Single-pass, depth-aware cinematic finish. UI is outside the render target and stays sharp.
export function createCinemaPass(renderer){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true});target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);target.texture.colorSpace=T.LinearSRGBColorSpace;
 const uniforms={image:{value:target.texture},depth:{value:target.depthTexture},resolution:{value:new T.Vector2(1,1)},near:{value:.1},far:{value:65},focus:{value:9},aperture:{value:.65},exposure:{value:1}};
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:true,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 vUv;uniform sampler2D image,depth;uniform vec2 resolution;uniform float near,far,focus,aperture,exposure;
 float distanceAt(vec2 uv){float z=texture2D(depth,uv).r;return near*far/(far-z*(far-near));}
 void main(){
 vec2 uv=vUv,px=1./resolution;float d=distanceAt(uv);float blur=min(4.0,abs(d-focus)/max(d,1.)*5.5)*aperture;
 vec3 center=texture2D(image,uv).rgb,acc=center*4.;float w=4.;vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 off=vec2(cos(a),sin(a))*px*max(1.,blur);vec2 q=clamp(uv+off,vec2(.001),vec2(.999));float dd=distanceAt(q);float weight=exp(-abs(dd-d)/max(.6,d*.09))*min(1.,blur);vec3 c=texture2D(image,q).rgb;acc+=c*weight;w+=weight;
 vec3 h=texture2D(image,clamp(uv+vec2(cos(a),sin(a))*px*5.,vec2(.001),vec2(.999))).rgb;glow+=max(h-vec3(1.15),vec3(0.));}
 vec3 col=acc/w+glow*.014;float lum=dot(col,vec3(.2126,.7152,.0722));col=max(vec3(0.),mix(vec3(lum),col,1.10));float v=length((uv-.5)*vec2(1.,.8));col*=1.-.09*smoothstep(.30,.68,v);
 gl_FragColor=vec4(col*exposure,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const screen=new T.Scene(),camera=new T.Camera();const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;screen.add(quad);const size=new T.Vector2(),direction=new T.Vector3(),delta=new T.Vector3();
 return {resize(){renderer.getDrawingBufferSize(size);target.setSize(Math.max(1,size.x),Math.max(1,size.y));uniforms.resolution.value.copy(size)},render(scene,cam,shot,draw,reduced){cam.getWorldDirection(direction);uniforms.focus.value=Math.max(2,delta.subVectors(shot.focus,cam.position).dot(direction));uniforms.near.value=cam.near;uniforms.far.value=cam.far;uniforms.aperture.value=draw||reduced?0:.63;uniforms.exposure.value=1;renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(screen,camera)},get focus(){return uniforms.focus.value},dispose(){target.dispose();material.dispose()}}
}
