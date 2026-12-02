// Analog joystick: one pointer per stick, independent of action-button pointers.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function joystickVector(dx,dy,radius,deadzone=.14){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(radius)||radius<=0)return {x:0,y:0};
 let x=dx/radius,y=dy/radius,m=Math.hypot(x,y);if(m<=deadzone)return {x:0,y:0};
 let mag=clamp((m-deadzone)/(1-deadzone),0,1);return {x:x/m*mag,y:y/m*mag}
}
export function driveInput(stick,keyboard={},autoRun=false){
 let x=clamp(Number(stick.x)||0,-1,1),y=clamp(Number(stick.y)||0,-1,1);
 let steer=(keyboard.right?1:0)-(keyboard.left?1:0);
 if(!keyboard.left&&!keyboard.right)steer=Math.abs(x)<.06?0:x;
 const brake=!!keyboard.brake||y>.18;
 return {steer,brake,throttle:!brake&&(autoRun||!!keyboard.throttle||y<-.18)}
}
export function bindJoystick(base,knob,{enabled=()=>true,onChange=()=>{},floating=()=>false}={}){
 let pointer=null,value={x:0,y:0},anchor=null;const hint=base.querySelector('[data-stick-hint]');
 function draw(x,y){let rect=base.getBoundingClientRect(),radius=Math.min(rect.width,rect.height)*.33;knob.style.transform='translate('+x*radius+'px,'+y*radius+'px)';base.dataset.active=pointer===null?'false':'true';
 if(hint)hint.textContent=y<-.18?'跑步':y>.18?'煞車／倒退':Math.abs(x)>.06?'轉向':'滑動控制';
 }
 function update(e){const r=base.getBoundingClientRect();const center=anchor||{x:r.left+r.width/2,y:r.top+r.height/2};value=joystickVector(e.clientX-center.x,e.clientY-center.y,Math.min(r.width,r.height)*.35);draw(value.x,value.y);onChange({...value})}
 function reset(){let old=pointer;pointer=null;anchor=null;base.style.removeProperty('--anchor-x');base.style.removeProperty('--anchor-y');value={x:0,y:0};draw(0,0);onChange({...value});if(old!==null)try{if(base.hasPointerCapture(old))base.releasePointerCapture(old)}catch{}}
 base.addEventListener('pointerdown',e=>{if(!enabled()||pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();pointer=e.pointerId;if(floating()){const r=base.getBoundingClientRect();anchor={x:e.clientX,y:e.clientY};base.style.setProperty('--anchor-x',(anchor.x-r.left-r.width/2)+'px');base.style.setProperty('--anchor-y',(anchor.y-r.top-r.height/2)+'px')}try{base.setPointerCapture(pointer)}catch{}update(e)});
 base.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;e.preventDefault();update(e)});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])base.addEventListener(type,e=>{if(pointer===e.pointerId)reset()});
 return {read:()=>({...value}),reset,active:()=>pointer!==null};
}

// Block iOS long-press selection/callout on the actual game control surface.
// Do not prevent the first touchstart globally: that would break buttons and
// accessibility activation. Pointer capture owns drag; touchmove is cancelled
// only for game controls. Outside this surface, normal browser behavior remains.
export function installTouchGuards(root){
 if(!root||root.dataset.touchGuard==='on')return;
 root.dataset.touchGuard='on';
 const prevent=e=>{if(e.cancelable)e.preventDefault()};
 for(const name of ['contextmenu','selectstart','dragstart','copy','cut'])root.addEventListener(name,prevent,{capture:true});
 root.addEventListener('touchmove',e=>{if(e.target.closest('.touch,#routePrompt,#skillPrompt'))prevent(e)},{passive:false,capture:true});
}
