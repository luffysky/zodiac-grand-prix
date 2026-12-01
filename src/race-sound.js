// Original synthesized sound design. No sampled music or external audio service.
const skillNotes=[
 [780,1120,1560],[150,95,62],[310,620,205],[530,830,1180],[280,420,660,880],[710,420,710],[340,520,760],[320,480,630],[430,720,380],[580,850,1100],[380,570,870],[125,210,150]
];
export function soundRecipe(event,id=0){
 const n=(f,to,d=.11,delay=0,type='triangle',gain=.025)=>({f:Math.max(35,f),to:Math.max(35,to),d,delay,type,gain});
 if(event.type==='skill')return (skillNotes[id]||skillNotes[0]).map((f,i)=>n(f,f*(id===1||id===11?.54:1.18),id===4?.20:.13,i*.06,id===1||id===11?'sawtooth':id===2?'square':'triangle',id===2?.016:.032));
 switch(event.type){
 case 'item':return [n(490,620,.085),n(820,510,.13,.06)];
 case 'attackResult':return event.result==='blocked'?[n(730,240,.14,0,'triangle',.035)]:[n(880,1240,.10),n(1240,1480,.11,.065)];
 case 'mechanismSpring':return [n(220,650,.14,0,'sine',.04),n(650,1200,.18,.09)];
 case 'mechanismRecharge':return [n(520,650,.13),n(680,830,.13,.09),n(910,1250,.15,.18)];
 case 'driftTier':return [n(440+event.tier*190,650+event.tier*190,.105)];
 case 'miniboost':return [n(240,720,.18,0,'sawtooth',.018),n(480,920,.16,.045)];
 case 'hit':case 'wall':return [n(118,52,.16,0,'triangle',.06),n(310,85,.11,.01,'square',.012)];
 case 'land':return [n(130,65,.085,0,'sine',.028)];
 case 'pickup':return [n(750,980,.09),n(1080,1250,.10,.06)];
 default:return []
 }
}
export function playRaceCue(ctx,event,id){if(!ctx||ctx.state!=='running')return false;const recipe=soundRecipe(event,id);for(let p of recipe){let start=ctx.currentTime+p.delay,end=start+p.d,o=ctx.createOscillator(),g=ctx.createGain();o.type=p.type;o.frequency.setValueAtTime(p.f,start);o.frequency.exponentialRampToValueAtTime(Math.max(35,p.to),end);g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(p.gain,start+Math.min(.018,p.d/3));g.gain.exponentialRampToValueAtTime(.0001,end);o.connect(g).connect(ctx.destination);o.start(start);o.stop(end+.01)}return recipe.length>0}
export function stepInterval(id,speed){return Math.max(.09,Math.min(.65,[3.1,5.4,3.7,4.3,4.2,5.5,4.8,3.7,3.3,3.0,3.6,4.8][id]/Math.max(2,speed)))}
export function footstep(ctx,a,surface){if(!ctx||ctx.state!=='running'||!a.grounded||a.speed<2)return;let f=[190,94,135,210,155,120,100,150,180,245,165,110][a.id];if(surface==='mud')f*=.65;if(surface==='ice')f*=1.5;let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime,d=.055;o.type=a.id===5?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(32,f*.5),t+d);g.gain.setValueAtTime(.013,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d)}
