import assert from 'node:assert/strict';
import {makeTrack} from './simulation.js';
import {railOverlapsBranch} from './scenery.js';

// A branch is not a position: passing its x/z to project() caused null.s on startup.
const a={x:2,z:4},b={x:6,z:8},calls=[];
const branch={width:1,project(x,z){assert(Number.isFinite(x)&&Number.isFinite(z));calls.push([x,z]);return {d:5}}};
assert.equal(railOverlapsBranch([branch],a,b),false);
assert.deepEqual(calls,[[2,4],[4,6]]);
assert.equal(railOverlapsBranch([{width:1,project(){return {d:0}}}],a,b),true);

let checked=0,overlapping=0,clear=0;
for(let id=0;id<3;id++){
 const tr=makeTrack(id),p=tr.main;
 for(let ss=0;ss<p.len;ss+=4.2){
  if(tr.bridges.ranges.some(v=>v.route==='main'&&ss+4.2>=v.from&&ss<=v.to))continue;
  for(const k of [-1,1]){
   const a=p.at(ss,k*(p.width+.37)),b=p.at(ss+4.2,k*(p.width+.37));
   const blocked=railOverlapsBranch(tr.branches,a,b);
   assert.equal(typeof blocked,'boolean');checked++;
   blocked?overlapping++:clear++;
  }
 }
}
assert(checked>0&&overlapping>0&&clear>0);
console.log('Rail startup regression PASS: '+checked+' segments, '+overlapping+' blocked, '+clear+' clear across all 3 tracks');
