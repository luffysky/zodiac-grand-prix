// Shared 3D prop meshes, instanced by type. Renderer does not own gameplay state.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const PROP_TYPES=['fruit','itembox','feed','saliva','banana','cheese','puddle'];
const V=(x,y,z)=>new T.Vector3(x,y,z);
export function createPropGeometry(kind){
 const parts=[];
 function add(src,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
 let g=src.index?src.toNonIndexed():src.clone();src.dispose();
 g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));
 for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);
 let col=new T.Color(c),v=new Float32Array(g.attributes.position.count*3);
 for(let i=0;i<v.length;i+=3){v[i]=col.r;v[i+1]=col.g;v[i+2]=col.b}
 g.setAttribute('color',new T.BufferAttribute(v,3));parts.push(g)}
 const ball=(...a)=>add(new T.SphereGeometry(1,12,8),...a),box=(...a)=>add(new T.BoxGeometry(1,1,1),...a),cyl=(...a)=>add(new T.CylinderGeometry(1,1,1,12),...a);
 switch(kind){
 case 'fruit':ball(0xffb861,-.10,-.015,0,.24,.27,.25);ball(0xffce78,.10,-.015,0,.24,.27,.25);ball(0xffe0a0,-.14,.10,.17,.075,.09,.045);cyl(0x88603d,0,.28,0,.035,.12,.035,0,0,-.18);ball(0x72ba82,.12,.32,0,.16,.048,.075,0,0,.27);break;
 case 'itembox':box(0x9278d4,0,0,0,.58,.58,.58);box(0xc5b9f5,0,.31,0,.64,.08,.64);box(0xecc67b,0,0,0,.11,.63,.64);box(0xecc67b,0,0,0,.64,.63,.11);for(let k of [-1,1]){ball(0xf5dfab,k*.13,.40,0,.17,.07,.09,0,0,k*.32);box(0xfff1d4,0,.08,k*.33,.13,.21,.02);box(0xfff1d4,0,-.13,k*.33,.13,.075,.02)}break;
 case 'feed':ball(0xf1b96b,0,0,0,.23,.23,.31);ball(0xffda92,0,.045,.08,.18,.18,.22);box(0xbd8950,0,0,0,.41,.07,.51);for(let x of [-.09,.09])ball(0xe2a05f,x,.02,.28,.07,.09,.08);break;
 case 'saliva':ball(0x80e2f6,0,0,0,.18,.18,.30);ball(0xe3fbff,-.065,.065,.12,.055,.07,.08);ball(0x4dbadf,0,0,-.22,.09,.09,.14);break;
 case 'banana':for(let k=0;k<3;k++){let a=k*Math.PI*2/3,c=Math.cos(a),s=Math.sin(a),p=[[0,.33,0],[c*.13,.21,s*.13],[c*.29,.08,s*.29],[c*.43,.07,s*.43],[c*.51,.15,s*.51]];add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(x=>V(...x))),12,.085,7,false),0xf2c65a,0,0,0,1,1,1);ball(0xfbe5a0,c*.28,.105,s*.28,.12,.035,.12)}cyl(0x9e7042,0,.32,0,.047,.14,.047);break;
 case 'cheese':{let s=new T.Shape();s.moveTo(-.27,-.18);s.lineTo(.29,-.18);s.lineTo(-.27,.25);s.closePath();let g=new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,steps:1});g.translate(0,0,-.15);add(g,0xffcb66,0,.20,0,1,1,1,Math.PI/2);for(let k of [-1,1])ball(0xd79744,k*.11,.375,-.1,.054,.025,.054);break}
 case 'puddle':ball(0x6ccce9,0,.022,0,.65,.025,.50);for(let j=0;j<5;j++){let a=j*2.4;ball(0x8edeee,Math.cos(a)*.39,.02,Math.sin(a)*.29,.23,.022,.21)}ball(0xd4f7fa,-.21,.047,.10,.18,.009,.055);break;
 default:throw Error('Unknown prop');
 }
 let g=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());if(!g)throw Error('prop geometry merge failed');g.computeBoundingSphere();return g
}
export class RaceProps{
 constructor(world,race){this.group=new T.Group();world.add(this.group);this.batches=new Map();this.tmp=new T.Object3D();let counts={fruit:race.pickups.filter(b=>b.type==='food').length,itembox:race.pickups.filter(b=>b.type==='item').length,feed:128,saliva:128,banana:100,cheese:100,puddle:100};
 for(const kind of PROP_TYPES){let g=createPropGeometry(kind),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='saliva'||kind==='puddle'?.32:.76}),m=new T.InstancedMesh(g,mat,Math.max(1,counts[kind]));m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.group.add(m);this.batches.set(kind,{m,cap:Math.max(1,counts[kind]),n:0})}}
 add(kind,x,y,z,h=0){let b=this.batches.get(kind);if(!b||b.n>=b.cap)return;let t=this.tmp;t.position.set(x,y,z);t.rotation.set(0,h,0);t.scale.setScalar(1);t.updateMatrix();b.m.setMatrixAt(b.n++,t.matrix)}
 update(race){for(let b of this.batches.values())b.n=0;let a=race.player,time=race.time,near=(p,d)=>Math.hypot(p.x-a.x,p.z-a.z)<d;
 for(let p of race.pickups)if(p.active&&near(p,58))this.add(p.type==='food'?'fruit':'itembox',p.x,p.y+.58+Math.sin(time*3+p.n)*.12,p.z,time*1.6+p.n);
 for(let p of race.shots)if(near(p,70))this.add(p.kind,p.x,p.y,p.z,Math.PI/2-Math.atan2(p.vz,p.vx));
 for(let p of race.traps)if(near(p,65))this.add(p.kind==='saliva'?'puddle':p.kind,p.x,p.y+.055,p.z,p.h||0);
 for(let b of this.batches.values()){b.m.count=b.n;b.m.instanceMatrix.needsUpdate=true}}
 dispose(){this.group.removeFromParent();for(let b of this.batches.values()){b.m.geometry.dispose();b.m.material.dispose();b.m.dispose()}this.batches.clear()}
}
