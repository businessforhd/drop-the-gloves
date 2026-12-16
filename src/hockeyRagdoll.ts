import { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { PhysicsAggregate } from '@babylonjs/core/Physics/v2/physicsAggregate';
import { PhysicsShapeType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';
import { BallAndSocketConstraint } from '@babylonjs/core/Physics/v2/physicsConstraint';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';

export function hockeyRagdoll(scene:Scene,root:TransformNode,arms:TransformNode[],elbows:TransformNode[],legs:TransformNode[],knees:TransformNode[],velocity:Vector3,angularVelocity:Vector3){
 const specs=[{node:root,offset:new Vector3(0,1.25,0),size:new Vector3(.58,.85,.42),mass:12},{node:arms[0],offset:new Vector3(0,-.16,0),size:new Vector3(.24,.34,.25),mass:2},{node:arms[1],offset:new Vector3(0,-.16,0),size:new Vector3(.24,.34,.25),mass:2},...elbows.map(node=>({node,offset:new Vector3(0,0,.17),size:new Vector3(.20,.20,.36),mass:1.5})),...legs.map(node=>({node,offset:new Vector3(0,-.19,0),size:new Vector3(.25,.39,.27),mass:3})),...knees.map(node=>({node,offset:new Vector3(0,-.245,.04),size:new Vector3(.22,.48,.30),mass:2.2}))];
 const parts=specs.map(s=>{const world=s.node.computeWorldMatrix(true);const proxy=CreateBox('KO collider',{width:s.size.x,height:s.size.y,depth:s.size.z},scene);proxy.position.copyFrom(Vector3.TransformCoordinates(s.offset,world));proxy.rotationQuaternion=s.node.absoluteRotationQuaternion.clone();proxy.isVisible=false;const agg=new PhysicsAggregate(proxy,PhysicsShapeType.BOX,{mass:s.mass,friction:.22,restitution:.04},scene);agg.shape.filterMembershipMask=2;agg.shape.filterCollideMask=~2;agg.body.setLinearDamping(.25);agg.body.setAngularDamping(.65);return {...s,proxy,agg,originalPosition:s.node.position.clone(),originalRotation:s.node.rotation.clone(),originalQuaternion:s.node.rotationQuaternion?.clone()||null}});
 const joints:BallAndSocketConstraint[]=[];
 for(const p of parts.slice(1)){const a=parts.find(x=>x.node===p.node.parent)!;const pivot=p.node.getAbsolutePosition();const local=(x:typeof p)=>Vector3.TransformCoordinates(pivot,x.proxy.computeWorldMatrix(true).clone().invert());const joint=new BallAndSocketConstraint(local(a),local(p),Vector3.Up(),Vector3.Up(),scene);a.agg.body.addConstraint(p.agg.body,joint);joint.isCollisionsEnabled=false;joints.push(joint)}
 const center=parts[0].proxy.position;
 for(const p of parts){
  const spin=Vector3.Cross(angularVelocity,p.proxy.position.subtract(center));
  p.agg.body.setLinearVelocity(velocity.add(spin));
  p.agg.body.setAngularVelocity(angularVelocity);
 }
 let tracking=true;
 const observer=scene.onBeforeRenderObservable.add(()=>{if(!tracking)return;for(const p of parts){const q=p.proxy.rotationQuaternion!;const origin=p.proxy.position.subtract(Vector3.TransformCoordinates(p.offset, p.proxy.computeWorldMatrix(true)).subtract(p.proxy.position));const parent=p.node.parent instanceof TransformNode?p.node.parent:null;p.node.rotationQuaternion=parent?parent.absoluteRotationQuaternion.conjugate().multiply(q):q.clone();p.node.setAbsolutePosition(origin);p.node.computeWorldMatrix(true)}});
 return {setTracking(enabled:boolean){tracking=enabled;},dispose(){scene.onBeforeRenderObservable.remove(observer);for(const j of joints)j.dispose();for(const p of parts){p.agg.dispose();p.proxy.dispose();p.node.position.copyFrom(p.originalPosition);p.node.rotationQuaternion=p.originalQuaternion;p.node.rotation.copyFrom(p.originalRotation)}}};
}
