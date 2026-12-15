import type {Punch} from './state';
export class Input {x=0;y=0;grab=false;block=false;counter=false;pending:Punch|null=null;constructor(){const stick=document.querySelector<HTMLElement>('#stick')!, knob=stick.querySelector('i')!;let id=-1;const move=(e:PointerEvent)=>{const r=stick.getBoundingClientRect();this.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/45));this.y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/45));knob.style.transform='translate('+this.x*32+'px,'+this.y*32+'px)'};stick.onpointerdown=e=>{id=e.pointerId;stick.setPointerCapture(id);move(e)};stick.onpointermove=e=>{if(e.pointerId===id)move(e)};stick.onpointerup=stick.onpointercancel=()=>{id=-1;this.x=this.y=0;knob.style.transform=''};const strike=document.querySelector<HTMLElement>('#strike')!;let sx=0,sy=0;const punch=(x:number,y:number)=>{const dx=x-sx,dy=y-sy;this.pending=dy<-25&&Math.abs(dy)>Math.abs(dx)?'upper':dx>25?'right':dx<-25?'left':'jab'};let finger:number|null=null;strike.addEventListener('touchstart',e=>{e.preventDefault();if(finger!==null)return;const t=e.changedTouches[0];finger=t.identifier;sx=t.clientX;sy=t.clientY},{passive:false});strike.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});strike.addEventListener('touchend',e=>{e.preventDefault();for(const t of Array.from(e.changedTouches)){if(t.identifier===finger){punch(t.clientX,t.clientY);finger=null}}},{passive:false});strike.addEventListener('touchcancel',e=>{e.preventDefault();finger=null},{passive:false});strike.onpointerdown=e=>{if(e.pointerType==='touch')return;e.preventDefault();sx=e.clientX;sy=e.clientY;strike.setPointerCapture(e.pointerId)};strike.onpointerup=e=>{if(e.pointerType==='touch')return;e.preventDefault();punch(e.clientX,e.clientY)};for(const k of ['grab','block'] as const){const b=document.getElementById(k)!;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);this[k]=true};b.onpointerup=b.onpointercancel=()=>{this[k]=false}};const keys=new Set<string>();
const movement=()=>{
  this.x=Number(keys.has('d'))-Number(keys.has('a'));
  this.y=Number(keys.has('s'))-Number(keys.has('w'));
  this.grab=keys.has('g');
  this.block=keys.has('l');
};
const punches:Record<string,Punch>={j:'jab',k:'left',i:'right',u:'upper'};
window.addEventListener('keydown',event=>{
  if(!document.body.classList.contains('in-fight')||document.body.classList.contains('paused'))return;
  const key=event.key.toLowerCase();
  if(event.code==='Space'){event.preventDefault();if(!event.repeat)this.counter=true;}
  if('wasdgl'.includes(key)&&key.length===1){event.preventDefault();keys.add(key);movement()}
  if(Object.prototype.hasOwnProperty.call(punches,key)&&!event.repeat)this.pending=punches[key];
});
window.addEventListener('keyup',event=>{if(keys.delete(event.key.toLowerCase()))movement()});
window.addEventListener('blur',()=>{keys.clear();this.counter=false;this.x=this.y=0;this.grab=this.block=false;this.pending=null})}}