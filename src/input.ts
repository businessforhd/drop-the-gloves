import type { Punch } from './state';

const punches: Record<string, Punch> = { j:'jab', k:'left', i:'right', u:'upper' };
type Hand = 0 | 1;
type Finger = { id:number; x:number; y:number; consumed:boolean };

export class Input {
  x=0;
  y=0;
  grab=false;
  block=false;
  counter=false;
  breakRequested=false;
  evade=false;
  pending: Punch | null=null;
  pendingArm: Hand | null=null;
  automatic=matchMedia('(pointer: coarse)').matches;
  latched=false;
  private keys=new Set<string>();
  private fingers: [Finger|null,Finger|null]=[null,null];

  constructor(){
    const controls=document.getElementById('controls')!;
    const zones=[document.getElementById('leftHand')!,document.getElementById('rightHand')!] as const;
    const refresh=()=>{
      this.sync();
      controls.classList.toggle('two-hand-guard',!!this.fingers[0]&&!!this.fingers[1]);
      zones.forEach((zone,i)=>zone.classList.toggle('held',this.fingers[i]!==null));
    };
    zones.forEach((zone,index)=>{
      const hand=index as Hand;
      zone.onpointerdown=event=>{
        if(this.fingers[hand]||!this.active())return;
        event.preventDefault();
        if(event.pointerType==='touch')this.automatic=true;
        this.fingers[hand]={id:event.pointerId,x:event.clientX,y:event.clientY,consumed:false};
        zone.setPointerCapture(event.pointerId);
        const left=this.fingers[0],right=this.fingers[1];
        if(left&&right){
          left.consumed=right.consumed=true;
          this.pending=null;this.pendingArm=null;
        }
        refresh();
      };
      zone.onpointermove=event=>{
        const finger=this.fingers[hand];
        if(!finger||finger.id!==event.pointerId||finger.consumed||!this.active())return;
        const dx=event.clientX-finger.x,dy=event.clientY-finger.y;
        if(dy>22&&dy>Math.abs(dx)){
          finger.consumed=true;
          this.evade=true;
        }
      };
      zone.onpointerup=event=>{
        const finger=this.fingers[hand];
        if(!finger||finger.id!==event.pointerId)return;
        this.fingers[hand]=null;
        if(!finger.consumed&&this.active()){
          const dx=event.clientX-finger.x,dy=event.clientY-finger.y;
          const threshold=22;
          if(dy>threshold&&dy>Math.abs(dx))this.evade=true;
          else {
            this.pending=dy < -threshold&&-dy>Math.abs(dx)?'upper':
              Math.abs(dx)>threshold?(hand===0?'left':'right'):'jab';
            this.pendingArm=hand;
          }
        }
        refresh();
      };
      zone.onpointercancel=zone.onlostpointercapture=event=>{
        if(this.fingers[hand]?.id!==event.pointerId)return;
        this.fingers[hand]=null;refresh();
      };
    });
    document.getElementById('grab')!.onclick=()=>{
      if(!this.active())return;
      this.latched=!this.latched;
      this.sync();
    };
    window.addEventListener('keydown',event=>{
      if(!this.active())return;
      const key=event.key.toLowerCase();
      if(event.code==='Space'){
        event.preventDefault();
        if(!event.repeat)this.counter=true;
      }
      if(key.length===1&&'wasdgl'.includes(key)){
        event.preventDefault();
        this.keys.add(key);
        this.sync();
      }
      if(Object.prototype.hasOwnProperty.call(punches,key)&&!event.repeat){
        this.pending=punches[key];this.pendingArm=null;
      }
    });
    window.addEventListener('keyup',event=>{
      if(this.keys.delete(event.key.toLowerCase()))this.sync();
    });
    this.clearPointers=refresh;
    window.addEventListener('blur',()=>this.reset());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
  }

  private clearPointers:()=>void;

  releaseLatch(){
    this.latched=false;this.sync();
  }

  reset(){
    this.keys.clear();this.fingers=[null,null];
    this.latched=this.counter=this.breakRequested=this.evade=false;
    this.pending=this.pendingArm=null;
    this.clearPointers();
  }

  private active(){
    return document.body.classList.contains('in-fight')&&!document.body.classList.contains('paused');
  }

  private sync(){
    this.x=Number(this.keys.has('d'))-Number(this.keys.has('a'));
    this.y=Number(this.keys.has('s'))-Number(this.keys.has('w'));
    this.grab=this.latched||this.keys.has('g');
    this.block=!!this.fingers[0]&&!!this.fingers[1]||this.keys.has('l');
  }
}
