// Scenery-only additions, never inside drivable corridors.
export function scenerySites(track,quality='medium'){
 const sites=[],spacing=quality==='low'?80:quality==='high'?48:62;
 for(let s=28;s<track.main.len-25;s+=spacing)for(let side of [-1,1]){
  let q=track.main.at(s,side*(track.main.width+17+(Math.floor(s)%3)*2));
  if(track.paths.some(p=>p.project(q.x,q.z).d<p.width+12))continue;
  let y=-.5+Math.sin(q.x*.034+track.id)*1.2+Math.cos(q.z*.042-q.x*.014)*1.1+Math.sin((q.x+q.z)*.065)*.45;
  sites.push({x:q.x,y,z:q.z,h:q.h,side});
 }return sites
}

// Both endpoints are main-track positions; never substitute a branch object for either.
export function railOverlapsBranch(branches,a,b){
 const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
 return branches.some(branch=>branch.project(a.x,a.z).d<branch.width+1.2||branch.project(x,z).d<branch.width+1.2);
}
