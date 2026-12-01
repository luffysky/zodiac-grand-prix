import assert from 'node:assert/strict';import {installTouchGuards} from './controls.js';
export const touchTests=[];
const listeners={};const root={dataset:{},addEventListener(n,f,o){(listeners[n]??=[]).push({f,o})}};
installTouchGuards(root);installTouchGuards(root);
assert.equal(root.dataset.touchGuard,'on');
for(const n of ['contextmenu','selectstart','dragstart','copy','cut']){assert.equal(listeners[n].length,1);let stopped=false;listeners[n][0].f({cancelable:true,preventDefault(){stopped=true}});assert(stopped)}
let blocked=false;listeners.touchmove[0].f({cancelable:true,target:{closest:()=>true},preventDefault(){blocked=true}});assert(blocked);assert.equal(listeners.touchmove[0].o.passive,false);
blocked=false;listeners.touchmove[0].f({cancelable:true,target:{closest:()=>false},preventDefault(){blocked=true}});assert(!blocked);
touchTests.push({name:'game-only contextmenu, selection, drag and touchmove prevention; idempotent installation',result:'PASS'});
