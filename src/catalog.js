import {modelInfo,CLIPS,MAX_MODEL} from './asset-pack.js';
export const SCHEMA='snowrealm.game-assets/1';
export const slotId=i=>'SR-Z'+String(i+1).padStart(2,'0');
export const sha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
export function validateCatalog(raw){
 if(raw?.schema!==SCHEMA||raw.game!=='zodiac-grand-prix'||!Array.isArray(raw.characters)||raw.characters.length!==12)throw Error('角色資產目錄格式不符');
 const models=new Map();
 for(const x of raw.characters){
  if(!Number.isInteger(x.slot)||x.slot<0||x.slot>11||models.has(x.slot)||x.characterId!==slotId(x.slot)||typeof x.assetId!=='string'||!new RegExp('^'+slotId(x.slot)+'(?:-[A-Z0-9_-]{1,48})?$').test(x.assetId)||!Number.isSafeInteger(x.version)||x.version<1||!['prototype','approved'].includes(x.status)||!/^[a-f0-9]{64}$/.test(x.sha256)||!Number.isSafeInteger(x.bytes)||x.bytes<20||x.bytes>MAX_MODEL)throw Error('角色資產欄位不符');
  if(x.path!=='assets/modules/'+x.characterId+'/v'+x.version+'/'+x.sha256+'.glb'||!Array.isArray(x.clips)||CLIPS.some(c=>!x.clips.includes(c)))throw Error('角色資產路徑或動畫契約不符');
  if(typeof x.source!=='string'||!x.source.trim()||typeof x.license!=='string'||!x.license.trim())throw Error('缺少資產來源');
  models.set(x.slot,Object.freeze({...x}));
 }return models;
}
export class CharacterCatalog{
 constructor({baseURL=new URL('./',import.meta.url),fetcher=globalThis.fetch.bind(globalThis),maxCache=36*1024*1024}={}){this.base=new URL(baseURL);this.fetcher=fetcher;this.maxCache=maxCache;this.catalog=null;this.pendingCatalog=null;this.cache=new Map();this.inflight=new Map();this.cachedBytes=0}
 async ready(){if(this.catalog)return this.catalog;if(!this.pendingCatalog)this.pendingCatalog=(async()=>{const res=await this.fetcher(new URL('assets/catalog.json',this.base),{cache:'no-cache',credentials:'same-origin',redirect:'error'});if(!res.ok)throw Error('資產目錄 HTTP '+res.status);this.catalog=validateCatalog(await res.json());return this.catalog})().finally(()=>{this.pendingCatalog=null});return this.pendingCatalog}
 async entry(id){const m=(await this.ready()).get(id);if(!m)throw Error('角色尚未發布');return m}
 async model(id){const entry=await this.entry(id),key=entry.path;if(this.cache.has(key)){const x=this.cache.get(key);this.cache.delete(key);this.cache.set(key,x);return x}if(this.inflight.has(key))return this.inflight.get(key);
 const task=(async()=>{const u=new URL(entry.path,this.base);if(u.origin!==this.base.origin)throw Error('資產來源不符');const response=await this.fetcher(u,{cache:'default',credentials:'same-origin',redirect:'error'});if(!response.ok)throw Error(entry.characterId+' GLB HTTP '+response.status);
  if(Number(response.headers.get('content-length')||0)>MAX_MODEL)throw Error('模型大小超限');
  let bytes;if(response.body?.getReader){const reader=response.body.getReader(),parts=[];let n=0;try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>entry.bytes||n>MAX_MODEL){await reader.cancel();throw Error('GLB 大小超限')}parts.push(value)}const joined=new Uint8Array(n);let offset=0;for(const p of parts){joined.set(p,offset);offset+=p.byteLength}bytes=joined.buffer}finally{reader.releaseLock()}}
  else bytes=await response.arrayBuffer();
  if(bytes.byteLength!==entry.bytes||await sha256(bytes)!==entry.sha256)throw Error(entry.characterId+' GLB 完整性驗證失敗');
  const info=modelInfo(bytes,id),result={entry,bytes,info};this.cache.set(key,result);this.cachedBytes+=bytes.byteLength;
  while(this.cachedBytes>this.maxCache&&this.cache.size>1){let k=this.cache.keys().next().value,v=this.cache.get(k);this.cache.delete(k);this.cachedBytes-=v.bytes.byteLength}return result;
 })().finally(()=>this.inflight.delete(key));this.inflight.set(key,task);return task}
}
