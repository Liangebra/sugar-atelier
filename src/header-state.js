// Spatial crossfade: begin before the editorial section reaches the toolbar,
// and finish when its leading edge reaches the toolbar's lower edge.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function headerState(sectionTop,headerHeight){
 const distance=Math.max(180,headerHeight*2.5),blend=smooth((headerHeight+distance+6-sectionTop)/distance);
 // Keep the labels dark on a light plate and bright on a dark plate.
 // The narrower color blend avoids prolonged low-contrast intermediate colors.
 const ink=smooth((blend-.42)/.16),edge=smooth((blend-.64)/.36);
 return {blend,ink,edge,mode:blend>=1?'editorial':blend<=0?'gallery':'transition'}
}
