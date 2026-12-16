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
private kitMaterials!: { jersey: StandardMaterial; trim: StandardMaterial; helmet: StandardMaterial };
private badgeTexture!: DynamicTexture;

setIdentity(kit: Jersey, stance: Stance) {
 this.stance = stance;
 this.kitMaterials.jersey.diffuseColor = Color3.FromHexString('#'+kit.primary.toString(16).padStart(6,'0'));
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
 ctx.font='bold 62px Arial';ctx.fillText(kit.number,(128-ctx.measureText(kit.number).width)/2,112);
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
const jersey=r.mat(name+' jersey',color),pants=r.mat(name+' pants',new Color3(.035,.045,.065)),skin=r.mat(name+' skin',new Color3(.66,.43,.31)),steel=r.mat(name+' steel',new Color3(.62,.68,.73)),white=r.mat(name+' trim',new Color3(.86,.89,.91)),dark=r.mat(name+' helmet',color.scale(.48)),hair=r.mat(name+' hair',new Color3(.12,.075,.045));this.kitMaterials={jersey,trim:white,helmet:dark};for(const m of [jersey,pants,skin,white,hair])m.specularColor=new Color3(.08,.08,.08);
const add=(b:Mesh,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>{b.position.copyFrom(p);b.parent=parent;b.material=m;r.shadows.addShadowCaster(b);r.mirror.renderList?.push(b);this.meshes.push(b);return b};
const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);
const ell=(n:string,s:Vector3,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>{const b=CreateSphere(n,{segments:16,diameter:1},r.scene);b.scaling.copyFrom(s);return add(b,p,m,parent)};
const box=(n:string,s:Vector3,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>add(CreateBox(n,{width:s.x,height:s.y,depth:s.z},r.scene),p,m,parent);
const taper=(n:string,h:number,top:number,bottom:number,depth:number,p:Vector3,m:typeof jersey,parent:TransformNode=this.root)=>{const b=CreateCylinder(n,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:16},r.scene);b.scaling.z=depth;return add(b,p,m,parent)};
this.jerseyFold=ell('gathered jersey',v(.24,.13,.17),v(.17,1.48,.16),jersey);
this.jerseyFold.rotation.z=-.35;
this.jerseyFold.setEnabled(false);
taper('padded jersey',.55,.69,.51,.62,v(0,1.27,0),jersey);ell('chest pads',v(.73,.34,.43),v(0,1.49,0),jersey);taper('jersey hem',.08,.52,.56,.72,v(0,.99,0),white);ell('hockey pants',v(.60,.39,.47),v(0,.88,0),pants);ell('neck',v(.16,.22,.16),v(0,1.69,0),skin);const headStart=this.meshes.length;ell('head',v(.255,.32,.26),v(0,1.84,.015),skin);ell('jaw',v(.20,.16,.22),v(0,1.75,.035),skin);ell('nose',v(.055,.085,.07),v(0,1.83,.15),skin);for(const side of [-1,1]){ell('eye',v(.043,.021,.016),v(side*.052,1.865,.133),white);ell('pupil',v(.016,.018,.012),v(side*.052,1.865,.144),hair);ell('ear',v(.055,.085,.06),v(side*.128,1.83,0),skin);box('chin strap',v(.025,.14,.025),v(side*.115,1.79,.07),dark)}
const helmet=CreateSphere('helmet shell',{diameter:1,segments:20,slice:.64},r.scene);helmet.scaling.set(.32,.30,.33);add(helmet,v(0,1.93,0),dark);box('helmet brow',v(.24,.045,.075),v(0,1.94,.13),dark);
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
 taper('padded thigh', .45, .32, .24, .98, v(0, -.17, 0), pants, leg);

 const knee = new TransformNode('knee', r.scene);
 knee.parent = leg;
 knee.position.y = -.39;
 this.knees.push(knee);
 ell('knee pad', v(.25, .23, .27), v(0, 0, .045), jersey, knee);
 taper('hockey sock', .34, .23, .18, 1.05, v(0, -.17, 0), jersey, knee);
 taper('sock stripe', .045, .22, .22, 1.05, v(0, -.13, 0), white, knee);

 const skate = new TransformNode('skate ankle', r.scene);
 skate.parent = knee;
 skate.position.y = -.32;
 this.skates.push(skate);
 ell('skate boot', v(.22, .24, .39), v(0, 0, .085), pants, skate);
 box('skate sole', v(.20, .035, .36), v(0, -.089, .09), dark, skate);
 for (const z of [-.01, .19]) {
  box('white blade stanchion', v(.088, .065, .064), v(0, -.124, z), white, skate);
 }
 box('white blade holder', v(.068, .030, .36), v(0, -.149, .09), white, skate);
 this.blades.push(box('steel skate runner', v(.040, .035, .39), v(0, -.174, .09), steel, skate));
 for (let lace = 0; lace < 4; lace++) {
  box('skate lace', v(.106, .015, .022), v(0, .09 - lace * .016, .087 + lace * .035), white, skate);
 }
const arm=new TransformNode('shoulder',r.scene);arm.parent=this.root;arm.position.set(side*.36,1.49,0);this.arms.push(arm);ell('shoulder pad',v(.31,.29,.34),v(0,-.035,0),jersey,arm);taper('upper sleeve',.29,.24,.21,1,v(0,-.19,0),jersey,arm);ell('elbow pad',v(.22,.23,.24),v(0,-.33,.03),jersey,arm);const elbowStart=this.meshes.length;const sleeve=taper('forearm sleeve',.29,.19,.23,1,v(0,-.33,.17),jersey,arm);sleeve.rotation.x=Math.PI/2;box('sleeve stripe',v(.19,.19,.045),v(0,-.33,.27),white,arm);ell('closed fist',v(.16,.18,.19),v(0,-.33,.36),skin,arm);ell('thumb',v(.075,.10,.12),v(-side*.06,-.29,.36),skin,arm);const elbow=new TransformNode('elbow joint',r.scene);elbow.parent=arm;elbow.position.set(0,-.33,.03);for(const mesh of this.meshes.slice(elbowStart)){mesh.parent=elbow;mesh.position.subtractInPlace(elbow.position)}this.elbows.push(elbow)}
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
