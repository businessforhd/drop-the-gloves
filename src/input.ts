import type { Punch } from './state';

const punches: Record<string, Punch> = { j:'jab', k:'left', i:'right', u:'upper' };
const clamp = (value: number) => Math.max(-1,Math.min(1,value));

export class Input {
  x=0;
  y=0;
  grab=false;
  block=false;
  counter=false;
  pending: Punch | null=null;
  private keys=new Set<string>();
  private stickId: number | null=null;
  private strikeId: number | null=null;
  private held = {grab:null as number|null, block:null as number|null};
  private touchX=0;
  private touchY=0;
  private knob: HTMLElement;

  constructor(){
    const stick=document.querySelector<HTMLElement>('#stick')!;
    this.knob=stick.querySelector('i')!;
    let centerX=0,centerY=0,travel=1;
    const move=(event:PointerEvent)=>{
      if(event.pointerId!==this.stickId)return;
      this.touchX=clamp((event.clientX-centerX)/travel);
      this.touchY=clamp((event.clientY-centerY)/travel);
      this.knob.style.transform='translate('+this.touchX*travel+'px,'+this.touchY*travel+'px)';
      this.sync();
    };
    stick.onpointerdown=event=>{
      if(this.stickId!==null||!this.active())return;
      event.preventDefault();
      const rect=stick.getBoundingClientRect();
      centerX=rect.left+rect.width*.5;
      centerY=rect.top+rect.height*.5;
      travel=Math.max(16,(rect.width-this.knob.offsetWidth)*.5-4);
      this.stickId=event.pointerId;
      stick.setPointerCapture(event.pointerId);
      move(event);
    };
    stick.onpointermove=move;
    stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=event=>{
      if(event.pointerId!==this.stickId)return;
      this.stickId=null;
      this.touchX=this.touchY=0;
      this.knob.style.transform='';
      this.sync();
    };

    const strike=document.querySelector<HTMLElement>('#strike')!;
    let startX=0,startY=0,swipe=25;
    strike.onpointerdown=event=>{
      if(this.strikeId!==null||!this.active())return;
      event.preventDefault();
      this.strikeId=event.pointerId;
      startX=event.clientX;
      startY=event.clientY;
      swipe=Math.max(17,strike.clientWidth*.24);
      strike.setPointerCapture(event.pointerId);
    };
    strike.onpointerup=event=>{
      if(event.pointerId!==this.strikeId)return;
      this.strikeId=null;
      if(!this.active())return;
      const dx=event.clientX-startX,dy=event.clientY-startY;
      this.pending=dy < -swipe && Math.abs(dy)>Math.abs(dx) ? 'upper' :
        dx > swipe ? 'right' : dx < -swipe ? 'left' : 'jab';
    };
    strike.onpointercancel=strike.onlostpointercapture=event=>{
      if(event.pointerId===this.strikeId)this.strikeId=null;
    };

    for(const key of ['grab','block'] as const){
      const button=document.getElementById(key)!;
      button.onpointerdown=event=>{
        if(this.held[key]!==null||!this.active())return;
        event.preventDefault();
        this.held[key]=event.pointerId;
        button.setPointerCapture(event.pointerId);
        this.sync();
      };
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=event=>{
        if(event.pointerId!==this.held[key])return;
        this.held[key]=null;
        this.sync();
      };
    }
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
      if(Object.prototype.hasOwnProperty.call(punches,key)&&!event.repeat)this.pending=punches[key];
    });
    window.addEventListener('keyup',event=>{
      if(this.keys.delete(event.key.toLowerCase()))this.sync();
    });
    window.addEventListener('blur',()=>this.reset());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.reset();
    });
  }

  reset(){
    this.keys.clear();
    this.stickId=this.strikeId=this.held.grab=this.held.block=null;
    this.touchX=this.touchY=0;
    this.counter=false;
    this.pending=null;
    this.knob.style.transform='';
    this.sync();
  }

  private active(){
    return document.body.classList.contains('in-fight')&&!document.body.classList.contains('paused');
  }

  private sync(){
    this.x=clamp(this.touchX+Number(this.keys.has('d'))-Number(this.keys.has('a')));
    this.y=clamp(this.touchY+Number(this.keys.has('s'))-Number(this.keys.has('w')));
    this.grab=this.held.grab!==null||this.keys.has('g');
    this.block=this.held.block!==null||this.keys.has('l');
  }
}
