import assert from 'node:assert/strict';import {joystickVector,driveInput,bindJoystick} from './controls.js';import {Race} from './simulation.js';
export const controlTests=[];function test(name,f){f();controlTests.push({name,result:'PASS'})}
test('analog joystick deadzone, bounds, diagonal steering and up/down semantics',()=>{assert.deepEqual(joystickVector(0,0,50),{x:0,y:0});assert.deepEqual(joystickVector(2,1,50),{x:0,y:0});let v=joystickVector(100,-100,50);assert(Math.abs(Math.hypot(v.x,v.y)-1)<1e-8);let i=driveInput(v);assert(i.steer>.6&&i.throttle&&!i.brake);assert(driveInput(joystickVector(0,70,50),{},true).brake);assert(!driveInput(joystickVector(0,70,50),{},true).throttle);assert.equal(driveInput({x:0,y:0}).throttle,false);assert.equal(driveInput({x:0,y:0},{},true).throttle,true)});
test('joystick movement drives real race physics; neutral, run, brake and reverse',()=>{const r=new Race({mode:'trial',selected:0,assist:false,autoRun:false}),a=r.player;let q=r.track.main.at(35);Object.assign(a,{x:q.x,y:q.y,z:q.z,h:q.h,vh:q.h,s:q.s,progress:q.s,speed:0});for(let i=0;i<20;i++)r.step({0:driveInput({x:0,y:0})});assert(a.speed===0);for(let i=0;i<75;i++)r.step({0:driveInput({x:0,y:-1})});assert(a.speed>4&&a.progress>35);for(let i=0;i<160;i++)r.step({0:driveInput({x:0,y:1})});assert(a.reversing&&a.reverseSpeed>0);r.step({0:driveInput({x:0,y:0})});assert(!a.reversing)});
test('keyboard stays compatible and brake overrides automatic running',()=>{let i=driveInput({x:.65,y:-.6},{left:true},false);assert.equal(i.steer,-1);assert(i.throttle);assert.deepEqual(driveInput({x:0,y:0},{brake:true,throttle:true},true),{steer:0,brake:true,throttle:false})});

test('floating joystick anchors on first touch and releases without stuck movement',()=>{
 const listeners={},base={dataset:{},querySelector:()=>null,getBoundingClientRect:()=>({left:0,top:0,width:140,height:140}),addEventListener:(n,f)=>listeners[n]=f,setPointerCapture(){},hasPointerCapture:()=>false},knob={style:{}};
 const j=bindJoystick(base,knob,{floating:()=>true});
 const e=(x,y,id=1)=>({clientX:x,clientY:y,pointerId:id,pointerType:'touch',preventDefault(){}});
 listeners.pointerdown(e(25,90));assert.deepEqual(j.read(),{x:0,y:0});
 listeners.pointermove(e(25,40));assert(driveInput(j.read()).throttle);
 listeners.pointermove(e(100,90,2));assert(driveInput(j.read()).throttle);
 listeners.pointercancel(e(25,40));assert.deepEqual(j.read(),{x:0,y:0});assert(!j.active());
});
test('mobile direction buttons support simultaneous steer and throttle; brake wins',()=>{
 assert.deepEqual(driveInput({x:0,y:0},{right:true,throttle:true}),{steer:1,throttle:true,brake:false});
 assert.deepEqual(driveInput({x:0,y:0},{left:true,throttle:true,brake:true}),{steer:-1,throttle:false,brake:true});
});
