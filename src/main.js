import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildGallery,makeForeground,stations} from './gallery.js';
import './style.css';
import {startFallback} from './fallback.js';
import {loadMemory,saveMemory} from './kinetics.js';
const $=s=>document.querySelector(s),sections=[...document.querySelectorAll('.chapter')],nav=[...document.querySelectorAll('.header nav a')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let active=0,scrollTarget=0,scrollNow=0,drawMode=false,stroke=false,engine=null,timer;
function notice(s){$('#notice').textContent=s;$('#notice').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#notice').classList.remove('show'),2100)}
function setDraw(v){drawMode=v;document.body.classList.toggle('drawing',v);$('#draw').setAttribute('aria-pressed',String(v));$('#hint').textContent=v?'在糖画盘上拖动，完成后再滚动。':'选择图案，或开启自由绘制，在糖画盘上拖动。';if(!v){stroke=false;engine?.gallery.art.end()}}
function readScroll(){
 const y=window.scrollY,offsets=sections.map(s=>s.offsetTop);let k=0;while(k<offsets.length-1&&y>=offsets[k+1])k++;
 const frac=k===offsets.length-1?0:Math.max(0,Math.min(1,(y-offsets[k])/(offsets[k+1]-offsets[k])));
 scrollTarget=k+frac;active=Math.min(4,Math.round(scrollTarget));document.body.dataset.activeChapter=String(active);
 nav.forEach((n,i)=>{if(i===active)n.setAttribute('aria-current','location');else n.removeAttribute('aria-current')});
 sections.forEach((s,i)=>{const delta=Math.abs(scrollTarget-i),v=reduced?1:Math.max(0,Math.min(1,1-delta*.84));s.style.setProperty('--visibility',String(v))});
 if(active!==2&&drawMode)setDraw(false);
 const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);document.documentElement.style.setProperty('--progress',Math.min(100,y/max*100)+'%')
}
window.addEventListener('scroll',readScroll,{passive:true});window.addEventListener('resize',readScroll);readScroll();
let failed=false;function fail(error){if(failed)return;failed=true;console.warn('Sugar Atelier: compatibility renderer',error);document.body.classList.add('no-webgl');document.body.dataset.renderMode='2d';setDraw(false);startFallback(()=>scrollTarget,reduced)}
const params=new URLSearchParams(location.search);const lite=innerWidth<=700||matchMedia('(pointer: coarse)').matches||((navigator.deviceMemory||8)<=4)||params.get('render')==='lite';
try{
 if(params.get('render')==='2d')throw new Error('Compatibility mode selected');
 const canvas=$('#world'),foregroundCanvas=$('#foreground');
 const renderer=new T.WebGLRenderer({canvas,antialias:!lite,powerPreference:lite?'low-power':'high-performance',failIfMajorPerformanceCaveat:false});renderer.setPixelRatio(Math.min(devicePixelRatio,lite?1:1.55));renderer.shadowMap.enabled=!lite;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0xfaf3ec);scene.fog=new T.Fog(0xfaf3ec,18,42);
 const camera=new T.PerspectiveCamera(48,1,.1,65);
 if(!lite){const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.035);scene.environment=env.texture;scene.environmentIntensity=.56;room.dispose();pmrem.dispose();}
 scene.add(new T.HemisphereLight(0xfff4e6,0x9d9ba9,lite?1.75:1.15));
 const sun=new T.DirectionalLight(0xffe3c8,lite?2.8:3.1);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:35});sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;scene.add(sun,sun.target);
 const fill=new T.DirectionalLight(0xe1efff,.70);scene.add(fill,fill.target);
 let seed=1;try{seed=Number(sessionStorage.getItem('sugar-atelier.visit'))||Math.floor(Math.random()*2147483646)+1;sessionStorage.setItem('sugar-atelier.visit',String(seed))}catch{}const gallery=buildGallery(scene,{seed});let memory=[];try{memory=loadMemory(window.localStorage)}catch{}gallery.setMemory(memory);document.body.dataset.memoryCount=String(memory.length);if(lite){const cache=new Map();scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=false;const original=o.material;if(!original||Array.isArray(original))return;if(!cache.has(original)){const transparent=(original.transmission||0)>.55;const simple=new T.MeshStandardMaterial({color:original.color||0xffffff,roughness:transparent?.25:Math.max(.28,original.roughness||.6),bumpMap:original.bumpMap||null,bumpScale:original.bumpMap?Math.min(.012,original.bumpScale||.012):0,metalness:transparent?.10:0,transparent,opacity:transparent?.38:1,depthWrite:!transparent,side:original.side});cache.set(original,simple)}o.material=cache.get(original)});}
 let frontRenderer=null,frontScene=null,front=null;
 if(!lite&&innerWidth>700){try{frontRenderer=new T.WebGLRenderer({canvas:foregroundCanvas,alpha:true,antialias:true,powerPreference:'low-power'});frontRenderer.setPixelRatio(Math.min(devicePixelRatio,1.25));frontRenderer.setClearColor(0,0);frontRenderer.toneMapping=T.ACESFilmicToneMapping;frontRenderer.toneMappingExposure=1.10;frontScene=new T.Scene();frontScene.add(new T.HemisphereLight(0xfff2dc,0x9c7a66,2.8));const key=new T.DirectionalLight(0xffe4bd,3.1);key.position.set(-4,7,5);frontScene.add(key);front=makeForeground(frontScene)}catch{frontRenderer=null}}
 const mobile=()=>innerWidth<=700;
 function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=mobile()?58:48;camera.updateProjectionMatrix();frontRenderer?.setSize(w,h,false)}window.addEventListener('resize',resize);resize();
 const ray=new T.Raycaster(),mouse=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3(),artOrigin=new T.Vector3();
 function getArtPoint(e){gallery.artGroup.updateWorldMatrix(true,false);artOrigin.set(0,gallery.art.y,0);gallery.artGroup.localToWorld(artOrigin);plane.constant=-artOrigin.y;mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(mouse,camera);if(!ray.ray.intersectPlane(plane,point))return null;return gallery.artGroup.worldToLocal(point.clone())}
 canvas.addEventListener('pointerdown',e=>{if(!drawMode||active!==2||Math.abs(scrollNow-2)>.12)return;const p=getArtPoint(e);if(p&&gallery.art.start(p)){stroke=true;canvas.setPointerCapture(e.pointerId)}});
 canvas.addEventListener('pointermove',e=>{if(stroke){const p=getArtPoint(e);if(p)gallery.art.move(p)}});function end(){stroke=false;gallery.art.end()}canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 $('#draw').onclick=()=>{if(!drawMode){const y=sections[2].offsetTop;window.scrollTo({top:y,behavior:'instant'});scrollTarget=scrollNow=2;}setDraw(!drawMode)};
 document.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>{setDraw(false);gallery.art.template(b.dataset.shape);notice('糖画图案已生成')});
 $('#clear').onclick=()=>gallery.art.clear();$('#save').onclick=()=>{if(gallery.art.save())notice('作品已保存');else notice('先创作一幅糖画吧')};$('#collect').onclick=()=>{const paths=gallery.art.snapshot();if(!paths.some(p=>p.length>=2)){notice('先创作一幅糖画吧');return}let data;try{data=saveMemory(window.localStorage,paths)}catch{data=paths}const n=gallery.setMemory(data);document.body.dataset.memoryCount=String(n);if(n){notice('你的糖画已进入记忆馆');$('#memory-note').hidden=false}else notice('先创作一幅糖画吧')};$('#memory-note').hidden=!memory.length;$('#awaken').onclick=()=>{gallery.dragon.excite();notice('糖画龙苏醒了')};
 let pointerX=0,pointerY=0;const touchRay=new T.Raycaster(),touchPoint=new T.Vector2();let startTouch=null;
 function hitArt(e){if(reduced||drawMode||failed||Math.abs(scrollNow-active)>.23||![1,2].includes(active)||e.target.closest?.('button,a,nav'))return;touchPoint.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);touchRay.setFromCamera(touchPoint,camera);const hits=touchRay.intersectObjects(gallery.objects[active].children,true);const hit=hits[0];if(hit){if(active===1)gallery.touchFlower(hit);else gallery.touchSugar(hit)}}
 window.addEventListener('pointerdown',e=>{if(e.button!==0)return;startTouch={x:e.clientX,y:e.clientY,id:e.pointerId};if(e.pointerType==='mouse')hitArt(e)},{passive:true});
 window.addEventListener('pointerup',e=>{if(startTouch?.id===e.pointerId&&e.pointerType!=='mouse'&&Math.hypot(e.clientX-startTouch.x,e.clientY-startTouch.y)<9)hitArt(e);startTouch=null},{passive:true});window.addEventListener('pointercancel',()=>{startTouch=null},{passive:true});
 window.addEventListener('pointermove',e=>{pointerX=(e.clientX/innerWidth-.5);pointerY=(e.clientY/innerHeight-.5);if(e.pointerType==='mouse'&&e.buttons===1)hitArt(e)},{passive:true});
 $('#touch-clay').onclick=()=>{gallery.pressFlower();notice('黏土花轻轻回弹')};$('#pluck-sugar').onclick=()=>{gallery.pluckSugar();notice('糖丝轻轻摇曳')};if(reduced){$('#touch-clay').hidden=true;$('#pluck-sugar').hidden=true}
 const clock=new T.Clock(),palette=[0xfaf3ec,0xeef3e9,0xf9eae4,0xe5f0f6,0xf9eee5].map(v=>new T.Color(v)),color=new T.Color();
 const camPositions=[[-.9,2.65,8.6],[-.75,2.95,8.8],[-.55,3.25,7.8],[.65,2.70,8.8],[-.65,2.8,8.0]];
 const aims=[[.48,2.05,-.5],[.38,2.05,-.5],[.48,1.98,-.4],[-.38,2.0,-.5],[.40,2.05,-.4]];
 const lerp=(a,b,x)=>a+(b-a)*x;
 function frame(){if(failed)return;try{
  const dt=Math.min(clock.getDelta(),.05),t=reduced?0:clock.elapsedTime;scrollNow+= (scrollTarget-scrollNow)*(reduced||drawMode?1:Math.min(1,dt*7.5));
  const i=Math.min(4,Math.floor(scrollNow)),j=Math.min(4,i+1),f=scrollNow-i,s=f*f*(3-2*f),z=lerp(stations[i],stations[j],f);
  const a=camPositions[i],b=camPositions[j],c=aims[i],d=aims[j],isMobile=mobile();
  let x=lerp(a[0],b[0],s),y=lerp(a[1],b[1],s),cz=z+lerp(a[2],b[2],s),tx=lerp(c[0],d[0],s),ty=lerp(c[1],d[1],s),tz=z+lerp(c[2],d[2],s);
  if(isMobile){const focal=[2.2,2.2,2.35,-2.25,2.5];const fx=lerp(focal[i],focal[j],s);x=fx;y=lerp(3.0,3.6,i===2?1:0);cz=z+Math.max(12.3,5.9/camera.aspect);tx=fx;ty=3.95;tz=z-.2}
  const parallax=reduced||drawMode?0:1;camera.position.set(x+pointerX*.35*parallax,y+pointerY*.18*parallax,cz);camera.lookAt(tx+pointerX*.12*parallax,ty,tz);
  color.copy(palette[i]).lerp(palette[j],s);scene.background.copy(color);scene.fog.color.copy(color);
  sun.position.set(-5,7,z+3);sun.target.position.set(1,0,z);fill.position.set(6,4,z-4);fill.target.position.set(0,1,z);
  gallery.update(Math.round(scrollNow),t,dt,scrollNow,reduced,reduced?0:pointerX);renderer.render(scene,camera);canvas.dataset.awakening=gallery.dragon.root.userData.awakening.toFixed(3);canvas.dataset.growth=gallery.dragon.root.userData.growth.toFixed(3);canvas.dataset.clay=gallery.contactDepth.toFixed(3);canvas.dataset.sugar=gallery.flowImpulse.toFixed(3);canvas.dataset.memoryReveal=gallery.memoryReveal.toFixed(3);
  if(frontRenderer&&front){front.update(t,scrollNow,!isMobile&&!reduced&&!drawMode);frontRenderer.render(frontScene,camera)}
  canvas.dataset.rendered='true';canvas.dataset.station=String(Math.round(scrollNow));document.body.dataset.renderMode=lite?'lite':'full';requestAnimationFrame(frame)
 }catch(error){fail(error)}}
 engine={gallery};frame();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL context lost'))});
}catch(error){fail(error)}
