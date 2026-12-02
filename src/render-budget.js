// Rendering-only quality controller: no simulation, collision or network state.
export class RenderBudget {
 constructor(){this.scale=1;this.slow=0;this.fast=0}
 sample(ms,elapsed,enabled=true){
  if(!enabled){this.scale=1;this.slow=0;this.fast=0;return this.scale}
  if(!Number.isFinite(ms)||!Number.isFinite(elapsed)||elapsed<=0||elapsed>.15){this.slow=0;this.fast=0;return this.scale}
  if(ms>29){this.slow+=elapsed;this.fast=0}
  else if(ms<19){this.fast+=elapsed;this.slow=0}
  else {this.slow=0;this.fast=0}
  if(this.slow>=1.5){this.scale=Math.max(.6,Math.round((this.scale-.1)*100)/100);this.slow=0}
  if(this.fast>=5){this.scale=Math.min(1,Math.round((this.scale+.05)*100)/100);this.fast=0}
  return this.scale
 }
}
export function particleBudget(cap,scale,reduced=false){return Math.max(1,Math.min(cap,Math.floor(cap*scale),reduced?180:cap))}
