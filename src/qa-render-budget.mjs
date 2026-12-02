import assert from 'node:assert/strict';
import {RenderBudget,particleBudget,spatialBatches,animationInterval} from './render-budget.js';
export const renderBudgetTests=[];
function test(name,fn){fn();renderBudgetTests.push({name,result:'PASS'})}
test('adaptive resolution lowers under sustained load, recovers slowly, respects bounds and opt-out',()=>{
 const b=new RenderBudget();
 for(let i=0;i<20;i++)b.sample(40,.05);assert.equal(b.scale,1);
 for(let i=0;i<200;i++)b.sample(40,.05);assert.equal(b.scale,.6);
 for(let i=0;i<80;i++)b.sample(16,.05);assert.equal(b.scale,.6);
 for(let i=0;i<30;i++)b.sample(16,.05);assert.equal(b.scale,.65);
 for(let i=0;i<2000;i++)b.sample(16,.05);assert.equal(b.scale,1);
 b.sample(40,2);assert.equal(b.scale,1);for(let i=0;i<40;i++)b.sample(40,.05);assert(b.scale<1);assert.equal(b.sample(40,.05,false),1);
});
test('cosmetic particle budget and animation intervals preserve player update rate',()=>{
 assert.equal(particleBudget(650,.6),390);assert.equal(particleBudget(650,1,true),180);
 assert.equal(animationInterval(100,.6,true),0);assert.equal(animationInterval(10,.6),0);assert.equal(animationInterval(32,1),1/30);assert.equal(animationInterval(50,.6),1/15);
});
test('decorative batches partition signed world coordinates without losing instances',()=>{
 const a=[[0,0,0],[31,0,31],[32,0,0],[-1,0,0],[0,0,-1]];
 const groups=spatialBatches(a);assert.equal(groups.length,4);assert.equal(groups.flat().length,a.length);assert(groups[0].includes(a[1]));assert.deepEqual(new Set(groups.flat()),new Set(a));
});
console.log('Render budget QA: '+renderBudgetTests.length+' tests PASS');
