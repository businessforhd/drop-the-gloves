import { FightHighlight } from './fightHighlight';
import { FightRecap } from './fightRecap';
import { IceSpray } from './iceSpray';
import { RingsideCamera } from './ringsideCamera';
import { RematchChallenge, rematchDetails } from './rematchChallenge';
import { strikeStats } from './combat';
import { AdvancedSession, SignatureDrill, formatDrillProgress, loadDrillProgress, type DrillResult } from './signatureDrill';
import { createSignatureTell } from './signatureTell';
import { SkateMotion, skateClearance } from './skateMotion';
import { Career, opponents, quickOpponent, harborJersey, standardStance } from './career';
import { FightAudio } from './audio';

import './style.css';import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import {createRink} from './render';import {Character} from './character';import {setupPhysics,droppedGlove} from './physics';import {Match} from './state';import {Input} from './input';import {AI} from './ai';import {PunchBuffer,tickCombat,updateGrip,clinchCounter,advanceSweep,startSweep} from './combat';import {createHud,menu} from './ui';
async function main(){const r=createRink(document.querySelector('canvas')!);await setupPhysics(r.scene,r.ice);const a=new Character(r,'Harbor',new Color3(.08,.3,.7),-.60),b=new Character(r,'Iron',new Color3(.7,.08,.1),.60);const spray=new IceSpray(r), ringside=new RingsideCamera(r.camera), highlight=new FightHighlight(r,[a,b]);
let playerBrake=0,enemyBrake=0;
for(const side of [-1,1]){
 const glove=CreateBox('glove physics',{width:.27,height:.15,depth:.31},r.scene);
 glove.position.set(side*1.74,.34,.79);
 glove.visibility=0;
 const gloveMat=r.mat('discarded glove '+side,side<0?new Color3(.07,.16,.30):new Color3(.31,.07,.08));
 for(const [name,y,z,sx,sy,sz] of [['pad',0,.045,.25,.15,.22],['cuff',0,-.10,.23,.13,.16],['thumb',.015,.075,.12,.10,.16]] as const){
  const piece=CreateSphere('glove '+name,{diameter:1,segments:5},r.scene);
  piece.parent=glove;piece.position.set(name==='thumb'?.105:0,y,z);piece.scaling.set(sx,sy,sz);piece.material=gloveMat;
 }
 droppedGlove(r.scene,glove);
 const shaft=CreateBox('discarded stick shaft',{width:.036,height:.028,depth:1.43},r.scene);
 shaft.position.set(side*2.48,.027,.52);shaft.rotation.y=side*.62;
 shaft.material=r.mat('stick grip',new Color3(.15,.19,.25));
 const blade=CreateBox('stick blade',{width:.31,height:.025,depth:.075},r.scene);
 blade.parent=shaft;blade.position.set(side*.12,0,.68);blade.material=shaft.material;
}
a.setIdentity(harborJersey,standardStance);b.setIdentity(quickOpponent.jersey,quickOpponent.stance);const career=new Career(), audio=new FightAudio();
const firstRival=opponents[career.stage];
if(firstRival)b.setIdentity(firstRival.jersey,firstRival.stance);
const careerButton=document.getElementById('career')!;
const audioButton=document.getElementById('audio')!;
const careerStyle=document.getElementById('careerStyle')!;
const syncCareer=()=>{
 const opponent=opponents[career.stage];
 careerButton.textContent=opponent?'CAREER · '+opponent.name:'CAREER · CHAMPION';
 careerButton.setAttribute('aria-label',opponent?'Continue career against '+opponent.name:'Champion · Open career rivals');
 careerStyle.textContent=opponent?opponent.label+' · '+opponent.signature:'';
 careerStyle.hidden=!opponent;
 const rivalLabel=document.getElementById('careerRival')!;
 rivalLabel.textContent=opponent?.name??quickOpponent.name;
 rivalLabel.closest<HTMLElement>('.matchup')!.hidden=!opponent;
};
audioButton.onclick=()=>{audio.toggle();audioButton.textContent=audio.enabled?'Sound: On':'Sound: Off'};
syncCareer();
const showSignatureTell=createSignatureTell();
let rematchIndex:number|null=null;
let rematchChallenge:RematchChallenge|null=null;
const rematchGoal=document.getElementById('rematchGoal')!;
const rematchResult=document.getElementById('rematchResult')!;
const recapButton=document.getElementById('openRecap')!;
const recapMenu=document.getElementById('recapMenu')!;
const recapBack=document.getElementById('recapBack')!;
const watchHighlight=document.getElementById('watchHighlight')!;
const highlightOverlay=document.getElementById('highlightOverlay')!;
const highlightTitle=document.getElementById('highlightTitle')!;
const stopHighlight=document.getElementById('stopHighlight')!;
const highlightSeek=document.getElementById('highlightSeek') as HTMLInputElement;
const highlightSpeed=document.getElementById('highlightSpeed') as HTMLSelectElement;
const highlightTime=document.getElementById('highlightTime')!;
const highlightMarker=document.getElementById('highlightMarker')!;
const toggleHighlight=document.getElementById('toggleHighlight')!;
let highlightPaused=false;
const syncHighlight=()=>{
 highlightSeek.value=String(Math.round(highlight.time*1000));
 highlightTime.textContent=highlight.time.toFixed(2)+' / '+highlight.duration.toFixed(2)+' s';
 toggleHighlight.textContent=highlight.ended?'REPLAY':highlightPaused?'PLAY':'PAUSE';
};
const closeHighlight=()=>{
 highlight.stop();highlightOverlay.hidden=true;recapMenu.hidden=false;watchHighlight.focus();
};
stopHighlight.onclick=closeHighlight;
toggleHighlight.onclick=()=>{
 if(highlight.ended){highlight.seek(0);highlightPaused=false;}
 else highlightPaused=!highlightPaused;
 syncHighlight();
};
highlightSeek.oninput=()=>{
 highlightPaused=true;highlight.seek(Number(highlightSeek.value)/1000);syncHighlight();
};
document.getElementById('jumpHighlight')!.onclick=()=>{
 highlightPaused=true;highlight.seek(highlight.impactTime);syncHighlight();
};
watchHighlight.onclick=()=>{
 const title=highlight.start([m.player.pulled,m.enemy.pulled]);
 if(!title)return;
 spray.reset();ringside.reset();recapMenu.hidden=true;highlightTitle.textContent=title;
 highlightPaused=false;highlightSeek.max=String(Math.ceil(highlight.duration*1000));
 highlightMarker.style.left=highlight.impactTime/highlight.duration*100+'%';
 syncHighlight();
 highlightOverlay.hidden=false;toggleHighlight.focus();
};
let recap=new FightRecap();
recapButton.onclick=()=>{
 menu(false);document.body.classList.remove('in-fight');recapMenu.hidden=false;watchHighlight.hidden=!highlight.available;recapBack.focus();
};
recapBack.onclick=()=>{recapMenu.hidden=true;menu(true);recapButton.focus();};
const retryRematch=document.getElementById('retryRematch')!;
let careerFight=false, activeOpponent=quickOpponent, drill: SignatureDrill | null=null, drillIndex: number | null=null;
const trainingMenu=document.getElementById('trainingMenu')!;
const rivalMenu=document.getElementById('rivalMenu')!;
const rivalList=document.getElementById('rivalList')!;
const rivalStatus=document.getElementById('rivalStatus')!;
const rivalsBack=document.getElementById('rivalsBack')!;
const fightMode=document.getElementById('fightMode')!;
const rivalsButton=document.getElementById('rivals')!;
const drillSelect=document.getElementById('drillOpponent') as HTMLSelectElement;
const drillPanel=document.getElementById('drillPanel')!;
const advancedSelect=document.getElementById('advancedDrill') as HTMLInputElement;
let session: AdvancedSession | null=null;
const drillProgress=document.getElementById('drillProgress')!;
const drillSummary=document.getElementById('drillSummary')!;
const drillFeints=document.getElementById('drillFeints')!;
const drillAdvice=document.getElementById('drillAdvice')!;
const recentDrills=document.getElementById('recentDrills')!;
const drillHistory=document.getElementById('drillHistory')!;
const updateDrillHistory=()=>{
 recentDrills.hidden=!advancedSelect.checked;
 if(advancedSelect.checked){
  recentDrills.textContent=formatDrillProgress(loadDrillProgress(opponents[Number(drillSelect.value)].style));
 }
};
drillSelect.onchange=advancedSelect.onchange=updateDrillHistory;
const replayButton=document.getElementById('replayDrill')!;
const drillHeadline=document.getElementById('drillHeadline')!;
const drillDescription=document.getElementById('drillDescription')!;
const drillActions=document.getElementById('drillActions')!;
for(const [index,opponent] of opponents.entries()){
 drillSelect.add(new Option(opponent.name+' — '+opponent.signature,String(index)));
}
const showDrill=(headline:string,description:string,result?:DrillResult)=>{
 drillHeadline.textContent=headline;
 drillDescription.textContent=description;
 drillActions.hidden=!result||session!==null;
 if(result&&session)session.record(result);
};
const clearDrill=()=>{
 drill=null;drillIndex=null;session=null;drillPanel.hidden=true;
 drillSummary.hidden=true;drillProgress.hidden=true;
 drillPanel.classList.remove('session-summary');
 document.body.classList.remove('drilling');
};
const showSessionSummary=(finished:AdvancedSession)=>{
 m.active=false;
 document.body.classList.remove('in-fight');
 const report=finished.summary();
 drillHeadline.textContent='Session complete';
 drillDescription.textContent=report.timing;
 drillFeints.textContent=report.feints;
 drillHistory.textContent=report.history;
 drillAdvice.replaceChildren(...report.advice.map(tip=>{
  const item=document.createElement('li');item.textContent=tip;return item;
 }));
 drillSummary.hidden=false;
 drillActions.hidden=false;
 drillPanel.classList.add('session-summary');
 replayButton.textContent='RUN AGAIN';
 replayButton.focus();
};
const hud=createHud();
const m=new Match(),input=new Input(),ai=new AI(),punchBuffer=new PunchBuffer();const playerSkates=new SkateMotion(),enemySkates=new SkateMotion();let finish=0,dodgeTime=0,touchRetreat=0,dodgeReady=true,knockoutStarted=false;let paused=false,blockReady=true;const blockButton=document.getElementById("block")!;
const pullButton=document.getElementById("pull")!;
const grabButton=document.getElementById("grab")!;
const controls=document.getElementById("controls")!;
blockButton.onclick=()=>{input.breakRequested=true;};
pullButton.onclick=()=>{input.counter=true;};
const pauseMenu=document.getElementById("pauseMenu")!;const setPaused=(value:boolean)=>{paused=value;r.scene.physicsEnabled=!value;pauseMenu.hidden=!value;document.body.classList.toggle("paused",value);input.reset();blockReady=true;pullButton.hidden=blockButton.hidden=true;input.pending=null;punchBuffer.reset();};const resetBout=(training:boolean)=>{
 m.reset(training);
 recap=new FightRecap();highlight.reset();recapButton.hidden=recapMenu.hidden=highlightOverlay.hidden=true;
 m.opponent=activeOpponent.name;
 playerSkates.reset();enemySkates.reset();spray.reset();ringside.reset();playerBrake=enemyBrake=0;
 finish=dodgeTime=touchRetreat=0;dodgeReady=Math.abs(input.y)<=.75;knockoutStarted=false;
 a.resetMotion();b.resetMotion();ai.reset();
 a.root.position.set(-.60,0,0);b.root.position.set(.60,0,0);
 input.pending=null;input.counter=false;punchBuffer.reset();
};
const startAttempt=()=>{
 resetBout(true);
 drill=new SignatureDrill(activeOpponent.style,showDrill,session?.next()??null);
 drillProgress.hidden=!session;
 if(session)drillProgress.textContent='Attempt '+session.attempt+' / '+session.length;
};
const start=(training:boolean, ranked=false, selectedDrill:number|null=null, rival:number|null=null)=>{
 clearDrill();trainingMenu.hidden=true;rivalMenu.hidden=true;careerFight=ranked;rematchIndex=rival;
 fightMode.textContent=rival!==null?'REMATCH':training?'TRAINING':ranked?'CAREER':'QUICK FIGHT';
 audio.play(580,.25);setPaused(false);
 const index=selectedDrill??rival??(ranked?career.stage:null);
 activeOpponent=index===null?quickOpponent:opponents[index];
 b.setIdentity(activeOpponent.jersey,activeOpponent.stance);
 rematchChallenge=rival===null?null:new RematchChallenge(activeOpponent.style);
 rematchResult.hidden=retryRematch.hidden=true;
 rematchGoal.hidden=!rematchChallenge;
 if(selectedDrill!==null){
  drillIndex=selectedDrill;
  session=advancedSelect.checked?new AdvancedSession(activeOpponent.style):null;
  startAttempt();
  replayButton.textContent='REPLAY';
  drillPanel.hidden=false;
  document.body.classList.add('drilling');
 }else resetBout(training);
 menu(false);
};
const openRivals=()=>{
 m.active=false;setPaused(false);clearDrill();menu(false);
 document.body.classList.remove('in-fight');
 rivalStatus.textContent=career.stage===opponents.length?'Champion · All rivals unlocked':career.stage+' / '+opponents.length+' rivals defeated';
 rivalList.replaceChildren(...opponents.map((opponent,index)=>{
  const row=document.createElement('button');
  const identity=document.createElement('strong');
  const detail=document.createElement('small');
  const status=document.createElement('span');
  identity.textContent=opponent.name;
  const challenge=rematchDetails(opponent.style);
  detail.textContent=challenge.title+' · '+challenge.verb;
  const best=document.createElement('small');
  best.className='rival-best';
  best.textContent=challenge.best;
  status.textContent=index<career.stage?(challenge.cleared?'CLEARED':'REMATCH'):'LOCKED';
  row.disabled=index>=career.stage;
  row.append(identity,detail,best,status);
  row.onclick=()=>start(false,false,null,index);
  return row;
 }));
 rivalMenu.hidden=false;
 (rivalList.querySelector<HTMLButtonElement>('button:not(:disabled)')??rivalsBack).focus();
};
rivalsButton.onclick=openRivals;
retryRematch.onclick=()=>{if(rematchIndex!==null)start(false,false,null,rematchIndex);};
rivalsBack.onclick=()=>{rivalMenu.hidden=true;menu(true);rivalsButton.focus();};
careerButton.onclick=()=>career.stage<opponents.length?start(false,true):openRivals();document.getElementById('quick')!.onclick=()=>start(false);const openTraining=()=>{
 m.active=false;setPaused(false);clearDrill();menu(false);
 document.body.classList.remove('in-fight');trainingMenu.hidden=false;updateDrillHistory();drillSelect.focus();
};
document.getElementById('training')!.onclick=openTraining;
document.getElementById('trainingBack')!.onclick=()=>{trainingMenu.hidden=true;menu(true);};
document.getElementById('freeTraining')!.onclick=()=>start(true);
document.getElementById('startDrill')!.onclick=()=>{
 start(true,false,Number(drillSelect.value));
};
replayButton.onclick=()=>start(true,false,drillIndex);
document.getElementById('changeDrill')!.onclick=openTraining;document.getElementById('pause')!.onclick=()=>{if(m.active)setPaused(true)};document.getElementById('resume')!.onclick=()=>setPaused(false);document.getElementById('restart')!.onclick=()=>start(m.training,careerFight,drillIndex,rematchIndex);document.getElementById('exit')!.onclick=()=>{m.active=false;setPaused(false);clearDrill();rematchResult.hidden=retryRematch.hidden=recapButton.hidden=true;menu(true,'One rink. Two enforcers.');document.getElementById('quick')!.textContent='QUICK FIGHT'};let dynamic=true;try{dynamic=localStorage.getItem('dtg-camera')!=='classic'}catch{}const cameraButtons=['cameraMode','pauseCamera'];const syncCamera=()=>{for(const id of cameraButtons)document.getElementById(id)!.textContent='Camera: '+(dynamic?'Dynamic':'Classic')};for(const id of cameraButtons)document.getElementById(id)!.onclick=()=>{dynamic=!dynamic;try{localStorage.setItem('dtg-camera',dynamic?'dynamic':'classic')}catch{}syncCamera()};syncCamera();let high=false;r.setHighQuality(false);document.getElementById('quality')!.onclick=()=>{high=!high;r.engine.setHardwareScalingLevel(high?1:Math.max(1,devicePixelRatio));r.setHighQuality(high);document.getElementById('quality')!.textContent='Graphics: '+(high?'High':'Low')};window.addEventListener('resize',()=>r.engine.resize());let ui=0;r.engine.runRenderLoop(()=>{const dt=Math.min(.05,r.engine.getDeltaTime()/1000);
if(highlight.playing){
 if(!highlightPaused&&!highlight.ended){
  highlight.update(dt,Number(highlightSpeed.value));
  syncHighlight();
 }
 ringside.update(a.root.position,b.root.position,r.engine.getRenderWidth()/Math.max(1,r.engine.getRenderHeight()),dt,true,true,false,highlight.falling);
 r.scene.render();
 return;
}

if(!paused&&session?.tick(dt)){
 if(session.complete)showSessionSummary(session);
 else startAttempt();
}
if(m.active&&!paused&&finish===0){const p=m.player,e=m.enemy;drill?.prepare(p,e,dt);
const touchedEvade=input.evade;input.evade=false;
const dodgeInput=Math.abs(input.y)>.75||touchedEvade;
if(!dodgeInput)dodgeReady=true;
dodgeTime=Math.max(0,dodgeTime-dt);touchRetreat=Math.max(0,touchRetreat-dt);
if(dodgeInput&&dodgeReady&&!input.grab&&!input.block&&!p.attack&&p.stamina>=15){
  dodgeTime=.24;dodgeReady=false;p.stamina-=15;if(touchedEvade)touchRetreat=.44;
}
p.dodge=dodgeTime>0;
const ownGripHeld=p.grab;
const clinched=ownGripHeld||e.grab;
const blockEdge=input.block&&blockReady;
blockReady=!input.block;
p.block=input.block&&!clinched&&!p.attack&&!p.dodge&&p.stamina>=5;
const initialGap=Math.hypot(a.root.position.x-b.root.position.x,a.root.position.z-b.root.position.z);
updateGrip(p,e,input.grab,initialGap);
const counterPressed=input.counter||input.breakRequested||blockEdge&&clinched;
const playerCounter=input.breakRequested?'break':input.counter&&p.grab?'pull':e.grab?'break':'pull';
input.counter=input.breakRequested=false;
punchBuffer.step(p,input.pending,counterPressed||input.block||!!drill,dt,input.pendingArm);
input.pending=input.pendingArm=null;
const steer=p.attack?.35:p.grab||e.grab?.68:p.block?.55:1;
const auto=input.automatic&&input.x===0&&input.y===0;
const closeGap=p.grab||e.grab?.94:1.075;
const autoApproach=Math.min(1,Math.max(0,(initialGap-closeGap)*4));
const skateX=touchRetreat>0?-1:auto?autoApproach:input.x;
const skateZ=auto&&touchRetreat<=0?Math.max(-.55,Math.min(.55,(b.root.position.z-a.root.position.z)*2)):-input.y;
playerSkates.step(a.root.position,skateX*steer,skateZ*steer,dt,-2.5,b.root.position.x-skateClearance(a.root.position.z,b.root.position.z),1.65);
const dx=a.root.position.x-b.root.position.x,dz=a.root.position.z-b.root.position.z;
const pursuit=m.training?0:ai.skatingIntent(e,p,Math.hypot(dx,dz),activeOpponent);
const gapBefore=Math.max(.01,Math.hypot(dx,dz));
enemySkates.step(b.root.position,dx/gapBefore*pursuit,dz/gapBefore*pursuit,dt,a.root.position.x+skateClearance(a.root.position.z,b.root.position.z),2.5,activeOpponent.pace);
const distance=Math.hypot(a.root.position.x-b.root.position.x,a.root.position.z-b.root.position.z);
const applyCounter=(actor:typeof p,rival:typeof e,own:SkateMotion,other:SkateMotion,kind:'break'|'pull',side:number,sweep=false)=>{
 const speed=Math.hypot(other.vx-own.vx,other.vz-own.vz);
 if(!clinchCounter(actor,rival,kind,speed,sweep))return false;
 const x=dx/gapBefore*side,z=dz/gapBefore*side;
 if(kind==='break'){
  own.vx+=x*.58;own.vz+=z*.58;
  other.vx-=x*.45;other.vz-=z*.45;
 }else{
  const twist=other.vz<own.vz?-1:1;
  const lateral=sweep?1.80:1.25;
  other.vx+=(-z*twist+x*.24)*lateral;other.vz+=(x*twist+z*.24)*lateral;
  own.vx-=x*.18;own.vz-=z*.18;
 }
 audio.play(kind==='break'?155:83,.11);
 return true;
};
drill?.observeInput({block:input.block,dodge:dodgeInput,retreat:skateX<-.35,break:blockEdge||counterPressed});
const sweepWasActive=e.sweepWindup>0;
const brokeGrip=counterPressed&&applyCounter(p,e,playerSkates,enemySkates,playerCounter,1)&&playerCounter==='break';
const relativeSpeed=Math.hypot(playerSkates.vx-enemySkates.vx,playerSkates.vz-enemySkates.vz);
const enemyCounter=ai.update(e,p,dt,m.training,distance,rematchIndex??(careerFight?career.stage:1),input.grab,relativeSpeed,activeOpponent.style);
updateGrip(e,p,e.grab,distance);
let swept=false,enemyBrokeGrip=false;
if(advanceSweep(e,p,dt)){
 swept=applyCounter(e,p,enemySkates,playerSkates,'pull',-1,true);
}else if(enemyCounter==='pull'&&activeOpponent.style==='clinch'){
 startSweep(e,p);
}else if(enemyCounter){
 enemyBrokeGrip=applyCounter(e,p,enemySkates,playerSkates,enemyCounter,-1)&&enemyCounter==='break';
}
pullButton.hidden=!p.grab;
blockButton.hidden=!e.grab;
const enemyHadContact=e.hit,playerHadContact=p.hit;
const {playerLanded,enemyLanded}=tickCombat(p,e,dt,distance);
if(!m.training){
 recap.record(p,e,distance,!playerHadContact&&p.hit,!enemyHadContact&&e.hit,playerLanded,enemyLanded,brokeGrip,enemyBrokeGrip);
 if(p.down||e.down)highlight.mark(p.fellFromClinch||e.fellFromClinch?'Takedown replay':'Knockout replay',3);
 else if(playerLanded==='clean'||enemyLanded==='clean')highlight.mark('Impact replay',1+Math.max(p.impact,e.impact));
 else if(brokeGrip||enemyBrokeGrip)highlight.mark('Grip break replay',.7);
}
if(rematchChallenge){
 if(brokeGrip&&sweepWasActive)rematchChallenge.note('sweepBreak');
 if(!enemyHadContact&&e.hit){
  if(e.signature==='snap'&&enemyLanded==='blocked')rematchChallenge.note('snapBlock');
  if(e.signature==='hammer'&&p.dodge&&distance<=strikeStats(e).reach)rematchChallenge.note('hammerDodge');
  if(e.signature==='cold'&&distance>strikeStats(e).reach&&skateX<-.35)rematchChallenge.note('coldWhiff');
 }
 const objective=rematchChallenge.details.verb+' · '+rematchChallenge.progress();
 if(rematchGoal.textContent!==objective)rematchGoal.textContent=objective;
}
drill?.observeOutcome(e,enemyLanded,brokeGrip,swept,distance,p.dodge);
if(p.down||e.down){pullButton.hidden=blockButton.hidden=true;}
const impactX=distance>0?(a.root.position.x-b.root.position.x)/distance:-1;
const impactZ=distance>0?(a.root.position.z-b.root.position.z)/distance:0;
playerBrake=spray.brake(a.root.position,playerSkates,playerBrake);
enemyBrake=spray.brake(b.root.position,enemySkates,enemyBrake);
if(playerLanded==='clean'&&e.impact>.72)spray.burst(b.root.position,-impactX,-impactZ,7,1.6);
if(enemyLanded==='clean'&&p.impact>.72)spray.burst(a.root.position,impactX,impactZ,7,1.6);
if(playerLanded==='clean'||enemyLanded==='clean')ringside.hit(Math.max(p.impact,e.impact));
else if(playerLanded||enemyLanded)ringside.hit(.22);
if(p.grab||e.grab){
 const stretch=Math.max(0,distance-.93);
 const pull=stretch*(p.tug+e.tug)*dt*17;
 const twist=(p.tug-e.tug)*dt*.55;
 playerSkates.vx-=impactX*pull-impactZ*twist;
 playerSkates.vz-=impactZ*pull+impactX*twist;
 enemySkates.vx+=impactX*pull-impactZ*twist;
 enemySkates.vz+=impactZ*pull+impactX*twist;
}
if(!p.grab&&(ownGripHeld||p.gripLock>0))input.releaseLatch();
grabButton.classList.toggle('holding',p.grab);
const grabLabel=input.latched?'RELEASE':'GRAB';
if(grabButton.textContent!==grabLabel)grabButton.textContent=grabLabel;
controls.classList.toggle('one-hand',p.grab||e.grab);
if(playerLanded==='clean'){
 enemySkates.vx-=impactX*e.impact*.95;enemySkates.vz-=impactZ*e.impact*.95;
}
if(enemyLanded==='clean'){
 playerSkates.vx+=impactX*p.impact*.95;playerSkates.vz+=impactZ*p.impact*.95;
}
if(playerLanded==='clean'||enemyLanded==='clean')audio.play(72,.15);
else if(playerLanded||enemyLanded)audio.play(185,.065);if(m.training&&e.down&&!e.fellFromClinch){e.health=100;e.balance=100;e.down=false;}if(!m.training)m.time-=dt;if(p.down||e.down||m.time<=0){finish=p.down||e.down?3:.95;}}if(finish>0&&!paused){
for(const fighter of [m.player,m.enemy]){
 fighter.contactTime=Math.max(0,fighter.contactTime-dt);
 fighter.attack=Math.max(0,fighter.attack-dt);
 fighter.counterPose=Math.max(0,fighter.counterPose-dt);
 fighter.grab=false;fighter.tug=fighter.pulled=fighter.sweepWindup=0;
}
if(!knockoutStarted){
 if(m.player.down)playerSkates.step(a.root.position,0,0,dt,-2.5,2.5,1.35);
 if(m.enemy.down)enemySkates.step(b.root.position,0,0,dt,-2.5,2.5,1.35);
}
if(!m.player.down&&m.enemy.down){playerSkates.step(a.root.position,input.x,-input.y,dt,-2.5,2.5,1.35);}finish=Math.max(0,finish-dt);if(finish===0){const p=m.player,e=m.enemy;m.active=false;const result=p.down&&e.down?0:p.down?-1:e.down?1:Math.sign(p.health-e.health);
if(careerFight&&result>0){career.win();syncCareer()}
if(!m.training){recap.show(m.opponent,p,e,m.time);recapButton.hidden=false;}
const challengeResult=rematchChallenge?.finish(result>0,m.time);
if(challengeResult){rematchResult.textContent=challengeResult;rematchResult.hidden=retryRematch.hidden=false;}
audio.play(result>0?730:300,.35);
menu(true,result>0?(careerFight&&career.stage===opponents.length?'Career complete · Champion':e.fellFromClinch?'You win by takedown!':e.down?'You win by knockout!':'You win on points!'):result<0?(p.fellFromClinch?'Opponent wins by takedown':'Opponent wins'):'Draw');document.getElementById('quick')!.textContent=careerFight||rematchIndex!==null||m.training?'QUICK FIGHT':'FIGHT AGAIN'}}a.updateJersey(m.player.pulled);b.updateJersey(m.enemy.pulled);a.pose(m.player,b,playerSkates,paused?0:dt);
b.pose(m.enemy,a,enemySkates,paused?0:dt);
showSignatureTell(m.enemy,m.active&&!paused&&finish===0&&!drill?.advanced);
rematchGoal.hidden=!rematchChallenge||!m.active||paused||finish>0;
if(!paused&&!knockoutStarted&&finish>0&&finish<2.90&&(m.player.down||m.enemy.down)){
 knockoutStarted=true;
 const fall=(fighter:Character,opponent:Character,skates:SkateMotion,trip:boolean)=>{
  const slide=new Vector3(skates.vx,0,skates.vz);
  const away=fighter.root.position.subtract(opponent.root.position);
  away.y=0;
  const direction=trip&&slide.lengthSquared()>.05?slide.clone().normalize():away.normalize();
  fighter.knockout(direction,slide);
 };
 if(m.player.down)fall(a,b,playerSkates,m.player.fellFromClinch);
 if(m.enemy.down)fall(b,a,enemySkates,m.enemy.fellFromClinch);
}
const aspect=r.engine.getRenderWidth()/Math.max(1,r.engine.getRenderHeight());
if(!paused){
 spray.step(dt);
 ringside.update(a.root.position,b.root.position,aspect,dt,dynamic,m.active,
  m.player.attack>0||m.enemy.attack>0,m.player.down||m.enemy.down,!document.getElementById('menu')!.hidden);
}
ui+=dt;if(ui>.1){hud(m);ui=0}r.scene.render();if(m.active&&!paused&&!m.training)highlight.record(dt,[m.player.pulled,m.enemy.pulled]);})}main().catch(e=>{console.error(e);menu(true,'Initialization failed: '+String(e))});if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(new URL('offline.js', document.baseURI)).catch(error => {
      console.warn('Offline installation failed', error);
    });
  });
}
