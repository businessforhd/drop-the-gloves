import type { Match, FighterState } from './state';

function createFighterHud(id: string, name: string, tag: string) {
  const panel = document.getElementById(id)!;
  panel.innerHTML = '<div class="fighter-name"><small></small><strong></strong></div>'+
    [['HP','health'],['STA','stamina'],['BAL','balance']].map(([label,kind])=>
      '<div class="stat '+kind+'"><span>'+label+'</span><div class="track"><i></i></div><b></b></div>').join('');
  panel.querySelector('.fighter-name small')!.textContent=tag;
  const title=panel.querySelector('strong')!;
  title.textContent=name;
  const bars=Array.from(panel.querySelectorAll<HTMLElement>('.track i'));
  const values=Array.from(panel.querySelectorAll<HTMLElement>('.stat b'));
  return (fighter: FighterState, nextName: string) => {
    if (title.textContent!==nextName) title.textContent=nextName;
    [fighter.health,fighter.stamina,fighter.balance].forEach((value,index)=>{
      const whole=Math.max(0,Math.min(100,Math.ceil(value)));
      const text=String(whole);
      if(values[index].textContent===text)return;
      values[index].textContent=text;
      bars[index].style.width=text+'%';
    });
  };
}

export function createHud(){
  const player=createFighterHud('player','HARBOR','YOU');
  const enemy=createFighterHud('enemy','IRON','CPU');
  const clock=document.getElementById('clock')!;
  return (match: Match)=>{
    player(match.player,'HARBOR');
    enemy(match.enemy,match.opponent);
    const remaining=Math.max(0,Math.ceil(match.time));
    const seconds=String(remaining%60).padStart(2,'0');
    const value=match.training?'∞':Math.floor(remaining/60)+':'+seconds;
    clock.classList.toggle('clock-low',!match.training&&remaining<=10);
    if(clock.textContent!==value)clock.textContent=value;
  };
}

export function menu(show:boolean,message?:string){
  document.getElementById('menu')!.hidden=!show;
  document.body.classList.toggle('in-fight',!show);
  if(message)document.getElementById('message')!.textContent=message;
}
