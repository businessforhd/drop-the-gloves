import { jerseyFabric, loftGear } from './hockeyGear';
import type { SkateMotion } from './skateMotion';
import { strikeStats, sweepWindupDuration } from './combat';
import { standardStance, type Jersey, type Stance } from './career';
import {hockeyRagdoll} from './hockeyRagdoll';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import type {Rink} from './render';import type {FighterState} from './state';
export class Character {root:TransformNode;arms:TransformNode[]=[];elbows:TransformNode[]=[];legs:TransformNode[]=[];private knees:TransformNode[]=[];private skates:TransformNode[]=[];private blades:Mesh[]=[];private jerseyFold:Mesh;private gripWeight=0;private headPivot:TransformNode;
private stance=standardStance;
private kitMaterials!: { jersey: StandardMaterial; trim: StandardMaterial; helmet: StandardMaterial; panels: StandardMaterial };
private badgeTexture!: DynamicTexture;

setIdentity(kit: Jersey, stance: Stance) {
 this.stance = stance;
 this.kitMaterials.jersey.diffuseColor = Color3.FromHexString('#'+kit.primary.toString(16).padStart(6,'0'));
 this.kitMaterials.panels.diffuseColor=this.kitMaterials.jersey.diffuseColor.scale(.65);
 this.kitMaterials.trim.diffuseColor = Color3.FromHexString('#'+kit.trim.toString(16).padStart(6,'0'));
 this.kitMaterials.helmet.diffuseColor = Color3.FromHexString('#'+kit.helmet.toString(16).padStart(6,'0'));
 const ctx=this.badgeTexture.getContext();
 ctx.clearRect(0,0,128,128);
 ctx.fillStyle='#'+kit.trim.toString(16).padStart(6,'0');
 ctx.beginPath();
 switch(kit.crest){
  case 'bars':
   ctx.fillRect(33,20,15,29);ctx.fillRect(56,13,15,36);ctx.fillRect(79,20,15,29);
   break;
  case 'ring':
   ctx.arc(64,32,21,0,Math.PI*2);
   ctx.arc(64,32,11,0,Math.PI*2,true);
   ctx.fill();
   break;
  case 'peaks':
   ctx.moveTo(30,51);ctx.lineTo(57,12);ctx.lineTo(69,29);
   ctx.lineTo(80,18);ctx.lineTo(99,51);ctx.lineTo(78,45);
   ctx.lineTo(66,52);ctx.lineTo(57,34);ctx.closePath();ctx.fill();
   break;
  case 'diamond':
   ctx.moveTo(64,8);ctx.lineTo(91,32);ctx.lineTo(64,54);
   ctx.lineTo(37,32);ctx.closePath();ctx.fill();
   break;
 }
 ctx.font='bold 62px Arial';
 const numberWidth=ctx.measureText(kit.number).width;
 const accent=ctx.fillStyle;
 ctx.fillStyle='#162435';ctx.fillText(kit.number,(128-numberWidth)/2+2,113);
 ctx.fillStyle=accent;ctx.fillText(kit.number,(128-numberWidth)/2,111);
 this.badgeTexture.update();
}

replayNodes(){
 return [this.root,this.headPivot,...this.arms,...this.elbows,...this.legs,...this.knees,...this.skates];
}
trackRagdoll(enabled:boolean){this.rag?.setTracking(enabled);}
updateJersey(tension:number){
 this.jerseyFold.setEnabled(tension>0);
 this.jerseyFold.position.z=.16+tension*.065;
 this.jerseyFold.scaling.z=.17+tension*.12;
}
private jerseyGripPoint(){
 this.root.computeWorldMatrix(true);
 return Vector3.TransformCoordinates(new Vector3(.17,1.48,this.jerseyFold.position.z+.08),this.root.getWorldMatrix());
}private rag:ReturnType<typeof hockeyRagdoll>|null=null;knockout(direction:Vector3, momentum=Vector3.Zero()){
 if(this.rag)return;
 const pitchAxis=new Vector3(Math.cos(this.root.rotation.y),0,-Math.sin(this.root.rotation.y));
 const tumble=Vector3.Cross(Vector3.Up(),direction).scale(-1.5).add(pitchAxis.scale(this.pitchSpeed));
 this.rag=hockeyRagdoll(this.root.getScene(),this.root,this.arms,this.elbows,this.legs,this.knees,momentum.add(direction.scale(.65)),tumble);
}private pitchSpeed=0;meshes:Mesh[]=[];constructor(r:Rink,name:string,color:Color3,x:number){
this.root=new TransformNode(name,r.scene);this.root.position.x=x;
const jersey=r.mat(name+' jersey',color),pants=r.mat(name+' pants',new Color3(.035,.045,.065)),skin=r.mat(name+' skin',new Color3(.66,.43,.31)),steel=r.mat(name+' steel',new Color3(.62,.68,.73)),white=r.mat(name+' trim',new Color3(.86,.89,.91)),dark=r.mat(name+' helmet',color.scale(.48)),hair=r.mat(name+' hair',new Color3(.12,.075,.045));const panels=r.mat(name+' reinforced cloth',color.scale(.65)), graphite=r.mat(name+' graphite boot',new Color3(.09,.115,.145));
const bladeHolder=r.mat(name+' blade holder',new Color3(.84,.88,.91));
const laceMaterial=r.mat(name+' laces',new Color3(.93,.95,.94));
const rubber=r.mat(name+' boot rubber',new Color3(.045,.057,.068));
this.kitMaterials={jersey,trim:white,helmet:dark,panels};
jersey.diffuseTexture=jerseyFabric(r.scene);panels.diffuseTexture=jersey.diffuseTexture;
for(const m of [jersey,panels,pants,skin,white,hair])m.specularColor.set(.04,.04,.04);
dark.specularColor.set(.38,.39,.41);dark.specularPower=48;
steel.specularColor.set(.8,.85,.90);steel.specularPower=66;
const add=(b:Mesh,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>{b.position.copyFrom(p);b.parent=parent;b.material=m;r.shadows.addShadowCaster(b);r.mirror.renderList?.push(b);this.meshes.push(b);return b};
const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);
const ell=(n:string,s:Vector3,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>{const b=CreateSphere(n,{segments:16,diameter:1},r.scene);b.scaling.copyFrom(s);return add(b,p,m,parent)};
const box=(n:string,s:Vector3,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>add(CreateBox(n,{width:s.x,height:s.y,depth:s.z},r.scene),p,m,parent);
const taper=(n:string,h:number,top:number,bottom:number,depth:number,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>{const b=CreateCylinder(n,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:16},r.scene);b.scaling.z=depth;return add(b,p,m,parent)};
this.jerseyFold=ell('gathered jersey',v(.24,.13,.17),v(.17,1.48,.16),jersey);
this.jerseyFold.rotation.z=-.35;
this.jerseyFold.setEnabled(false);
add(loftGear('fitted hockey jersey',r.scene,[
 [.94,.195,.154],[.98,.252,.189],[1.12,.241,.177],[1.30,.268,.186],
 [1.48,.313,.213],[1.56,.312,.194],[1.63,.23,.155],[1.66,.092,.086],
]),v(0,0,0),jersey);
taper('hem panel',.093,.515,.512,.76,v(0,.987,0),panels);
taper('hem stripe',.036,.525,.529,.75,v(0,.987,0),white);
taper('waist piping',.013,.518,.519,.75,v(0,1.035,0),white);
ell('hockey pants',v(.56,.36,.445),v(0,.873,0),pants);
taper('collar',.036,.209,.244,.86,v(0,1.641,0),panels);
ell('neck',v(.142,.21,.147),v(0,1.70,0),skin);
const headStart=this.meshes.length;
add(loftGear('sculpted head',r.scene,[
 [1.722,.049,.057,.047],[1.75,.081,.088,.036],[1.80,.108,.115,.023],
 [1.865,.118,.117,.009],[1.93,.113,.111,0],[1.98,.074,.079,-.005],[2.003,.01,.01,-.005],
]),v(0,0,0),skin);
ell('nose',v(.047,.078,.066),v(0,1.831,.128),skin);
ell('mouth',v(.071,.014,.017),v(0,1.773,.126),hair);
for(const side of [-1,1]){
 ell('eye',v(.030,.014,.012),v(side*.042,1.865,.122),laceMaterial);
 ell('pupil',v(.011,.010,.009),v(side*.042,1.865,.129),hair);
 ell('eyebrow',v(.046,.012,.014),v(side*.042,1.880,.124),hair);
 ell('ear',v(.040,.073,.053),v(side*.116,1.823,.005),skin);
 const strap=box('chin strap',v(.018,.111,.017),v(side*.106,1.775,.072),rubber);
 strap.rotation.x=-.40;strap.rotation.z=side*.20;
}
add(loftGear('vented helmet shell',r.scene,[
 [1.86,.137,.130,-.012],[1.896,.146,.145,-.013],[1.964,.137,.140,-.013],
 [2.011,.101,.112,-.018],[2.033,.059,.073,-.021],[2.044,.005,.007,-.021],
]),v(0,0,0),dark);
ell('helmet brow',v(.263,.042,.069),v(0,1.898,.113),dark);
for(const side of [-1,1]){
 const vent=box('helmet vent',v(.011,.023,.068),v(side*.133,1.966,-.015),rubber);
 vent.rotation.x=.17;
}
this.headPivot=new TransformNode(name+' head pivot',r.scene);
this.headPivot.parent=this.root;
this.headPivot.position.y=1.75;
for(const piece of this.meshes.slice(headStart)){
 piece.parent=this.headPivot;piece.position.y-=this.headPivot.position.y;
}
const tex=this.badgeTexture=new DynamicTexture(name+' crest and number',{width:128,height:128},r.scene,true);tex.hasAlpha=true;const numberMat=new StandardMaterial(name+' number mat',r.scene);numberMat.diffuseTexture=tex;numberMat.useAlphaFromDiffuseTexture=true;numberMat.specularColor=Color3.Black();for(const side of [-1,1]){const badge=CreatePlane('jersey number',{width:.36,height:.36},r.scene);badge.rotation.y=side===1?Math.PI:0;add(badge,v(0,1.32,side*.228),numberMat)}
for (const side of [-1, 1]) {
 const leg = new TransformNode('hip', r.scene);
 leg.parent = this.root;
 leg.position.set(side * .155, .88, -side * .085);
 this.legs.push(leg);
 ell('hip pad', v(.31,.28,.31), v(0,-.045,0), pants, leg);
 taper('padded thigh', .43, .295, .233, .97, v(0, -.17, 0), pants, leg);
 const pantPanel=ell('reinforced pant panel',v(.056,.31,.191),v(side*.117,-.185,.013),graphite,leg);
 pantPanel.rotation.z=side*.065;

 const knee = new TransformNode('knee', r.scene);
 knee.parent = leg;
 knee.position.y = -.39;
 this.knees.push(knee);
 ell('knee pad',v(.217,.192,.224),v(0,-.014,.054),panels,knee);
 ell('shin guard',v(.177,.271,.133),v(0,-.132,.052),jersey,knee);
 taper('hockey sock', .30, .23, .145, 1.05, v(0, -.151, 0), jersey, knee);
 taper('sock stripe',.047,.235,.220,1.11,v(0,-.132,0),white,knee);
 taper('sock lower stripe',.017,.214,.212,1.11,v(0,-.186,0),panels,knee);

 const skate = new TransformNode('skate ankle', r.scene);
 skate.parent = knee;
 skate.position.y = -.32;
 this.skates.push(skate);
 add(loftGear('contoured skate boot',r.scene,[
  [-.105,.078,.154,.092],[-.092,.104,.198,.094],[-.056,.107,.201,.095],
  [-.013,.104,.173,.069],[.051,.088,.123,.026],[.139,.079,.092,-.009],[.151,.072,.084,-.012],
 ],16),v(0,0,0),graphite,skate);
 ell('reinforced skate toe',v(.191,.085,.152),v(0,-.043,.218),rubber,skate);
 const tongue=box('padded boot tongue',v(.116,.146,.026),v(0,.071,.098),rubber,skate);
 tongue.rotation.x=.51;
 ell('skate outsole',v(.215,.035,.386),v(0,-.101,.093),rubber,skate);
 for (const z of [-.021,.192]){
  const holder=box('tapered holder post',v(.069,.057,.061),v(0,-.132,z),bladeHolder,skate);
  holder.rotation.x=z<0?-.25:.30;
 }
 box('blade holder',v(.061,.026,.333),v(0,-.154,.093),bladeHolder,skate);
 this.blades.push(ell('steel skate runner',v(.026,.037,.384),v(0,-.173,.093),steel,skate));
 for(let lace=0;lace<5;lace++){
  const tie=box('skate lace',v(.111,.011,.012),v(0,.119-lace*.022,.077+lace*.031),laceMaterial,skate);
  tie.rotation.y=lace%2?.12:-.12;
 }

const arm=new TransformNode('shoulder',r.scene);arm.parent=this.root;arm.position.set(side*.36,1.49,0);this.arms.push(arm);const shoulder=ell('shoulder yoke',v(.30,.201,.330),v(-side*.023,-.022,0),panels,arm);
shoulder.rotation.z=-side*.15;
taper('upper sleeve',.30,.23,.192,1.07,v(0,-.151,0),jersey,arm);
taper('upper arm stripe',.036,.210,.206,1.08,v(0,-.214,0),white,arm);
ell('elbow guard',v(.212,.198,.21),v(0,-.309,.029),panels,arm);const elbowStart=this.meshes.length;const sleeve=add(loftGear('tapered forearm sleeve',r.scene,[
 [0,.083,.078],[.055,.102,.096],[.145,.094,.088],[.235,.080,.077],[.279,.074,.073],
 ],16),v(0,-.33,.035),jersey,arm);sleeve.rotation.x=Math.PI/2;
 const cuff=taper('striped sleeve cuff',.032,.159,.163,1,v(0,-.33,.291),white,arm);cuff.rotation.x=Math.PI/2;ell('closed fist',v(.138,.137,.168),v(0,-.33,.36),skin,arm);ell('thumb',v(.061,.082,.098),v(-side*.053,-.302,.358),skin,arm);const elbow=new TransformNode('elbow joint',r.scene);elbow.parent=arm;elbow.position.set(0,-.33,.03);for(const mesh of this.meshes.slice(elbowStart)){mesh.parent=elbow;mesh.position.subtractInPlace(elbow.position)}this.elbows.push(elbow)}
}resetMotion(){this.rag?.dispose();this.rag=null;this.gripWeight=0;this.updateJersey(0);this.pitchSpeed=0;this.root.rotation.set(0,0,0);this.root.position.y=0}
pose(f: FighterState, opponent: Character, motion: SkateMotion, dt: number) {
 if (this.rag || dt <= 0) return;
 const blend = 1 - Math.exp(-dt * 23);
 const mix = (from: number, to: number) => from + (to - from) * blend;
 const target = opponent.root.position;
 const speed = Math.hypot(motion.vx, motion.vz);
 const glide = Math.min(1, speed / 1.3);
 const { duration, contact } = strikeStats(f);
 const progress = f.attack > 0 ? 1 - f.attack / duration : 0;
 const ease = (value: number) => {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
 };
 const naturalStrike = f.attack > 0 ? ease((progress - contact + .24) / .24) * (1 - ease((progress - contact) / .43)) : 0;
 const strike = Math.max(naturalStrike, Math.min(1, f.contactTime / .075));
 const sweepLoad = ease((sweepWindupDuration * f.windupScale - f.sweepWindup) / .33) * Number(f.sweepWindup > 0);
 const link = f.linkedFrom !== null && f.attack > 0 ? 1-ease(progress / .39) : 0;
 const load = f.attack > 0 ? ease(progress / .13) * (1 - ease((progress - .13) / (contact - .15))) : 0;
 const strikingArm = f.punchArm;
 const direction = strikingArm === 0 ? -1 : 1;
 const previousSide = f.linkedFrom === 0 ? -1 : 1;
 const upperLoad = f.punch === 'upper' ? load : 0;
 const weight = direction*(strike*.21-load*.15)-previousSide*link*.16;
 const hook = f.punch === 'left' || f.punch === 'right';
 const upper = f.punch === 'upper';

 const facing = Math.atan2(target.x - this.root.position.x, target.z - this.root.position.z);
 const tell = f.signature && f.attack > 0 ? ease(progress / .21) * (1 - ease((progress - contact + .16) / .16)) : 0;
 const snapTell = f.signature === 'snap' ? tell : 0;
 const hammerTell = f.signature === 'hammer' ? tell : 0;
 const coldTell = f.signature === 'cold' ? tell : 0;
 const angle = facing + this.stance.blade * (1 - strike*.54 - this.gripWeight*.30) - sweepLoad * .27 + hammerTell * .52 + f.tug * .07 - f.pulled * .14 + direction * (load * .23 - strike * (hook ? .36 : .18)) - previousSide*link*.21;
 const turn = angle - this.root.rotation.y;
 this.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
 const headTurn=facing-this.root.rotation.y;
 this.headPivot.rotation.y=mix(this.headPivot.rotation.y,Math.atan2(Math.sin(headTurn),Math.cos(headTurn))*.78 + f.impact*f.recoil*.27);
 this.headPivot.rotation.x=mix(this.headPivot.rotation.x,f.impact*-.29+f.guardImpact*.07);
 this.headPivot.rotation.z=mix(this.headPivot.rotation.z,f.impact*f.recoil*.13);
 this.gripWeight = mix(this.gripWeight, f.grab ? 1 : 0);
 const stagger = Math.max(0, (55 - f.balance) / 55);
 const counter = Math.sin(Math.PI * Math.min(1, f.counterPose / .28));
 const peeling = f.counterKind === 'break' ? counter : 0;
 const yanking = f.counterKind === 'pull' ? counter : 0;
 const slip = f.offBalance;
 const buckle = f.impact * (.25 + stagger * .75);
 const previousPitch = this.root.rotation.x;
 const pitch = this.stance.lean + sweepLoad*.27 + coldTell*.29 - hammerTell*.10 - snapTell*.07 + (f.signature==='hammer' ? load*-.20+strike*.17 : 0) - yanking * .19 + slip * .17 + f.tug * .10 + f.pulled * .10 + glide * .09 + motion.brake * .06 + load * (upper ? .13 : .04) + strike * (upper ? -.14 : .068) + upperLoad*.12 - link*.035 - f.impact * .45 - stagger * .06;
 this.root.rotation.x = mix(this.root.rotation.x, pitch);
 this.pitchSpeed = Math.max(-3, Math.min(3, (this.root.rotation.x - previousPitch) / dt));
 this.root.rotation.z = mix(this.root.rotation.z, motion.vz * .06 + weight*.36 + slip * Math.sign(motion.vz||1) * .35 + f.recoil * (f.impact * .25 + stagger * .07));

 for (const [i, arm] of this.arms.entries()) {
  const side = i === 0 ? -1 : 1;
  const active = i === strikingArm;
  const extension = active ? strike : 0;
  const windup = active ? load : 0;
  const returning = i === f.linkedFrom ? link : 0;
  const reaching = i === 0 && f.grab && extension === 0;
  arm.position.z = mix(arm.position.z, -side*.045*(1-extension) + peeling * .23 + returning*.072 + extension * (f.clinchPunch ? .11 : f.signature==='snap' ? .28 : hook ? .15 : .22) - windup * .06 - f.guardImpact * .13);
  const shoulderPitch = (i === 0 ? -snapTell*.46 : coldTell*.54 + hammerTell*.29) + (f.block ? -.95 : reaching ? -1.37 : i === 0 ? this.stance.lead : this.stance.rear) +
   -peeling * .42 - returning*.18 + windup * (upper ? .50 : .31) - extension * (upper ? 1.09 : .68) - f.guardImpact * .18 + buckle * .22;
  const elbowPitch = (f.block ? -.75 : reaching ? .75 : -.62) +
   extension * (hook ? 1.15 : upper ? 1.27 : 1.88) - f.guardImpact * .30;
  arm.rotation.x = mix(arm.rotation.x, shoulderPitch);
  arm.rotation.y = mix(arm.rotation.y, -side * (.27 + extension * (f.signature==='hammer' ? 1.24 : hook ? 1.02 : .19) - windup * .45));
  arm.rotation.z = mix(arm.rotation.z, side * (.23 - extension*.08 + (i===1 ? hammerTell*.64 : 0) + extension * (hook ? .29 : .04)));
  this.elbows[i].rotation.x = mix(this.elbows[i].rotation.x, elbowPitch);

  const push = Math.max(0, Math.sin(motion.phase + i * Math.PI)) * motion.push;
  const flex = this.stance.crouch + Math.max(0,side*weight)*.36 + upperLoad*.17 + sweepLoad*.15 + coldTell*.20 + (f.signature==='cold' ? load*.11 : 0) + slip * (i === 0 ? .34 : .10) + (f.dodge ? .17 : 0) + motion.brake * .18 + buckle * .25;
  const leg = this.legs[i], knee = this.knees[i], skate = this.skates[i];
  const forward = motion.vx * Math.sin(facing) + motion.vz * Math.cos(facing);
  const lateral = motion.vx * Math.cos(facing) - motion.vz * Math.sin(facing);
  // Load the knees forward while keeping the shin under the hip.
  const thighPitch = -.24 - this.root.rotation.x * .63 - flex * .50 + side * (.07 + weight * .14);
  leg.rotation.x = mix(leg.rotation.x, thighPitch + push * .31 * Math.sign(forward));
  leg.rotation.z = mix(leg.rotation.z, side * (this.stance.width + push * .27 + motion.brake * .12 + buckle * .18) - lateral * .08);
  const kneeTurn=(i===0 ? -.22 : .36) + push*side*.30;
  leg.rotation.y = mix(leg.rotation.y, kneeTurn + Math.sign(lateral) * motion.brake * .55);
  skate.rotation.y = mix(skate.rotation.y, (i===0 ? -.13 : .18)*(1-glide*.60));
  knee.rotation.x = mix(knee.rotation.x, .44 + flex * .73 - push * .17);
  skate.rotation.x = -(this.root.rotation.x + leg.rotation.x + knee.rotation.x) + push * .15;
  skate.rotation.z = -(this.root.rotation.z + leg.rotation.z) + side * (push * .15 + motion.brake * .23);
 }

 // Set the support runner on the ice after flexing the knees.
 this.root.computeWorldMatrix(true);
 const lowest = Math.min(...this.blades.map(blade => {
  blade.computeWorldMatrix(true);
  return blade.getBoundingInfo().boundingBox.minimumWorld.y;
 }));
 this.root.position.y += .006 - lowest;

 if (this.gripWeight > .025 && !(strikingArm === 0 && f.attack > 0)) {
  this.placeFist(0, opponent.jerseyGripPoint(), this.gripWeight);
 }

 if (f.contactTime > 0) {
  const toward = new Vector3(Math.sin(facing), 0, Math.cos(facing));
  const contactPoint = target.subtract(toward.scale(f.guardedContact ? .47 : .29));
  contactPoint.y += upper ? 1.65 : hook ? 1.51 : 1.56;
  this.placeFist(strikingArm, contactPoint, Math.min(1, f.contactTime / .075));
 }
}

private placeFist(index: number, point: Vector3, weight: number) {
 const shoulder = this.arms[index], elbow = this.elbows[index];
 this.root.computeWorldMatrix(true);
 shoulder.computeWorldMatrix(true);
 elbow.computeWorldMatrix(true);

 const origin = shoulder.getAbsolutePosition();
 const fistOffset = new Vector3(0, 0, .33);
 const currentFist = Vector3.TransformCoordinates(fistOffset, elbow.getWorldMatrix());
 const wanted = Vector3.Lerp(currentFist, point, weight);
 const line = wanted.subtract(origin);
 const length = Math.max(.01, line.length());
 const axis = line.scale(1 / length);
 const upperLength = elbow.position.length(), forearmLength = fistOffset.length();
 const reach = Math.min(length, upperLength + forearmLength - .004);
 const along = (upperLength ** 2 - forearmLength ** 2 + reach ** 2) / (2 * reach);
 const bend = elbow.getAbsolutePosition().subtract(origin);
 bend.subtractInPlace(axis.scale(Vector3.Dot(bend, axis)));
 if (bend.lengthSquared() < .0001) bend.copyFrom(Vector3.Cross(axis, Vector3.Right()));
 bend.normalize();

 const elbowPoint = origin.add(axis.scale(along)).add(bend.scale(Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))));
 this.aimJoint(shoulder, elbow.position, elbowPoint.subtract(origin));
 this.aimJoint(elbow, fistOffset, origin.add(axis.scale(reach)).subtract(elbowPoint));
}

private aimJoint(joint: TransformNode, localAxis: Vector3, worldDirection: Vector3) {
 joint.computeWorldMatrix(true);
 const worldAxis = Vector3.TransformNormal(localAxis, joint.getWorldMatrix()).normalize();
 const turn = Quaternion.FromUnitVectorsToRef(worldAxis, worldDirection.normalize(), new Quaternion());
 const parent = joint.parent as TransformNode;
 const worldRotation = turn.multiply(joint.absoluteRotationQuaternion);
 parent.absoluteRotationQuaternion.conjugate().multiply(worldRotation).toEulerAnglesToRef(joint.rotation);
 joint.computeWorldMatrix(true);
}
}
