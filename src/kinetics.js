// Shared animation and local art data: deterministic, reversible and bounded.
export const clamp01=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp01(x);return x*x*(3-2*x)};
export function awakeningState(p){p=clamp01(p);return {growth:ease(p/.58),volume:ease((p-.40)/.60),detail:ease((p-.55)/.40)}}
export function advance(value,target,dt,rate=4){return value+(target-value)*(1-Math.exp(-Math.max(0,dt)*rate))}
export const MEMORY_KEY='sugar-atelier.memory.v1';
export function sanitizePaths(input){if(!Array.isArray(input))return [];const out=[];for(const stroke of input.slice(0,32)){if(!Array.isArray(stroke))continue;const valid=stroke.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.hypot(...p)<=3.3);if(valid.length<2)continue;const step=Math.max(1,Math.ceil(valid.length/96));const result=valid.filter((_,i)=>i%step===0).map(p=>p.map(x=>Math.round(x*1000)/1000));if((valid.length-1)%step!==0)result.push(valid.at(-1).map(x=>Math.round(x*1000)/1000));if(result.length>=2)out.push(result)}return out}
export function loadMemory(storage){try{return sanitizePaths(JSON.parse(storage.getItem(MEMORY_KEY)||'[]'))}catch{return []}}
export function saveMemory(storage,paths){const data=sanitizePaths(paths);if(data.length){try{storage.setItem(MEMORY_KEY,JSON.stringify(data))}catch{} }return data}
