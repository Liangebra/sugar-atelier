import {readFile,writeFile,readdir,copyFile} from 'node:fs/promises';
import {bakeSculptPack} from './bake-sculpt.mjs';
const dist=new URL('../dist/',import.meta.url),path=new URL('index.html',dist),html=await readFile(path,'utf8');
const tag=html.match(/<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>\s*<\/script>/i);
if(!tag||!tag[1].endsWith('.js'))throw Error('Missing generated module entry');
const assets=await readdir(new URL('assets/',dist));if(assets.filter(x=>x.endsWith('.js')).length!==1)throw Error('Startup must contain exactly one JS bundle');
const stable='./assets/gallery.js',version=tag[1].split('/').pop().replace(/\.js$/,'');
await copyFile(new URL(tag[1],dist),new URL(stable,dist));
let output=html.replace(tag[0],'').replace(/<link\b(?=[^>]*\brel=["']modulepreload["'])[^>]*>/gi,'');
const styles=[...output.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi)];
if(!styles.length)throw Error('Missing generated CSS');
for(const style of styles){const css=await readFile(new URL(style[1],dist),'utf8');if(/url\s*\(/i.test(css))throw Error('Inline startup CSS must not require external URL resolution');output=output.replace(style[0],()=>'<style data-gallery-style>'+css.replace(/<\/style/gi,'<\\/style')+'</style>')}
const entry=stable+'?v='+encodeURIComponent(version);
const pack=await bakeSculptPack(dist);
output=output.replace('</body>','<script>window.sugarStart('+JSON.stringify(entry)+');(function(){var c=new AbortController(),timer=setTimeout(function(){c.abort()},12000);window.sugarSculptFetch=fetch('+JSON.stringify(pack)+',{signal:c.signal,priority:"low"}).then(function(r){if(!r.ok)throw Error("Sculpt HTTP "+r.status);return r.arrayBuffer()}).catch(function(){return null}).finally(function(){clearTimeout(timer)})})();</script></body>');
// Older cached HTML still has a compatible manifest; current HTML never needs it.
await writeFile(new URL('boot-manifest.json',dist),JSON.stringify({entry})+'\n');
await writeFile(path,output);
console.log('Single self-hosted startup bundle:',entry,'; inline CSS:',styles.length);
