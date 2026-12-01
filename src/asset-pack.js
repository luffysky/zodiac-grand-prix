import {unzipSync,strFromU8} from 'fflate';
export const CLIPS=['Idle','Run','Drift','Skill','Eat','Hit','Celebrate'];
export const MAX_PACK=80*1024*1024,MAX_MODEL=15*1024*1024;
const ID=/^SR-Z(0[1-9]|1[0-2])(?:-[A-Z0-9_-]{1,48})?$/;
export function modelInfo(bytes,id){
 const u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(u.buffer,u.byteOffset,u.byteLength);
 if(u.length<20||u.length>MAX_MODEL||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==u.length)throw Error('GLB 格式或大小不符');
 let p=12,g=null,bin=0;while(p<u.length){if(p+8>u.length)throw Error('GLB chunk 不完整');let n=d.getUint32(p,true),t=d.getUint32(p+4,true);p+=8;if(n%4||p+n>u.length)throw Error('GLB chunk 越界');if(t===0x4e4f534a){if(g||p!==20)throw Error('GLB JSON 無效');g=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(u.subarray(p,p+n)).trim())}else if(t===0x004e4942)bin=n;p+=n}
 if(!g||g.asset?.version!=='2.0'||!g.meshes?.length||!g.skins?.length||!g.nodes?.some(n=>n.skin!==undefined))throw Error('需要有蒙皮網格的 GLB 2.0');
 if([...(g.buffers||[]),...(g.images||[])].some(v=>v.uri&&!/^data:/i.test(v.uri)))throw Error('禁止外部資源 URI');
 if((g.buffers||[]).some(v=>!v.uri&&(!Number.isInteger(v.byteLength)||v.byteLength>bin||v.byteLength<0)))throw Error('GLB BIN 不完整');
 if(g.extensionsRequired?.some(x=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(x)))throw Error('初版匯入不支援額外壓縮解碼器');
 let triangles=0;for(let m of g.meshes)for(let pr of m.primitives||[]){let n=g.accessors?.[pr.indices??pr.attributes?.POSITION]?.count;if(!Number.isSafeInteger(n)||n<0)throw Error('無效網格');let mode=pr.mode??4;triangles+=mode===4?Math.floor(n/3):[5,6].includes(mode)?Math.max(0,n-2):0}
 if(!triangles||triangles>30000)throw Error('角色面數需 1–30,000 三角面');
 const names=new Set((g.animations||[]).map(x=>x.name));if(CLIPS.some(x=>!names.has(x)))throw Error('缺少遊戲動畫：'+CLIPS.filter(x=>!names.has(x)).join(', '));
 if(id===5){let joints=new Set(g.skins.flatMap(s=>s.joints||[]).map(i=>g.nodes[i]?.name));for(let j=0;j<20;j++)if(!joints.has('Seg'+String(j).padStart(2,'0')))throw Error('蛇模型需要 Seg00–Seg19 專屬骨架')}
 return {triangles,clips:[...names],bytes:u.length}
}
export async function parseRelease(bytes){
 const u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);if(u.length>MAX_PACK)throw Error('ZIP 超過 80 MB');
 let total=0,entries=0;const z=unzipSync(u,{filter:f=>{entries++;total+=f.originalSize;if(entries>600||!Number.isFinite(f.originalSize)||total>120*1024*1024)throw Error('ZIP 解壓預算超限');return f.name==='manifest.json'||/^assets\/SR-Z\d{2}(?:-[A-Z0-9_-]+)?\/v\d+\/[A-Za-z0-9._-]+\.glb$/.test(f.name)}});
 if(!z['manifest.json']||z['manifest.json'].length>1024*1024)throw Error('缺少有效 manifest.json');
 const m=JSON.parse(strFromU8(z['manifest.json']));if(m.schema!=='snowrealm.asset-manifest/1'||m.release!==true||!Array.isArray(m.assets)||m.assets.length>600)throw Error('只接受 Asset Factory 正式資產匯出格式');
 const latest=new Map(),errors=[];
 for(const a of m.assets){const match=ID.exec(String(a.assetId));if(!match||a.kind!=='model'||a.type!=='character'||!['SnowRealm 共用','生肖狂飆'].includes(a.project))continue;const id=Number(match[1])-1;try{
  if(a.status!=='approved'||!['rights','visual','runtime','owner'].every(k=>a.review?.[k]===true)||!a.source||!a.license||a.license==='待審核')throw Error('資產審核資料不完整');
  if(!Number.isSafeInteger(a.version)||a.version<1||typeof a.path!=='string'||!a.path.startsWith('assets/'+a.assetId+'/v'+a.version+'/')||!/^assets\/SR-Z\d{2}(?:-[A-Z0-9_-]+)?\/v\d+\/[A-Za-z0-9._-]+\.glb$/.test(a.path))throw Error('資產路徑不符');
  let data=z[a.path];if(!data||data.length!==a.bytes||!/^[a-f0-9]{64}$/.test(a.sha256))throw Error('檔案或 SHA-256 欄位不符');
  let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==a.sha256)throw Error('SHA-256 不符');
  let info=modelInfo(data,id),prior=latest.get(id);if(prior&&prior.version===a.version&&prior.hash!==hash)throw Error('同版本內容衝突');
  if(!prior||a.version>prior.version)latest.set(id,{id,assetId:a.assetId,version:a.version,hash,info,bytes:data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)});
 }catch(e){errors.push(a.assetId+': '+e.message)}}
 if(errors.length)throw Error(errors.join('；'));if(!latest.size)throw Error('沒有符合生肖狂飆動畫契約的角色 GLB');return [...latest.values()];
}
function db(){return new Promise((ok,no)=>{const r=indexedDB.open('snowrealm-zodiac-local-art',1);r.onupgradeneeded=()=>r.result.createObjectStore('models',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function transact(mode,fn){const b=await db();try{return await new Promise((ok,no)=>{let t=b.transaction('models',mode),q=fn(t.objectStore('models'));t.oncomplete=()=>ok(q?.result);t.onabort=()=>no(t.error||Error('Storage aborted'));t.onerror=()=>no(t.error)})}finally{b.close()}}
export const readModels=()=>transact('readonly',o=>o.getAll());
export const storeModels=items=>transact('readwrite',o=>{for(let i of items)o.put(i)});
export const clearModels=()=>transact('readwrite',o=>o.clear());
