import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildGallery,makeForeground,stations} from './gallery.js';
import './style.css';
import {headerState,headerPalette} from './header-state.js';
import {startBrandParticles} from './brand-particles.js';
import {loadSculptPack} from './sculpt-pack.js';
import {loadMemory,saveMemory} from './kinetics.js';
import {sampleShot,createLighting,installGroundLight,createCinemaPass,titleVisibility} from './cinematography.js';
window.sugarBootPhase?.('scene');const startup=performance.now();
const $=s=>document.querySelector(s),sections=[...document.querySelectorAll('.chapter')],nav=[...document.querySelectorAll('.header nav a')];
const header=$('.header'),editorial=$('#offerings');let lastHeaderBlend=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let active=0,scrollTarget=0,scrollNow=0,drawMode=false,stroke=false,engine=null,timer;
function notice(s){$('#notice').textContent=s;$('#notice').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#notice').classList.remove('show'),2100)}
function setDraw(v){drawMode=v;document.body.classList.toggle('drawing',v);$('#draw').setAttribute('aria-pressed',String(v));$('#hint').textContent=v?'在糖画盘上拖动，完成后再滚动。':'选择图案，或开启自由绘制，在糖画盘上拖动。';if(!v){stroke=false;engine?.gallery.art.end()}}
function readScroll(){
 const y=window.scrollY,offsets=sections.map(s=>s.offsetTop);let k=0;while(k<offsets.length-1&&y>=offsets[k+1])k++;
 const frac=k===offsets.length-1?0:Math.max(0,Math.min(1,(y-offsets[k])/(offsets[k+1]-offsets[k])));
 scrollTarget=k+frac;active=Math.min(4,Math.round(scrollTarget));document.body.dataset.activeChapter=String(active);
 const hs=headerState(editorial.getBoundingClientRect().top,header.offsetHeight);
 if(hs.blend!==lastHeaderBlend){lastHeaderBlend=hs.blend;
  const palette=headerPalette(hs);
  header.style.setProperty('--header-blend',hs.blend.toFixed(4));
  header.style.setProperty('--header-edge',hs.edge.toFixed(4));
  header.style.setProperty('--nav-ink',palette.ink);
  header.style.setProperty('--nav-highlight',palette.highlight);
  header.style.setProperty('--nav-button',palette.button);
  header.style.setProperty('--nav-button-text',palette.buttonText);
  header.style.setProperty('--nav-button-hover',palette.buttonHover);
 }
 document.body.dataset.headerMode=hs.mode;
 nav.forEach((n,i)=>{if(hs.mode!=='editorial'&&i===active)n.setAttribute('aria-current','location');else n.removeAttribute('aria-current')});
 sections.forEach((s,i)=>{const v=titleVisibility(scrollTarget,i,reduced);s.style.setProperty('--visibility',String(v));s.style.setProperty('--caption-reveal',String(reduced?1:Math.pow(v,1.55)));s.style.setProperty('--detail-reveal',String(reduced?1:Math.pow(v,2.25)))});
 if(active!==2&&drawMode)setDraw(false);
 const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);document.documentElement.style.setProperty('--progress',Math.min(100,y/max*100)+'%')
}
window.addEventListener('scroll',readScroll,{passive:true});window.addEventListener('resize',readScroll);readScroll();
let failed=false,firstFrame=false;function fail(error){if(failed)return;failed=true;console.error('Sugar Atelier 3D:',error);clearTimeout(window.sugarBootTimer);document.body.dataset.renderMode='error';setDraw(false);const reason=/context lost/i.test(String(error))?'context-lost':/webgl|context/i.test(String(error))?'webgl':'scene';const message=reason==='webgl'?'无法建立 WebGL 2 渲染环境，请重新加载或检查浏览器硬件加速。':reason==='context-lost'?'三维渲染环境已中断，请重新加载。':'三维场景初始化失败，请重新加载。';window.sugarBootError?.(message,reason)}
function openGallery(){if(firstFrame||failed)return;firstFrame=true;window.sugarBootReady?.();delete document.body.dataset.bootReason;clearTimeout(window.sugarBootTimer);const opening=$('#opening');$('#opening-retry').hidden=true;document.body.dataset.boot='ready';setTimeout(()=>{if(document.body.dataset.boot==='ready')opening.hidden=true},reduced?0:500)}
async function start(){try{
 const pack=loadSculptPack(window.sugarSculptFetch).then(ok=>{document.body.dataset.sculptPack=ok?'loaded':'unavailable';return ok});
 // Optional exact meshes never block startup by more than a short grace period.
 const baked=await Promise.race([pack,new Promise(resolve=>setTimeout(()=>resolve(false),450))]);document.body.dataset.sculptSource=baked?'baked':'procedural';
 const canvas=$('#world'),foregroundCanvas=$('#foreground');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:new URL(location.href).searchParams.has('_bootTry')?'default':'high-performance',failIfMajorPerformanceCaveat:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.40,Math.sqrt(2100000/Math.max(1,innerWidth*innerHeight))));renderer.transmissionResolutionScale=.75;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.88;renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0xfaf3ec);scene.fog=new T.Fog(0xfaf3ec,18,42);
 const camera=new T.PerspectiveCamera(48,1,.1,65);
 {const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.035);scene.environment=env.texture;scene.environmentIntensity=.64;room.dispose();pmrem.dispose();}
 const lighting=createLighting(scene,false);
 let seed=1;try{seed=Number(sessionStorage.getItem('sugar-atelier.visit'))||Math.floor(Math.random()*2147483646)+1;sessionStorage.setItem('sugar-atelier.visit',String(seed))}catch{}const gallery=buildGallery(scene,{seed});document.body.dataset.geometryMs=String(Math.round(performance.now()-startup));let memory=[];try{memory=loadMemory(window.localStorage)}catch{}gallery.setMemory(memory);document.body.dataset.memoryCount=String(memory.length);
 const groundLight=installGroundLight(scene,stations,false);
 let frontRenderer=null,frontScene=null,front=null;
 // Allocate the optional foreground context only after the main scene has rendered.
 let frontAttempted=false;
 function initForeground(){
  if(frontAttempted||innerWidth<=700||reduced)return;frontAttempted=true;
  try{frontRenderer=new T.WebGLRenderer({canvas:foregroundCanvas,alpha:true,antialias:true,powerPreference:'default'});frontRenderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));frontRenderer.setClearColor(0,0);frontRenderer.toneMapping=T.NeutralToneMapping;frontRenderer.toneMappingExposure=.88;frontScene=new T.Scene();frontScene.add(new T.HemisphereLight(0xfff2dc,0x9c7a66,2.8));const key=new T.DirectionalLight(0xffe4bd,3.1);key.position.set(-4,7,5);frontScene.add(key);front=makeForeground(frontScene);frontRenderer.setSize(innerWidth,innerHeight,false)}
  catch(error){console.warn('Optional foreground unavailable:',error);frontRenderer?.dispose();frontRenderer=null;front=null;foregroundCanvas.hidden=true}
 }
 foregroundCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();frontRenderer=null;front=null;foregroundCanvas.hidden=true});

 const mobile=()=>innerWidth<=700;let cinema=null,cinemaAttempted=false,readyAt=0,frameCount=0;
 function initCinema(){if(cinemaAttempted||!firstFrame||frameCount<3||performance.now()-readyAt<700)return;cinemaAttempted=true;if(renderer.extensions.has('EXT_color_buffer_float')){try{cinema=createCinemaPass(renderer);cinema.resize()}catch{cinema=null}}}
 function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=mobile()?58:48;camera.updateProjectionMatrix();frontRenderer?.setSize(w,h,false);cinema?.resize()}window.addEventListener('resize',resize);resize();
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
 const clock=new T.Clock(),shot={};let warmScheduled=false,particlesStarted=false;
 function warmNext(){if(warmScheduled||!firstFrame||document.hidden||gallery.builtStations.includes(Math.min(4,Math.floor(scrollTarget)+1)))return;warmScheduled=true;const run=()=>{warmScheduled=false;if(failed||document.hidden)return;const next=Math.min(4,Math.floor(scrollTarget)+1);if(!gallery.builtStations.includes(next))gallery.ensure(next)};if('requestIdleCallback' in window)window.requestIdleCallback(run,{timeout:1800});else setTimeout(run,160)}
 function frame(){if(failed)return;try{
  const elapsed=clock.getDelta(),dt=Math.min(elapsed,.05),t=reduced?0:clock.elapsedTime;const editorialOnly=firstFrame&&$('#offerings').getBoundingClientRect().top<=0;canvas.dataset.paused=String(editorialOnly);if(firstFrame&&!particlesStarted&&(editorialOnly||performance.now()-readyAt>700)){particlesStarted=true;startBrandParticles()}if(editorialOnly){requestAnimationFrame(frame);return;}if(firstFrame){frameCount++;if(performance.now()-readyAt>1200)warmNext();initCinema()}scrollNow+= (scrollTarget-scrollNow)*(reduced||drawMode?1:1-Math.exp(-Math.min(elapsed,.75)*7.5));
  const isMobile=mobile();sampleShot(scrollNow,camera.aspect,isMobile,drawMode,reduced,pointerX,pointerY,shot);
  camera.position.copy(shot.eye);camera.lookAt(shot.aim);if(Math.abs(camera.fov-shot.fov)>.01){camera.fov=shot.fov;camera.updateProjectionMatrix()}
  scene.background.copy(shot.background);scene.fog.color.copy(shot.background);renderer.toneMappingExposure=shot.exposure;lighting.update(shot);groundLight.update(Math.round(scrollNow),t);
  gallery.update(Math.round(scrollNow),t,dt,scrollNow,reduced,reduced?0:pointerX,shot.narrative);
  if(cinema){try{cinema.render(scene,camera,shot,drawMode,reduced)}catch(error){renderer.setRenderTarget(null);cinema.dispose();cinema=null;renderer.render(scene,camera)}}else renderer.render(scene,camera);
  canvas.dataset.narrative=shot.narrative.toFixed(3);canvas.dataset.settled=String(Math.abs(scrollNow-scrollTarget)<.025);canvas.dataset.cinema=cinema?'depth':'direct';canvas.dataset.focus=(cinema?.focus||camera.position.distanceTo(shot.focus)).toFixed(2);canvas.dataset.fov=camera.fov.toFixed(2);canvas.dataset.awakening=gallery.dragonState.awakening.toFixed(3);canvas.dataset.growth=gallery.dragonState.growth.toFixed(3);canvas.dataset.dragonGpu=String(!!gallery.dragonState.gpuTube);canvas.dataset.builtStations=gallery.builtStations.join(',');canvas.dataset.clay=gallery.contactDepth.toFixed(3);canvas.dataset.sugar=gallery.flowImpulse.toFixed(3);canvas.dataset.sugarPulses=String(gallery.flowPulses);canvas.dataset.memoryReveal=gallery.memoryReveal.toFixed(3);
  if(firstFrame&&!editorialOnly&&performance.now()-readyAt>1200)initForeground();if(frontRenderer&&front){try{front.update(t,scrollNow,!isMobile&&!reduced&&!drawMode,camera.position.z);frontRenderer.render(frontScene,camera)}catch(error){console.warn('Optional foreground render:',error);frontRenderer.dispose();frontRenderer=null;front=null;foregroundCanvas.hidden=true}}
  canvas.dataset.rendered='true';canvas.dataset.station=String(Math.round(scrollNow));document.body.dataset.renderMode='full';if(!firstFrame){renderer.getContext().flush();document.body.dataset.firstFrameMs=String(Math.round(performance.now()-startup));document.body.dataset.firstFrameStations=gallery.builtStations.join(',');readyAt=performance.now();requestAnimationFrame(openGallery)}requestAnimationFrame(frame)
 }catch(error){fail(error)}}
 engine={gallery};window.sugarBootPhase?.('render');if(window.sugarStartAtHome)window.scrollTo({top:0,behavior:'instant'});readScroll();scrollNow=scrollTarget;frame();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL context lost'))});
}catch(error){fail(error)}}
start();
