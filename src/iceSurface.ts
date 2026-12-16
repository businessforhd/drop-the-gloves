import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type { Scene } from '@babylonjs/core/scene';

export function iceSurface(scene: Scene) {
  const texture = new DynamicTexture('skate-worn ice',{width:512,height:512},scene,true);
  const ctx=texture.getContext();
  const foundation=ctx.createLinearGradient(0,0,510,500);
  foundation.addColorStop(0,'#c3dbe9');foundation.addColorStop(.5,'#e3eef3');foundation.addColorStop(1,'#c4dbe8');
  ctx.fillStyle=foundation;ctx.fillRect(0,0,512,512);
  let state=867531;
  const sample=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<460;i++){
    const x=sample()*512,y=sample()*512,length=5+sample()*37;
    const turn=(sample()-.5)*24;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+length*.44,y+turn,x+length,y+turn*.28);
    ctx.strokeStyle=i%3===0?'#75879730':'#ffffff52';
    ctx.lineWidth=i%7===0?1:.52;ctx.stroke();
  }
  for(let i=0;i<330;i++){
    ctx.fillStyle=i%2===0?'#ffffff30':'#6c9ab21d';
    ctx.fillRect(sample()*512,sample()*512,1+sample()*2,1+sample()*2);
  }
  texture.update();
  texture.anisotropicFilteringLevel=4;
  return texture;
}
