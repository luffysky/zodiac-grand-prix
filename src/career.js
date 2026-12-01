// Local, non-authoritative career. No network writes, wallet, or gameplay bonuses.
export const CAREER_KEY='snowrealm.zodiac.career.v1';
export const TRACK_NAMES=['天宮渡河','雪域山谷','翡翠森林'];
export const MODE_NAMES={item:'道具競速',speed:'純競速',team:'隊伍競速',trial:'單人計時',practice:'技能道具練習'};
const modes=new Set(['item','speed','team','trial']);
const whole=(v,max=1000000)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
const seconds=v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=7200?Math.round(v*1000)/1000:0;
const species=v=>Number.isInteger(v)&&v>=0&&v<12;
const track=v=>Number.isInteger(v)&&v>=0&&v<3;
const laps=v=>[1,2,3,5].includes(v);
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9-]{12,80}$/.test(v);
const STAT_KEYS=['food','skills','drifts','hits','shortcuts','collisions','items','publicRoutes','springPads','rechargePads'];
export const CHALLENGES=Object.freeze(TRACK_NAMES.flatMap((name,i)=>[
 {id:'trial-'+i,track:i,mode:'trial',laps:1,difficulty:'normal',name:name+' · 計時試煉',kind:'time',thresholds:[[50,65,90],[56,72,100],[62,82,115]][i]},
 {id:'item-'+i,track:i,mode:'item',laps:1,difficulty:'normal',name:name+' · 道具挑戰',kind:'rank'}
]));
const blankSpecies=()=>({xp:0,finishes:0,podiums:0,wins:0});
export const emptyCareer=()=>({schema:1,roles:Array.from({length:12},blankSpecies),totals:{finishes:0,podiums:0,wins:0,skills:0,drifts:0,hits:0,shortcuts:0},medals:{},best:{},history:[]});
export function timeKey(r){return [r.track,r.species,r.laps,r.assist?1:0,r.avoidance?1:0,r.autoRun?1:0].join(':')}
function normalizedRun(r){
 if(!r||!idOk(r.id)||!species(r.species)||!track(r.track)||!laps(r.laps)||!modes.has(r.mode)||!seconds(r.seconds)||!Number.isInteger(r.rank)||!Number.isInteger(r.field)||r.rank<1||r.rank>r.field||r.field!==(r.mode==='trial'?1:12)||!['easy','normal','hard'].includes(r.difficulty))return null;
 return {id:r.id,track:r.track,species:r.species,mode:r.mode,laps:r.laps,seconds:seconds(r.seconds),rank:r.rank,field:r.field,difficulty:r.difficulty,assist:r.assist===true,avoidance:r.avoidance===true,autoRun:r.autoRun===true,challenge:CHALLENGES.some(c=>c.id===r.challenge)?r.challenge:null,stats:Object.fromEntries(STAT_KEYS.map(k=>[k,whole(r.stats?.[k],10000)])),date:whole(r.date,4102444800000)};
}
export function normalizeCareer(raw){
 const p=emptyCareer();if(!raw||raw.schema!==1)return p;
 for(let i=0;i<12;i++){let q=raw.roles?.[i];p.roles[i]=Object.fromEntries(Object.keys(blankSpecies()).map(k=>[k,whole(q?.[k])]))}
 for(let k of Object.keys(p.totals))p.totals[k]=whole(raw.totals?.[k]);
 for(let c of CHALLENGES)p.medals[c.id]=whole(raw.medals?.[c.id],3);
 const b=raw.best&&typeof raw.best==='object'?raw.best:{};
 // Enumerate possible keys rather than trusting arbitrary localStorage object properties.
 for(let t=0;t<3;t++)for(let i=0;i<12;i++)for(let l of [1,2,3,5])for(let a of [0,1])for(let v of [0,1])for(let u of [0,1]){let k=[t,i,l,a,v,u].join(':'),s=seconds(b[k]);if(s)p.best[k]=s}
 const seen=new Set();for(let r of Array.isArray(raw.history)?raw.history.slice(0,60):[]){let q=normalizedRun(r);if(q&&!seen.has(q.id)){seen.add(q.id);p.history.push(q)}}return p
}
export function loadCareer(storage){try{return {profile:normalizeCareer(JSON.parse(storage.getItem(CAREER_KEY)||'null')),persistent:true}}catch{return {profile:emptyCareer(),persistent:false}}}
export function saveCareer(storage,p){try{storage.setItem(CAREER_KEY,JSON.stringify(normalizeCareer(p)));return true}catch{return false}}
export function levelInfo(xp){let total=whole(xp);return {level:1+Math.floor(total/250),within:total%250,need:250,title:total>=2250?'生肖競速家':total>=1000?'賽道達人':total>=500?'熟練跑者':'初入賽道'}}
export function matchesChallenge(c,r){return !!c&&c.track===r.track&&c.mode===r.mode&&c.laps===r.laps&&c.difficulty===r.difficulty&&r.assist===true&&r.avoidance===true}
export function medalFor(c,r){if(!matchesChallenge(c,r))return 0;
 if(c.kind==='time'){let i=c.thresholds.findIndex(t=>r.seconds<=t);return i<0?0:3-i}
 return r.rank<=3&&r.stats.skills>=1?3:r.rank<=6?2:1
}
export function captureRun(race,id,challenge=null,dev=false,date=Date.now()){
 if(!race?.player?.done||race.practiceZone||race.mode==='practice'||dev)return null;
 const rank=race.ranked().indexOf(race.player)+1;
 return normalizedRun({id,track:race.track.id,species:race.player.id,mode:race.mode,laps:race.laps,seconds:race.player.finishTime,rank,field:race.racers.length,difficulty:race.difficulty,assist:race.assist,avoidance:race.avoidance,autoRun:race.autoRun,stats:race.stats,challenge,date});
}
export function recordRun(profile,raw){
 let p=normalizeCareer(profile),r=normalizedRun(raw);
 if(!r||p.history.some(x=>x.id===r.id))return {profile:p,awarded:false,xp:0,medal:0,personalBest:false};
 let c=CHALLENGES.find(c=>c.id===r.challenge),medal=medalFor(c,r),previous=whole(p.medals[c?.id],3),improvement=Math.max(0,medal-previous),podium=r.mode!=='trial'&&r.rank<=3,win=r.mode!=='trial'&&r.rank===1;
 let xp=45+(win?45:podium?25:0)+Math.min(30,r.stats.skills*8+r.stats.drifts*4+r.stats.hits*3+r.stats.shortcuts*5)+improvement*30;
 let role=p.roles[r.species],before=levelInfo(role.xp);role.xp=whole(role.xp+xp);role.finishes=whole(role.finishes+1);p.totals.finishes=whole(p.totals.finishes+1);
 if(podium){role.podiums=whole(role.podiums+1);p.totals.podiums=whole(p.totals.podiums+1)}
 if(win){role.wins=whole(role.wins+1);p.totals.wins=whole(p.totals.wins+1)}
 for(let k of ['skills','drifts','hits','shortcuts'])p.totals[k]=whole(p.totals[k]+r.stats[k]);
 if(c&&medal>previous)p.medals[c.id]=medal;
 let personalBest=false;if(r.mode==='trial'){let k=timeKey(r);if(!p.best[k]||r.seconds<p.best[k]){p.best[k]=r.seconds;personalBest=true}}
 p.history=[r,...p.history].slice(0,60);
 return {profile:p,awarded:true,xp,medal,improvement,personalBest,level:levelInfo(role.xp),levelUp:levelInfo(role.xp).level>before.level};
}
export function bestOneLap(p,species,t){let best=Infinity;for(let [k,v] of Object.entries(p.best)){let [a,b,l]=k.split(':').map(Number);if(a===t&&b===species&&l===1)best=Math.min(best,v)}return Number.isFinite(best)?best:null}
export function achievements(p){return [
 {name:'第一道足跡',desc:'完成首場正式單機比賽',earned:p.totals.finishes>=1},
 {name:'十二星旅人',desc:'十二生肖各完成至少一場',earned:p.roles.every(r=>r.finishes>=1)},
 {name:'賽道王者',desc:'取得 3 次競速第一名（計時不計）',earned:p.totals.wins>=3},
 {name:'技能研究員',desc:'累計成功施放 12 次技能',earned:p.totals.skills>=12},
 {name:'出彎專家',desc:'累計 20 次成功飄移出彎',earned:p.totals.drifts>=20},
 {name:'六境試煉',desc:'六項挑戰都取得金牌',earned:CHALLENGES.every(c=>p.medals[c.id]===3)}
]}
export function settlement(race){
 const ranked=race.ranked(),finished=ranked.filter(a=>a.done),unfinished=ranked.filter(a=>!a.done),rows=[...finished.map((a,i)=>({id:a.id,rank:i+1,time:a.finishTime,team:a.team,done:true})),...unfinished.map(a=>({id:a.id,rank:null,time:null,team:a.team,done:false}))];
 const points=[0,0];if(race.mode==='team')for(let r of rows)if(r.done)points[r.team]+=race.racers.length+1-r.rank;
 return {rows,points,allFinished:unfinished.length===0,finished:finished.length,field:race.racers.length}
}
