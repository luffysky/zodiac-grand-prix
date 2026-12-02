import assert from 'node:assert/strict';import {joystickVector,driveInput,bindJoystick} from './controls.js';import {Race} from './simulation.js';
export const controlTests=[];function test(name,f){f();controlTests.push({name,result:'PASS'})}
test('analog joystick deadzone, bounds, diagonal steering and up/down semantics',()=>{assert.deepEqual(joystickVector(0,0,50),{x:0,y:0});assert.deepEqual(joystickVector(2,1,50),{x:0,y:0});let v=joystickVector(100,-100,50);assert(Math.abs(Math.hypot(v.x,v.y)-1)<1e-8);let i=driveInput(v);assert(i.steer>.6&&i.throttle&&!i.brake);assert(driveInput(joystickVector(0,70,50),{},true).brake);assert(!driveInput(joystickVector(0,70,50),{},true).throttle);assert.equal(driveInput({x:0,y:0}).throttle,false);assert.equal(driveInput({x:0,y:0},{},true).throttle,true)});
test('joystick movement drives real race physics; neutral, run, brake and reverse',()=>{const r=new Race({mode:'trial',selected:0,assist:false,autoRun:false}),a=r.player;let q=r.track.main.at(35);Object.assign(a,{x:q.x,y:q.y,z:q.z,h:q.h,vh:q.h,s:q.s,progress:q.s,speed:0});for(let i=0;i<20;i++)r.step({0:driveInput({x:0,y:0})});assert(a.speed===0);for(let i=0;i<75;i++)r.step({0:driveInput({x:0,y:-1})});assert(a.speed>4&&a.progress>35);for(let i=0;i<160;i++)r.step({0:driveInput({x:0,y:1})});assert(a.reversing&&a.reverseSpeed>0);r.step({0:driveInput({x:0,y:0})});assert(!a.reversing)});
test('keyboard stays compatible and brake overrides automatic running',()=>{let i=driveInput({x:.65,y:-.6},{left:true},false);assert.equal(i.steer,-1);assert(i.throttle);assert.deepEqual(driveInput({x:0,y:0},{brake:true,throttle:true},true),{steer:0,brake:true,throttle:false})});

test('floating joystick anchors at touch, ignores second pointer and resets on cancel',()=>{
 const handlers={},props=new Map(),captured=new Set(),base={dataset:{},style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)},querySelector:()=>null,getBoundingClientRect:()=>({left:10,top:20,width:120,height:120}),addEventListener:(k,f)=>handlers[k]=f,setPointerCapture:i=>captured.add(i),hasPointerCapture:i=>captured.has(i),releasePointerCapture:i=>captured.delete(i)},knob={style:{}};
 const j=bindJoystick(base,knob,{floating:()=>true});
 const send=(type,id,x,y)=>handlers[type]({pointerId:id,pointerType:'touch',clientX:x,clientY:y,preventDefault(){}});
 send('pointerdown',1,40,100);assert.deepEqual(j.read(),{x:0,y:0});assert(j.active());assert.equal(props.get('--anchor-x'),'-30px');
 send('pointermove',1,75,65);assert(j.read().x>.5&&j.read().y<-.5);
 const before=j.read();send('pointerdown',2,100,30);send('pointermove',2,15,25);send('pointerup',2,15,25);assert.deepEqual(j.read(),before);
 send('pointercancel',1,75,65);assert(!j.active());assert.deepEqual(j.read(),{x:0,y:0});assert.equal(props.size,0);assert.equal(captured.size,0);
});
test('fixed joystick retains center-relative input and releases on lost capture',()=>{
 const h={},base={dataset:{},style:{removeProperty(){}},querySelector:()=>null,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),addEventListener:(k,f)=>h[k]=f,setPointerCapture(){},hasPointerCapture:()=>false};
 const j=bindJoystick(base,{style:{}});h.pointerdown({pointerId:1,pointerType:'touch',clientX:80,clientY:50,preventDefault(){}});assert(j.read().x>.7);h.lostpointercapture({pointerId:1});assert.deepEqual(j.read(),{x:0,y:0});
});
test('direction buttons combine steering and throttle; brake wins over auto run',()=>{
 const zero={x:0,y:0};assert.deepEqual(driveInput(zero,{left:true,throttle:true}),{steer:-1,brake:false,throttle:true});
 assert.deepEqual(driveInput(zero,{right:true,brake:true},true),{steer:1,brake:true,throttle:false});
 assert.equal(driveInput(zero,{left:true,right:true},true).steer,0);
});
