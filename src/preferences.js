// Local-only settings, separate from career and Games identity.
export const PREF_KEY='snowrealm.zodiac.preferences.v1';
export const DEFAULT_SETTINGS=Object.freeze({quality:'medium',assist:true,avoidance:true,autoRun:false,sound:true,showColliders:false,stick:'normal',controlMode:'floating',hand:'left',camera:'standard',shake:true,reduceFx:false,adaptiveQuality:true,compactHud:true});
export const DEFAULT_PREFS=()=>({schema:1,settings:{...DEFAULT_SETTINGS},outfits:Array(12).fill(0)});
const enums={controlMode:['floating','fixed','buttons'],quality:['low','medium','high'],stick:['compact','normal','large'],hand:['left','right'],camera:['near','standard','far']};
export function normalizePrefs(raw){let p=DEFAULT_PREFS();if(raw?.schema!==1)return p;for(const [k,v] of Object.entries(DEFAULT_SETTINGS)){let x=raw.settings?.[k];if(typeof v==='boolean'){if(typeof x==='boolean')p.settings[k]=x}else if(enums[k]?.includes(x))p.settings[k]=x}
 for(let i=0;i<12;i++){let o=raw.outfits?.[i];if(Number.isInteger(o)&&o>=0&&o<=3)p.outfits[i]=o}return p}
export function loadPrefs(storage){try{return {prefs:normalizePrefs(JSON.parse(storage.getItem(PREF_KEY)||'null')),persistent:true}}catch{return {prefs:DEFAULT_PREFS(),persistent:false}}}
export function savePrefs(storage,p){try{storage.setItem(PREF_KEY,JSON.stringify(normalizePrefs(p)));return true}catch{return false}}
export function setSetting(p,k,v){return normalizePrefs({...p,settings:{...p.settings,[k]:v}})}
export function equip(p,id,slot){if(!Number.isInteger(id)||id<0||id>11||!Number.isInteger(slot)||slot<0||slot>3)return normalizePrefs(p);let n=normalizePrefs(p);n.outfits[id]=slot;return n}
export function cameraFactor(v){return v==='near'?.86:v==='far'?1.18:1}
export const OUTFITS=Object.freeze([
 ['原生造型','黃金競速服','街頭探險服','東方福鼠服'],
 ['原生造型','競速領航服','牧場工裝服','東方牛將服'],
 ['原生造型','競速戰服','街頭潮流服','東方虎將服'],
 ...Array.from({length:9},()=>['原生造型','星光競速服','街頭探險服','東方節慶服'])
].map((names,id)=>Object.freeze(names.map((name,slot)=>Object.freeze({id:'SR-Z'+String(id+1).padStart(2,'0')+'-S0'+slot,name,slot,species:id,free:true,version:1,status:'prototype',theme:['native','racing','street','eastern'][slot]})))));
