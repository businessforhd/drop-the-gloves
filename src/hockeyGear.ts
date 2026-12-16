import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type { Scene } from '@babylonjs/core/scene';

type Section = [height:number, halfWidth:number, halfDepth:number, depthOffset?:number];

export function loftGear(name: string, scene: Scene, rows: readonly Section[], slices = 20) {
  const positions:number[] = [], indices:number[] = [], uvs:number[] = [];
  const first=rows[0][0], span=rows[rows.length-1][0]-first;
  for(const [y,x,z,center=0] of rows){
    for(let i=0;i<=slices;i++){
      const angle=i/slices*Math.PI*2;
      positions.push(Math.cos(angle)*x,y,center+Math.sin(angle)*z);
      uvs.push(i/slices,(y-first)/span);
    }
  }
  for(let row=0;row<rows.length-1;row++){
    for(let i=0;i<slices;i++){
      const a=row*(slices+1)+i,b=a+slices+1;
      indices.push(a,a+1,b, a+1,b+1,b);
    }
  }
  const normals:number[]=[];
  VertexData.ComputeNormals(positions,indices,normals);
  // Average the two coincident UV-edge normals to hide the mesh seam.
  for(let row=0;row<rows.length;row++){
    const a=row*(slices+1)*3,b=a+slices*3;
    for(let axis=0;axis<3;axis++)normals[a+axis]=normals[b+axis]=(normals[a+axis]+normals[b+axis])*.5;
  }
  const data=new VertexData();
  data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;
  const mesh=new Mesh(name,scene);
  data.applyToMesh(mesh);
  return mesh;
}

const fabrics=new WeakMap<Scene,DynamicTexture>();
export function jerseyFabric(scene:Scene){
  const shared=fabrics.get(scene);
  if(shared)return shared;
  const tex=new DynamicTexture('woven jersey fabric',{width:128,height:128},scene,true);
  const ctx=tex.getContext();
  ctx.fillStyle='#f1f1f1';ctx.fillRect(0,0,128,128);
  for(let row=0;row<128;row+=4){
    for(let x=(row/4)%2*2;x<128;x+=4){
      ctx.fillStyle=(x+row)%7?'#dfdfdf':'#d3d3d3';
      ctx.fillRect(x,row,1,2);
    }
  }
  for(const x of [0,48,80,127]){
    ctx.fillStyle='#cacaca';ctx.fillRect(x,0,1,128);
    ctx.fillStyle='#f9f9f9';
    for(let y=1;y<128;y+=4)ctx.fillRect(x-2,y,1,2);
  }
  tex.update();fabrics.set(scene,tex);
  return tex;
}
