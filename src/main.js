import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {addSugarPhysics} from './physics.js';
import {enrichWorlds} from './motion.js';
import './style.css';
import { buildWorlds, createDrawing } from './worlds.js';
const $=s=>document.querySelector(s);
const chapters=[
 {slug:'drop',name:'品牌首页',label:'一滴糖',title:'把想象，\n画成甜的。',en:'Make imagination sweet.',desc:'智绘糖艺，连接非遗糖画、AI 创意与亲子陪伴。让一条糖线成为孩子探索传统文化的起点。',cta:'探索糖画艺术',bg:0xeee7d8,hint:'拖动观察 · 点击糖滴'},
 {slug:'garden',name:'非遗文化',label:'想象原野',title:'一条糖线，\n无限想象。',en:'The art of sugar.',desc:'糖画以糖为墨、以勺为笔。传统手艺的线条，在新的创作语言中延续。',cta:'走进糖画工坊',bg:0xe7e9df,hint:'拖动观察 · 点击糖画蝴蝶'},
 {slug:'atelier',name:'亲子工坊',label:'糖画工坊',title:'一起动手，\n一起创造。',en:'Create together.',desc:'从一幅简单的图案开始，用指尖绘制自己的糖画，感受手工创作的乐趣。',cta:'探索数字糖画',bg:0xeee4db,hint:'选取图案或自由绘制 · 拖动糖珠'},
 {slug:'awakening',name:'数字创意',label:'糖画苏醒',title:'让糖画，\n活过来。',en:'The art awakens.',desc:'线条跃出画盘，成为一段会动的故事。用数字表达延伸传统艺术的生命力。',cta:'发现更多体验',bg:0xe2e9e5,hint:'拖动观察 · 点击糖画龙'},
 {slug:'memories',name:'体验合作',label:'甜蜜记忆',title:'一起，\n慢慢长大。',en:'Made of memories.',desc:'从亲子手作到学校研学、主题活动与企业家庭日，让非遗走进生活，让陪伴成为一件值得记住的小事。',cta:'了解品牌服务',bg:0xeee7d9,hint:'拖动观察 · 点击记忆球'}];
let index=0,engine=null, drawing=false,toastTimer, lastWheel=0;
const nav=$('#chapters');
function notice(s){$('#notice').textContent=s;$('#notice').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#notice').classList.remove('show'),2300)}
function go(n,hash=true){index=Math.max(0,Math.min(chapters.length-1,n));const c=chapters[index];document.body.dataset.chapter=index;$('#chapter').textContent='0'+(index+1)+' / 0'+chapters.length+' — '+c.label;$('#plate-number').textContent='0'+(index+1);$('#plate-label').textContent=c.label;$('#hint').textContent=c.hint;$('#heading').textContent=c.title;$('#sub').textContent=c.en;$('#description').textContent=c.desc;$('#primary').textContent=c.cta;$('#studio').hidden=index!==2||!engine;$('#prev').disabled=index===0;$('#next').disabled=index===chapters.length-1;nav.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===index);if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});drawing=false;document.body.dataset.drawing='false';$('#draw').setAttribute('aria-pressed','false');engine?.endStroke();engine?.go(index);if(hash)history.replaceState(null,'','#'+c.slug)}
chapters.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c.name;b.setAttribute('aria-label',c.name);b.onclick=()=>go(i);nav.append(b)});
$('#primary').onclick=()=>{if(index===4)$('#services').scrollIntoView({block:'start'});else go(index+1)};document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{go(Number(b.dataset.jump));$('#experience').scrollIntoView({block:'start'})});$('#prev').onclick=()=>go(index-1);$('#next').onclick=()=>go(index+1);document.querySelectorAll('.brand').forEach(a=>a.onclick=e=>{e.preventDefault();go(0);window.scrollTo({top:0})});
window.addEventListener('hashchange',()=>{const i=chapters.findIndex(c=>'#'+c.slug===location.hash);if(i>=0)go(i,false)});
window.addEventListener('keydown',e=>{if(e.target.closest('button,a,input'))return;if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();go(index+1)}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(index-1)}});

let audio=null;$('#sound').onclick=async()=>{try{if(audio){audio.ctx.close();audio=null;$('#sound').textContent='声音 OFF';$('#sound').setAttribute('aria-pressed','false');return}const C=window.AudioContext||window.webkitAudioContext;const ctx=new C();await ctx.resume();const gain=ctx.createGain();gain.gain.value=.025;gain.connect(ctx.destination);[130.81,196,261.63].forEach((f,i)=>{const o=ctx.createOscillator();o.type='sine';o.frequency.value=f;const g=ctx.createGain();g.gain.value=.16/(i+1);o.connect(g);g.connect(gain);o.start()});audio={ctx};$('#sound').textContent='声音 ON';$('#sound').setAttribute('aria-pressed','true')}catch{notice('当前浏览器不支持声音')}}; 
try{
const canvas=$('#world'), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.14}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.15;ground.receiveShadow=true;scene.add(ground);const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.8;room.dispose();pmrem.dispose();scene.background=new T.Color(chapters[0].bg);scene.fog=new T.Fog(chapters[0].bg,25,56);const camera=new T.PerspectiveCamera(40,1,.1,90);const hemi=new T.HemisphereLight(0xfff3dd,0xb69c9b,2.2);scene.add(hemi);const sun=new T.DirectionalLight(0xffe0ba,3.1);sun.position.set(-5,10,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:35});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun,sun.target);const fill=new T.DirectionalLight(0xfff4e8,1.5);fill.position.set(7,3,-5);scene.add(fill);
const worlds=buildWorlds(scene), physics=addSugarPhysics(worlds), choreography=enrichWorlds(worlds), art=createDrawing(worlds[2].group);let current=0,previous=-1,phase=1,angle=0,goalAngle=0,tilt=0,goalTilt=0,portalFlight=false;let cameraY=5.8,cameraDistance=12.0;const pointer=new T.Vector2(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-art.y),pt=new T.Vector3();let down=null,stroke=false,grabbed=false;const dragPlane=new T.Plane(),dragNormal=new T.Vector3(),dragPoint=new T.Vector3();const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const color=new T.Color();const clock=new T.Clock();
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=42;camera.updateProjectionMatrix()}window.addEventListener('resize',resize);const ro=new ResizeObserver(resize);ro.observe(canvas.parentElement);resize();
function localPoint(e){const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(plane,pt))return null;return pt.clone()}
function targetAt(e){localPoint(e);const hits=ray.intersectObjects(worlds[current].targets,true);if(!hits.length)return null;let obj=hits[0].object;while(obj&&!obj.userData.action)obj=obj.parent;return obj}function pick(e){if(phase<.96)return;let obj=targetAt(e);if(obj?.userData.action){obj.userData.pulse=1;obj.userData.kick?.();obj.userData.activate?.();if(obj.userData.physics)return;const a=obj.userData.action;if(a==='enter')go(1);else if(a==='workshop')go(2);else if(a==='awakening')go(3);else if(a==='memories')go(4);else notice(a)}}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;down={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);if(current===2&&drawing){const p=localPoint(e);stroke=!!p&&phase===1&&art.start(p);}else if(!reduced&&phase===1){const obj=targetAt(e);if(obj?.userData.physics){camera.getWorldDirection(dragNormal);dragPlane.setFromNormalAndCoplanarPoint(dragNormal,obj.getWorldPosition(dragPoint));grabbed=physics[current].grab(obj,obj.position);canvas.style.cursor='grabbing';}}});
canvas.addEventListener('pointermove',e=>{if(grabbed){localPoint(e);if(ray.ray.intersectPlane(dragPlane,dragPoint))physics[current].move(worlds[current].group.worldToLocal(dragPoint.clone()));return}if(stroke){const p=localPoint(e);if(p)art.move(p);return}if(down&&!drawing){goalAngle=Math.max(-.75,Math.min(.75,goalAngle+e.movementX*.006));goalTilt=Math.max(-.25,Math.min(.25,goalTilt+e.movementY*.004))}else if(!down&&!reduced){const r=canvas.getBoundingClientRect();goalAngle=((e.clientX-r.left)/r.width-.5)*.15;goalTilt=((e.clientY-r.top)/r.height-.5)*.10}});
function end(e){if(grabbed){physics[current].release();grabbed=false;canvas.style.cursor='';if(down&&e.type==='pointerup'&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<9)pick(e)}else if(stroke){art.end();stroke=false}else if(down&&e.type==='pointerup'&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<9&&!drawing)pick(e);down=null}
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
engine={go(i){if(i===current)return;physics[current].release();grabbed=false;down=null;canvas.style.cursor='';previous=current;portalFlight=previous===0&&i===1;current=i;phase=0;goalAngle=goalTilt=0;worlds[current].group.visible=true;worlds[current].group.scale.setScalar(.8)},endStroke(){stroke=false;art.end();physics[current].release();grabbed=false;down=null;canvas.style.cursor=''},art};
function frame(){
 const dt=Math.min(clock.getDelta(),.05),time=clock.elapsedTime,animTime=reduced?0:time;
 phase=Math.min(1,phase+dt*(reduced?20:portalFlight?.90:1.35));
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const ease=smooth(phase),enter=smooth((phase-.18)/.82),leave=smooth(phase/.73);
 worlds.forEach((w,i)=>{
  const active=i===current,leaving=i===previous&&phase<1;w.group.visible=active||leaving;
  if(active){w.group.scale.setScalar(.24+.76*enter);w.group.position.set((1-enter)*1.6,0,-(1-enter)*7)}
  else if(leaving){const s=portalFlight?1+leave*.45:1-leave*.50;w.group.scale.setScalar(s);w.group.position.set(-leave*(portalFlight?1.2:3),-leave*.4,portalFlight?leave*4:-leave*3);if(leave>.98)w.group.visible=false}
  else{w.group.position.set(0,0,0);w.group.scale.setScalar(1)}
  if(w.group.visible){w.update(animTime,dt);physics[i].update(time,dt,reduced);choreography.update(i,animTime,dt)}
 });
 if(phase===1){previous=-1;portalFlight=false}
 angle+=(goalAngle-angle)*Math.min(1,dt*5);tilt+=(goalTilt-tilt)*Math.min(1,dt*5);
 const mobile=camera.aspect<.9,baseDist=Math.max(mobile?13.8:11.7,7.4/Math.max(.38,camera.aspect)),centerX=0,targetY=current===2?.55:1.3;
 const baseY=current===2?8.1:current===3?2.9:3.5;
 cameraY+=(baseY-cameraY)*Math.min(1,dt*4);cameraDistance+=(baseDist-cameraDistance)*Math.min(1,dt*4);
 const fly=portalFlight&&!reduced?Math.sin(Math.PI*phase)*1.7:0,dist=cameraDistance-fly;
 camera.position.set(Math.sin(angle)*dist+centerX,cameraY+tilt*3+targetY,Math.cos(angle)*dist);
 camera.lookAt(centerX,targetY+fly*.13,0);
 color.set(chapters[current].bg);scene.background.lerp(color,Math.min(1,dt*2.3));scene.fog.color.copy(scene.background);
 document.documentElement.style.setProperty('--journey',String(ease));
 renderer.render(scene,camera);if(!canvas.dataset.rendered)canvas.dataset.rendered='true';requestAnimationFrame(frame);
}
worlds.forEach((w,i)=>w.group.visible=i===0);frame();
document.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>{art.template(b.dataset.shape);drawing=false;document.body.dataset.drawing='false';$('#draw').setAttribute('aria-pressed','false');notice('糖画图案已生成')});
$('#draw').onclick=()=>{drawing=!drawing;document.body.dataset.drawing=String(drawing);$('#draw').setAttribute('aria-pressed',String(drawing));notice(drawing?'在圆形糖画盘上拖动绘制':'已退出绘制')};
$('#clear').onclick=()=>art.clear();$('#save').onclick=()=>{if(!art.save())notice('先创作一幅糖画吧');else notice('作品已导出为 SVG')};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notice('三维渲染已中断，请刷新页面')});
}catch(e){console.error(e);$('#fallback').hidden=false}
const start=chapters.findIndex(c=>'#'+c.slug===location.hash);go(Math.max(0,start),false);