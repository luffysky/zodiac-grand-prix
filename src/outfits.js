// Bone-mounted cosmetic modules. No gameplay data or stat modifiers.
// Original geometry and materials are left untouched.
import * as T from 'three';
import {OUTFITS} from './preferences.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const P=new T.Vector3(),inv=new T.Matrix4();
function getAnchor(model,id){let bones=[];model.traverse(o=>{if(o.isBone)bones.push(o)});let desired=id===5?['Seg02','Seg01','Seg00','Torso']:['Torso','Body','Spine','RootBone'];return desired.map(n=>bones.find(o=>o.name===n)).find(Boolean)||bones.find(o=>/torso|body|spine/i.test(o.name))||bones[0]||null}
function getBounds(model,bone){
 model.updateMatrixWorld(true);const b=new T.Box3();inv.copy(bone.matrixWorld).invert();let n=0;
 model.traverse(o=>{if(!o.isSkinnedMesh)return;const i=o.skeleton.bones.indexOf(bone),p=o.geometry.getAttribute('position'),j=o.geometry.getAttribute('skinIndex'),w=o.geometry.getAttribute('skinWeight');if(i<0||!p||!j||!w)return;
  for(let v=0;v<p.count;v++){let weight=0;for(let k=0;k<4;k++)if(j.getComponent(v,k)===i)weight+=w.getComponent(v,k);if(weight<.45)continue;
    P.fromBufferAttribute(p,v).applyMatrix4(o.matrixWorld).applyMatrix4(inv);if(Number.isFinite(P.lengthSq())){b.expandByPoint(P);n++}
  }
 });return n>=4&&!b.isEmpty()?b:new T.Box3(new T.Vector3(-.25,-.24,-.3),new T.Vector3(.25,.24,.3))
}
function mesh(g,geo,col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,metal=.05){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.63,metalness:metal}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.userData.cosmetic=true;g.add(m);return m}
export function removeOutfit(model){let groups=[];model.traverse(o=>{if(o.userData.outfitModule)groups.push(o)});for(let g of groups){g.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}}
export function attachOutfit(model,id,slot){
 removeOutfit(model);const def=OUTFITS[id]?.[slot];if(!def||slot===0)return null;
 const anchor=getAnchor(model,id);if(!anchor)return null;
 const b=getBounds(model,anchor),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 let w=clamp(size.x,.28,1.65),h=clamp(size.y,.24,1.45),d=clamp(size.z,.3,2.25),snake=id===5,quad=[1,4,6,7,10,11].includes(id);
 const g=new T.Group();g.name=def.id;g.userData.outfitModule=true;g.userData.cosmeticOnly=true;g.userData.slot=slot;g.position.copy(c);anchor.add(g);
 const gold=0xeec470,navy=0x273d57,teal=0x5fbbc4,red=0xc5504d,ivory=0xffe6ba,accent=[0xf8ca62,0x85bc99,0xf07c68,0xe9a7c9,0x81d7ef,0xc1a4ee,0x89c1ec,0xa8dfac,0xf0cf78,0xffe7ad,0x9cd3f4,0xf0aac6][id];
 const torus=(col,wide,depth,z=0,yy=0)=>{let x=Math.max(.16,wide),v=Math.max(.14,depth);return mesh(g,new T.TorusGeometry(1,.095,8,30),col,0,yy,z,x,v,x,quad||snake?0:Math.PI/2)};
 const band=(col,extra=1)=>{if(quad||snake)torus(col,w*.58*extra,h*.58*extra,d*.10);else torus(col,w*.58*extra,d*.58*extra,0,h*.03)};
 const ball=(col,x,y,z,sx,sy,sz)=>mesh(g,new T.SphereGeometry(1,12,8),col,x,y,z,sx,sy,sz);
 const box=(col,x,y,z,sx,sy,sz,rz=0)=>mesh(g,new T.BoxGeometry(1,1,1),col,x,y,z,sx,sy,sz,0,0,rz);
 const badge=(col,x,y,z,r)=>mesh(g,new T.CylinderGeometry(1,1,.24,24),col,x,y,z,r,r,r,Math.PI/2,0,0,.22);
 if(slot===1){
  band(navy);if(quad||snake)torus(gold,w*.61,h*.61,d*.13);else torus(gold,w*.61,d*.61,0,h*.09);
  // Bright medallion and two rear racing pennants remain visible from chase camera.
  badge(gold,0,h*.12,d*.58,Math.min(w,h)*.24);badge(accent,0,h*.12,d*.60,Math.min(w,h)*.14);
  for(let side of [-1,1]){box(gold,side*w*.38,h*.35,-d*.55,w*.21,h*.31,.11,side*.23);box(navy,side*w*.38,h*.28,-d*.61,w*.13,h*.12,.055)}
 }else if(slot===2){
  band(teal);let z=-d*.59,y=quad||snake?h*.28:h*.15;
  ball(navy,0,y,z,w*.36,h*.35,Math.min(.25,d*.30));ball(teal,0,y+h*.04,z-.105,w*.31,h*.22,Math.min(.15,d*.23));
  for(let side of [-1,1])box(ivory,side*w*.22,y,z-.21,w*.065,h*.32,.028);
  box(accent,0,y+h*.36,z-.08,w*.29,h*.095,.13);
 }else{
  band(red,1.025);if(quad||snake)torus(gold,w*.61,h*.61,d*.18);else torus(gold,w*.61,d*.61,0,h*.13);
  badge(gold,0,h*.06,-d*.61,Math.min(w,h)*.27);badge(0x71b5a2,0,h*.06,-d*.65,Math.min(w,h)*.17);
  for(let side of [-1,1]){box(red,side*w*.29,-h*.19,-d*.59,w*.23,h*.42,.065,side*.24);box(gold,side*w*.34,-h*.39,-d*.64,w*.20,h*.065,.055)}
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 return g
}
