// World-space story beats, continuous and reversible with scroll.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function guidePose(progress,t=0,phase=0){
 const u=ease(progress),v=Math.sin(Math.PI*u);
 // The inward sweep keeps both wings inside the arch opening.
 return {x:3.95-2.55*u-2.08*v,y:3.42-1.23*u+.24*v+.085*Math.sin(t*.8+phase),z:1-18.6*u,scale:.80+.05*u,roll:.24*(1-u)-.19*v}
}
export function familyPose(t,role,arrival=1){
 const q=ease(arrival),beat=.5+.5*Math.sin(t*.72),glance=ease(beat);
 if(role==='guide')return {yaw:.14*q+.045*Math.sin(t*.7),pitch:-.025*q,tilt:-.035*q,reach:q*(.68+.11*Math.sin(t*2.3))};
 if(role==='adult')return {yaw:.15+.10*glance,pitch:.09+.085*(1-glance),tilt:-.05,reach:.22+.10*Math.sin(t*1.1)};
 if(role==='child')return {yaw:-.18-.12*glance,pitch:.10+.075*(1-glance),tilt:.08,reach:.35+.10*Math.sin(t*1.1+.5)};
 return {yaw:0,pitch:0,tilt:0,reach:0};
}
// A deliberately gentle curve at the station, safe even on narrow portrait screens.
export function portraitFrame(aspect,i,j,s){
 const xs=[1.80,2.20,2.35,-2.25,2.50],heights=[3.80,3.60,3.55,3.45,3.55],distances=[6.75,5.65,5.35,5.65,5.55],ys=[3.25,3.2,3.85,3.15,3.20];
 const mix=(a,b)=>a+(b-a)*s;
 return {x:mix(xs[i],xs[j]),aimY:mix(heights[i],heights[j]),eyeY:mix(ys[i],ys[j]),distance:Math.max(11.4,mix(distances[i],distances[j])/Math.max(.30,aspect))};
}
