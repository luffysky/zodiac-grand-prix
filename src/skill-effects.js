// Species-specific pose overlays and bounded mesh effects. These complement the
// existing rigged prototype animations; they do not replace them or change physics.
import * as T from 'three';
const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const SKILL_STYLE=[
 {name:'金色穿梭',color:0xffd36e,duration:1.3,pitch:.22,roll:.12,squash:.13},
 {name:'大地衝擊',color:0xffb367,duration:1.35,pitch:.26,roll:.04,squash:.10},
 {name:'虎爪疾風',color:0xff7556,duration:1.05,pitch:.34,roll:.23,squash:.07},
 {name:'花瓣彈躍',color:0xffa7d4,duration:1.25,pitch:-.18,roll:.12,squash:.19},
 {name:'龍息雲流',color:0x80dfff,duration:2.35,pitch:-.25,roll:.22,squash:.03},
 {name:'紫影換身',color:0xcab2ff,duration:1.15,pitch:0,roll:0,squash:0},
 {name:'疾風星芒',color:0x9bd3ff,duration:2.45,pitch:.30,roll:.05,squash:.06},
 {name:'翠葉攀越',color:0x98e8ad,duration:1.8,pitch:.19,roll:.16,squash:.09},
 {name:'金蕉投擲',color:0xffdf73,duration:1.0,pitch:-.16,roll:.22,squash:.10},
 {name:'羽翼滑翔',color:0xffeec4,duration:2.0,pitch:-.18,roll:.18,squash:.04},
 {name:'星痕追蹤',color:0x8edaff,duration:1.9,pitch:.16,roll:.09,squash:.05},
 {name:'粉色旋風',color:0xff9dbf,duration:1.45,pitch:.42,roll:.52,squash:.18}
];
export function skillPose(id,t){const s=SKILL_STYLE[id];if(!s||!Number.isFinite(t)||t<0||t>=s.duration)return {pitch:0,roll:0,lift:0,sx:1,sy:1,sz:1};
 const u=clamp(t/s.duration,0,1),env=Math.sin(u*PI),wave=Math.sin(u*PI*3);return {pitch:s.pitch*env,roll:s.roll*env*(id===11?Math.sin(u*PI*2):wave),lift:id===11?.18*env:id===3?.07*env:0,sx:1+s.squash*.55*env,sy:1-s.squash*env,sz:1+s.squash*.35*env}
}
const add=(out,kind,x,y,z,sx,sy,sz,h,c)=>out.push({kind,x,y,z,sx,sy,sz,h,c});
export function sampleSkillFx(a,t,route){
 const out=[],s=SKILL_STYLE[a.id];if(!s||t<0||t>=s.duration)return out;
 const {x,y,z,h}=a,c=s.color,fx=Math.cos(h),fz=Math.sin(h),rx=-fz,rz=fx,u=t/s.duration,pulse=Math.sin(u*PI),spin=t*8;
 function at(kind,forward,side,up,sx,sy,sz,angle=h,col=c){add(out,kind,x+fx*forward+rx*side,y+up,z+fz*forward+rz*side,sx,sy,sz,angle,col)}
 switch(a.id){
 case 0:for(let i=0;i<4;i++)at('diamond',-.85*i,Math.sin(spin+i)*.34,.55,.19,.19,.33,h+i*.18);at('ring',0,0,.12,1.35,1.35,1.35);break;
 case 1:at('ring',.75,0,.14,1.2+pulse,1.2+pulse,1.2+pulse);for(let j of [-1,1]){at('horn',1.05,j*.60,.64,.20,.24,.85,h+j*.32);at('diamond',-.2,j*.9,.20,.24,.16,.35)}break;
 case 2:for(let j of [-1,0,1])at('slash',.85+u*.55,j*.38,.68,.15,.42,1.05,h-.44);at('ring',.65,0,.10,1.2,1.2,1.2);break;
 case 3:for(let j=0;j<6;j++){let a=spin+j*PI/3;at('petal',Math.cos(a)*1.1,Math.sin(a)*1.1,.38+.24*Math.sin(a*2),.13,.07,.31,a)}at('ring',0,0,.10,1+pulse,1+pulse,1+pulse);break;
 case 4:for(let j of [-1,1])for(let k=0;k<4;k++)at('petal',-.3-k*.53,j*(.7+k*.27),.75+Math.sin(spin-k)*.27,.28,.15,.68,h+j*.4);at('ring',0,0,.16,1.5,1.5,1.5);break;
 case 5:for(let j=0;j<(a.trail||[]).length;j+=3){let p=a.trail[j];add(out,'diamond',p.x,p.y+.36,p.z,.16,.18,.16,h+j*.14,c)}at('ring',0,0,.10,1.25,1.25,1.25);break;
 case 6:for(let j of [-1,1])for(let k=0;k<3;k++)at('slash',-1-k*.85,j*(.50+.25*k),.30,.07,.085,1.8+.3*k,h);break;
 case 7:for(let j=0;j<6;j++){let a=j*1.1+spin;at('petal',-.55+Math.cos(a)*.6,Math.sin(a)*.8,.15+.13*(j%3),.12,.055,.31,a,0xb7e2a1)}at('diamond',1.1,0,.35,.19,.24,.19);break;
 case 8:for(let j=0;j<3;j++)at('horn',-.45-u*1.3,j*.35-.35,.55+Math.sin(u*PI)*.5,.12,.13,.48,h+j*.65);at('ring',-.8,0,.12,1.2,1.2,1.2);break;
 case 9:for(let j of [-1,1])for(let k=0;k<4;k++)at('feather',-.18-k*.33,j*(.63+k*.24),.67+.14*Math.sin(spin+k),.13,.065,.62,h+j*.65);break;
 case 10:for(let i=0;i<5;i++){let q=route?.at(a.s+2+i*1.4,Math.sin(i)*.28);if(q)add(out,'paw',q.x,q.y+.12,q.z,.31,.31,.31,q.h,c);else at('paw',2+i*1.4,0,.1,.31,.31,.31)}break;
 case 11:for(let j=0;j<6;j++){let ag=spin+j*PI/3;at('diamond',Math.cos(ag)*.92,Math.sin(ag)*.92,.46+Math.sin(ag)*.26,.24,.24,.24,h+ag)}at('ring',0,0,.12,1.5+pulse,1.5+pulse,1.5+pulse);break;
 }return out
}
export class SkillEffects{
 constructor(world){this.group=new T.Group();world.add(this.group);this.active=[];this.batches=new Map();this.tmp=new T.Object3D();this.col=new T.Color();const types={diamond:new T.OctahedronGeometry(1,0),ring:new T.TorusGeometry(.8,.055,6,28),horn:new T.ConeGeometry(1,1,8),slash:new T.BoxGeometry(1,1,1),petal:new T.SphereGeometry(1,8,5),feather:new T.SphereGeometry(1,8,5),paw:new T.CircleGeometry(1,12)};
 for(const [kind,g] of Object.entries(types)){if(kind==='ring'||kind==='paw')g.rotateX(-PI/2);if(kind==='horn')g.rotateX(PI/2);const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide}),192);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.group.add(m);this.batches.set(kind,{m,n:0})}}
 trigger(id){this.active=this.active.filter(v=>v.id!==id);this.active.push({id,t:0})}
 update(race,dt){for(const b of this.batches.values())b.n=0;for(const f of this.active){let a=race.racers.find(a=>a.id===f.id);if(!a)continue;f.t+=dt;if(a!==race.player&&Math.hypot(a.x-race.player.x,a.z-race.player.z)>50)continue;for(const v of sampleSkillFx(a,f.t,race.route(a))){let b=this.batches.get(v.kind);if(b.n>=192)continue;let t=this.tmp;t.position.set(v.x,v.y,v.z);t.scale.set(v.sx,v.sy,v.sz);t.rotation.set(0,PI/2-v.h,0);t.updateMatrix();b.m.setMatrixAt(b.n,t.matrix);b.m.setColorAt(b.n++,this.col.setHex(v.c))}}
 this.active=this.active.filter(v=>v.t<SKILL_STYLE[v.id].duration);for(let b of this.batches.values()){b.m.count=b.n;b.m.instanceMatrix.needsUpdate=true;if(b.m.instanceColor)b.m.instanceColor.needsUpdate=true}}
 dispose(){this.group.removeFromParent();for(let b of this.batches.values()){b.m.geometry.dispose();b.m.material.dispose();b.m.dispose()}this.batches.clear();this.active=[]}
}
