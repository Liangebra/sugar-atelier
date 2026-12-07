// Keep the initial HTML independent of a deployment-specific JavaScript URL.
import {readFile,writeFile} from 'node:fs/promises';
const path=new URL('../dist/index.html',import.meta.url),html=await readFile(path,'utf8');
const tag=html.match(/<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>\s*<\/script>/i);
if(!tag||!tag[1].endsWith('.js'))throw new Error('Missing generated module entry');
const entry=tag[1];
const output=html.replace(tag[0],'').replace(/<link\b(?=[^>]*\brel=["']modulepreload["'])[^>]*>/gi,'').replace('</body>','<script>window.sugarStart();</script></body>');
if(!output.includes('window.sugarStart();'))throw new Error('Missing startup controller');
await writeFile(new URL('../dist/boot-manifest.json',import.meta.url),JSON.stringify({entry})+'\n');
await writeFile(path,output);
console.log('Fresh release entry:',entry);
