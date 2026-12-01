import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';
import {SCHEMA,slotId,validateCatalog} from './catalog.js';import {modelInfo} from './asset-pack.js';
const digest=b=>createHash('sha256').update(b).digest('hex');
export async function publishCatalog(models,{out='dist',source='published-assets'}={}){
 const selected=new Map();
 for(const m of models){let id=m.id,characterId=slotId(id),b=await fs.readFile(path.join(out,'assets/models',m.file));selected.set(id,{b,id,characterId,assetId:characterId,version:1,status:'prototype',source:'SnowRealm Games 程序化骨架原型',license:'SnowRealm 自製技術原型，非正式美術驗收'})}
 let manifest=null;try{manifest=JSON.parse(await fs.readFile(path.join(source,'manifest.json'),'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 if(manifest){if(manifest.schema!=='snowrealm.asset-manifest/1'||manifest.release!==true||!Array.isArray(manifest.assets))throw Error('Invalid approved release manifest');
  const root=await fs.realpath(source),approved=new Map();
  for(const a of manifest.assets){let match=/^SR-Z(0[1-9]|1[0-2])(?:-[A-Z0-9_-]{1,48})?$/.exec(String(a.assetId));if(!match||a.kind!=='model'||a.type!=='character'||!['SnowRealm 共用','生肖狂飆'].includes(a.project))continue;const id=+match[1]-1;
   if(a.status!=='approved'||!['rights','visual','runtime','owner'].every(k=>a.review?.[k]===true)||typeof a.source!=='string'||!a.source.trim()||typeof a.license!=='string'||!a.license.trim()||a.license==='待審核'||!Number.isSafeInteger(a.version)||a.version<1||typeof a.path!=='string'||!a.path.startsWith('assets/'+a.assetId+'/v'+a.version+'/')||!/^assets\/SR-Z\d{2}(?:-[A-Z0-9_-]+)?\/v\d+\/[A-Za-z0-9._-]+\.glb$/.test(a.path))throw Error('Unapproved or invalid character '+a.assetId);
   const file=await fs.realpath(path.join(root,a.path));if(!file.startsWith(root+path.sep))throw Error('Release path escapes source');
   const b=await fs.readFile(file);if(b.length!==a.bytes||digest(b)!==a.sha256)throw Error('Release digest mismatch '+a.assetId);modelInfo(b,id);
   const prev=approved.get(id);if(prev&&prev.version===a.version&&(prev.hash!==a.sha256||prev.assetId!==a.assetId))throw Error('Ambiguous active release '+a.assetId);
   if(!prev||a.version>prev.version)approved.set(id,{b,id,characterId:slotId(id),assetId:a.assetId,version:a.version,status:'approved',source:a.source,license:a.license,hash:a.sha256})
  }for(const [id,v] of approved)selected.set(id,v);
 }
 const chars=[];for(const v of [...selected.values()].sort((a,b)=>a.id-b.id)){const info=modelInfo(v.b,v.id),hash=digest(v.b),rel='assets/modules/'+v.characterId+'/v'+v.version+'/'+hash+'.glb';await fs.mkdir(path.dirname(path.join(out,rel)),{recursive:true});await fs.writeFile(path.join(out,rel),v.b);chars.push({slot:v.id,characterId:v.characterId,assetId:v.assetId,version:v.version,status:v.status,path:rel,sha256:hash,bytes:v.b.length,triangles:info.triangles,clips:info.clips,source:v.source,license:v.license})}
 const result={schema:SCHEMA,game:'zodiac-grand-prix',version:'0.8.1',characters:chars};validateCatalog(result);await fs.writeFile(path.join(out,'assets/catalog.json'),JSON.stringify(result,null,2));return result
}
