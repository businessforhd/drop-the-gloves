/// <reference types="vite/client" />
import {SceneLoader,Scene,AnimationGroup,TransformNode} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
export async function previewMotion(scene:Scene, parent:TransformNode){
 const base=import.meta.env.BASE_URL+'motions/';
 const response=await fetch(base+'manifest.json');
 if(!response.ok)throw new Error('Motion manifest unavailable');
 const files:string[]=await response.json();
 const file=files.find(x=>/punch|jab|attack/i.test(x));
 if(!file)throw new Error('No punch clip found: '+files.join(', '));
 const container=await SceneLoader.LoadAssetContainerAsync(base,file,scene);
 const clip:AnimationGroup|undefined=container.animationGroups[0];
 if(!clip||!container.meshes.some(m=>m.getTotalVertices()>0)){container.dispose();throw new Error('Clip requires separate character retargeting: '+file)}
 container.addAllToScene();
 for(const node of container.rootNodes){if(node instanceof TransformNode)node.parent=parent}
 clip.start(true);
 return {file,dispose:()=>container.dispose()};
}
