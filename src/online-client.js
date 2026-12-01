import {PROTOCOL,ROOM_CODE,newCode,endpointURL,INPUT_KEYS} from './online-protocol.js';
export class RoomClient{
 constructor(onMessage,onStatus){this.onMessage=onMessage;this.onStatus=onStatus;this.ws=null;this.intent=null;this.token=null;this.member=null;this.seq=0;this.room=null;this.retry=null;this.retryStart=0;this.manual=false;this.epoch=0;this.rtt=null}
 open(endpoint,code,{create=false,config,role,outfit,admission=false}){this.close();this.intent={endpoint:endpointURL(endpoint),code:create?newCode():String(code).trim().toUpperCase(),create,config,role,outfit,admission};if(!ROOM_CODE.test(this.intent.code))throw Error('請輸入 12 碼房間代碼');this.manual=false;this.retryStart=0;this.connect()}
 connect(){if(!this.intent||this.manual)return;const serial=++this.epoch;let i=this.intent;this.onStatus(this.token?'重新連線中…':'連線中…');let ws=new WebSocket(i.endpoint+'/rooms/'+i.code+(i.admission?'?op='+((i.create&&!this.token)?'create':'join'):''));this.ws=ws;clearTimeout(this.handshakeTimer);this.handshakeTimer=setTimeout(()=>{if(this.epoch===serial&&ws.readyState!==3){this.onStatus('房間連線逾時');ws.close()}},8000);
 ws.onopen=()=>{if(serial!==this.epoch)return;this.send(this.token?{type:'hello',protocol:PROTOCOL,resume:this.token}:{type:'hello',protocol:PROTOCOL,create:i.create,config:i.config,role:i.role,outfit:i.outfit})};
 ws.onmessage=e=>{if(serial!==this.epoch)return;let v;try{v=JSON.parse(e.data)}catch{return}if(v.type==='welcome'){clearTimeout(this.handshakeTimer);this.token=v.token;this.member=v.member;this.seq=v.nextSeq||0;this.room=v.room;this.retryStart=0;this.onStatus('已連線 · 休閒好友房')}if(v.type==='lobby')this.room=v.room;if(v.type==='pong')this.rtt=Math.max(0,Math.round(performance.now()-v.sent));if(v.type==='error'&&['NOT_FOUND','EXISTS','FULL','ROLE_USED','RESUME_EXPIRED','STARTED','PROTOCOL'].includes(v.code)&&!this.member){this.manual=true;ws.close()}if(v.type==='error'&&v.code==='RESUME_EXPIRED'){this.manual=true;ws.close()}if(v.type==='closed'){this.manual=true;this.onStatus('房間已結束')}this.onMessage(v)};
 ws.onclose=()=>{if(serial!==this.epoch)return;clearTimeout(this.handshakeTimer);this.ws=null;if(this.manual||!this.token){this.onStatus('未連線');return}if(!this.retryStart)this.retryStart=Date.now();if(Date.now()-this.retryStart<27000){this.onStatus('連線中斷 · 正在重連');this.retry=setTimeout(()=>this.connect(),1200)}else this.onStatus('重連逾時')};ws.onerror=()=>{if(serial===this.epoch)this.onStatus('連線失敗或伺服器不可用')}
 }
 send(v){if(this.ws?.readyState===1&&this.ws.bufferedAmount<64000){this.ws.send(JSON.stringify(v));return true}return false}
 input(i){let v={type:'input',seq:this.seq,steer:Math.max(-1,Math.min(1,Number(i.steer)||0))};for(let k of INPUT_KEYS)v[k]=!!i[k];if(this.send(v)){this.seq++;return true}return false}
 ping(){this.send({type:'ping',sent:performance.now()})}
 close(){this.manual=true;this.epoch++;clearTimeout(this.retry);clearTimeout(this.handshakeTimer);if(this.ws){this.send({type:'leave'});try{this.ws.close()}catch{}}this.ws=null;this.intent=null;this.token=null;this.member=null;this.room=null;this.rtt=null;this.onStatus('未連線')}
}
// Apply server-owned state. Only interpolation is local; never call Race.step().
export class RaceReplica{
 constructor(race){this.race=race;this.tick=-1;this.targets=new Map()}
 apply(s){if(!s||!Number.isInteger(s.tick)||s.tick<this.tick||!Array.isArray(s.players))return false;this.tick=s.tick;const r=this.race;r.time=s.time;r.tick=s.tick;
 for(let v of s.players){let a=r.racers.find(a=>a.id===v.id);if(!a)continue;let old={x:a.x,y:a.y,z:a.z,h:a.h,vh:a.vh},route=a.route;Object.assign(a,v);this.targets.set(a.id,{x:v.x,y:v.y,z:v.z,h:v.h,vh:v.vh});if(route===v.route&&Math.hypot(old.x-v.x,old.y-v.y,old.z-v.z)<5)Object.assign(a,old)}
 for(let v of s.obstacles||[]){let o=r.obstacles.find(o=>o.id===v.id);if(o)Object.assign(o,v)}
 if(s.pickups?.length===r.pickups.length)s.pickups.forEach((v,i)=>r.pickups[i].active=!!v);
 r.shots=s.shots||[];r.traps=s.traps||[];return true
 }
 interpolate(dt){const k=1-Math.exp(-Math.min(.1,dt)*24),angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));for(let a of this.race.racers){let p=this.targets.get(a.id);if(!p)continue;a.x+=(p.x-a.x)*k;a.y+=(p.y-a.y)*k;a.z+=(p.z-a.z)*k;a.h+=angle(a.h,p.h)*k;a.vh+=angle(a.vh,p.vh)*k}}
}
