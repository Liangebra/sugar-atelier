// Adapted from Vimo's antigravity particle field: sparse dust forms a luminous
// ring near the pointer, then returns gently to its original positions.
export function startBrandParticles(){
 const host=document.querySelector('.brand-editorial'),canvas=document.querySelector('#brand-particles');if(!host||!canvas)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const hues=[23,30,36,43,46,91,195];let w=1,h=1,particles=[],mouse={x:0,y:0,on:false},time=0,raf=0,last=0,acc=0,visible=false;
 const random=(a,b)=>a+Math.random()*(b-a);
 function resize(){const box=canvas.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);const dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);const count=Math.min(340,Math.max(120,Math.round(w*h/2900)));particles=Array.from({length:count},()=>{const x=random(0,w),y=random(0,h);return {x,y,hx:x,hy:y,vx:0,vy:0,hue:hues[Math.floor(Math.random()*hues.length)],size:random(.65,1.65),alpha:random(.10,.25),angle:random(0,Math.PI*2),phase:random(0,Math.PI*2),glow:0}});draw()}
 function step(){time++;const influence=Math.min(300,w*.56),radius=Math.min(106,w*.23);
  for(const p of particles){const dist=Math.hypot(mouse.x-p.x,mouse.y-p.y);
   if(mouse.on&&dist<influence){p.glow=Math.min(1,p.glow+.08);p.angle+=.03*(1+1.6*(1-dist/influence));p.vx+=(mouse.x+Math.cos(p.angle)*radius-p.x)*.075;p.vy+=(mouse.y+Math.sin(p.angle)*radius-p.y)*.075}
   else{p.glow=Math.max(0,p.glow-.04);p.vx+=(p.hx-p.x)*.02+Math.sin(time*.03+p.phase)*.012;p.vy+=(p.hy-p.y)*.02+Math.cos(time*.021+p.phase)*.012}
   p.vx*=.9;p.vy*=.9;const speed=Math.hypot(p.vx,p.vy);if(speed>3.4){p.vx*=3.4/speed;p.vy*=3.4/speed}p.x=Math.max(2,Math.min(w-2,p.x+p.vx));p.y=Math.max(2,Math.min(h-2,p.y+p.vy));
  }
 }
 function draw(){ctx.clearRect(0,0,w,h);let glow=0;for(const p of particles){glow+=p.glow;ctx.globalAlpha=Math.min(.85,p.alpha*(.85+.15*Math.sin(time*.035+p.phase))*(1+p.glow*2.6));ctx.fillStyle='hsl('+p.hue+' 66% 48%)';ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1+p.glow*.35),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;canvas.dataset.glow=glow.toFixed(2);canvas.dataset.particles=String(particles.length)}
 function loop(now){raf=0;if(!visible||document.hidden||reduced)return;const elapsed=last?Math.min(50,now-last):16.7;last=now;acc+=elapsed;let steps=0;while(acc>=16.667&&steps<3){step();acc-=16.667;steps++}if(steps)draw();raf=requestAnimationFrame(loop)}
 function sync(){const rect=host.getBoundingClientRect();visible=rect.bottom>0&&rect.top<innerHeight;canvas.dataset.active=String(visible);if(!visible||document.hidden){mouse.on=false;if(raf)cancelAnimationFrame(raf);raf=0;last=acc=0}else if(!raf&&!reduced){raf=requestAnimationFrame(loop)}}
 function pointer(e){const r=canvas.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;mouse.on=visible&&mouse.x>=0&&mouse.x<=w&&mouse.y>=0&&mouse.y<=h}
 window.addEventListener('pointermove',pointer,{passive:true});window.addEventListener('pointerdown',pointer,{passive:true});window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')mouse.on=false},{passive:true});window.addEventListener('pointercancel',()=>{mouse.on=false},{passive:true});window.addEventListener('pointerout',e=>{if(!e.relatedTarget)mouse.on=false},{passive:true});window.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',()=>{resize();sync()},{passive:true});document.addEventListener('visibilitychange',sync);
 resize();sync();
}
