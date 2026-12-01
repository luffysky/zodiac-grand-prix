import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
export async function fingerprintFrontend(dir='dist'){
 const names=(await fs.readdir(dir)).filter(n=>/^[a-zA-Z0-9_-]+\.(js|css)$/.test(n)).sort();
 const sources=new Map();
 for(const n of [...names,'index.html'])sources.set(n,await fs.readFile(path.join(dir,n),'utf8'));
 const hash=createHash('sha256');
 for(const [n,s] of sources)hash.update(n+'\0'+s+'\0');
 const id=hash.digest('hex').slice(0,16);
 const mapping=new Map(names.map(n=>[n,n.replace(/\.(js|css)$/,'-'+id+'.$1')]));
 const rewrite=s=>s.replace(/(['"])\.\/([a-zA-Z0-9_-]+\.(?:js|css))\1/g,(all,q,n)=>mapping.has(n)?q+'./'+mapping.get(n)+q:all);
 for(const n of names)await fs.writeFile(path.join(dir,mapping.get(n)),rewrite(sources.get(n)));
 let html=rewrite(sources.get('index.html')).replace('<html lang="zh-Hant">','<html lang="zh-Hant" data-build="'+id+'">').replace('3D ALPHA 0.12','3D ALPHA 0.12 · '+id.slice(0,8));
 await fs.writeFile(path.join(dir,'index.html'),html);
 await fs.writeFile(path.join(dir,'build-info.json'),JSON.stringify({build:id,entry:mapping.get('app.js')}));
 console.log('Frontend build '+id+'; '+names.length+' versioned JS/CSS files');
 return id;
}
