/// <reference types="vite/client" />
import {SceneLoader,Scene,TransformNode,AnimationGroup,Color3,StandardMaterial} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {ragdoll} from './ragdoll';
import type {FighterState} from './state';
const files={idle:'Idle_relaxed',block:'Block_with_the_sword',guard:'Idle_with_a_sword',jab:'Punch_jab_left_2',left:'Punch_jab_left_2',right:'Punch_hook_right_2',upper:'Punch_cross_right_2',hit:'Hit_to_the_head',down:'Death_fall_backwards'} as const;
type Clip=keyof typeof files;
export async function loadFighter(scene:Scene,parent:TransformNode,color:Color3){
 const base=import.meta.env.BASE_URL+'motions/';
 const model=await SceneLoader.LoadAssetContainerAsync(base,'KinemIQ_Mannequin.glb',scene);
 const nodes=new Map(model.transformNodes.map(n=>[n.name,n]));
 const bones=new Map(model.skeletons.flatMap(s=>s.bones).map(b=>[b.name,b]));
 const groups=new Map<Clip,AnimationGroup>();
 try{
 for(const key of Object.keys(files) as Clip[]){
 const source=await SceneLoader.LoadAssetContainerAsync(base,files[key]+'.glb',scene);
 try{const original=source.animationGroups[0];if(!original)throw new Error('Missing clip '+key);
 const group=new AnimationGroup('fighter '+key,scene);
 for(const track of original.targetedAnimations){const target=nodes.get(track.target.name)||bones.get(track.target.name);if(target){const anim=track.animation.clone();anim.enableBlending=false;group.addTargetedAnimation(anim,target)}}
 if(!group.targetedAnimations.length){group.dispose();throw new Error('No matching bones '+key)}groups.set(key,group);
 }finally{source.dispose()}
 }
 model.addAllToScene();
 for(const root of model.rootNodes)if(root instanceof TransformNode)root.parent=parent;
 const mat=new StandardMaterial('team color',scene);mat.diffuseColor=color;for(const mesh of model.meshes)if(mesh.getTotalVertices()>0)mesh.material=mat;
 let fallen:ReturnType<typeof ragdoll>|null=null;let current:Clip|null=null;const weights=new Map<Clip,number>();
 return {knockout(direction:import('@babylonjs/core').Vector3){if(fallen)return;for(const g of groups.values())g.stop();fallen=ragdoll(scene,model.transformNodes,direction)},reset(){fallen?.dispose();fallen=null;current=null;weights.clear()},update(f:FighterState,dt:number){if(fallen)return;const key:Clip=f.down?'down':f.impact>.35?'hit':f.block?'block':f.attack>0?f.punch:'guard';if(key!==current){current=key;const g=groups.get(key)!;if(g.isStarted)g.stop();g.start(key==='guard'||key==='block',1);g.setWeightForAllAnimatables(weights.get(key)||0)}const fade=key==='down'?.16:key==='hit'?.08:.12;for(const [name,g] of groups){if(!g.isStarted&&name!==key)continue;const old=weights.get(name)||0;const target=name===key?1:0;const w=old+(target-old)*Math.min(1,dt/fade);weights.set(name,w);g.setWeightForAllAnimatables(w);if(name!==key&&w<.015){g.stop();weights.delete(name)}}},dispose(){fallen?.dispose();for(const g of groups.values())g.dispose();model.dispose();mat.dispose()}};
 }catch(e){for(const g of groups.values())g.dispose();model.dispose();throw e}
}
