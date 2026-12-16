import { iceSurface } from './iceSurface';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { MirrorTexture } from '@babylonjs/core/Materials/Textures/mirrorTexture';
import { Plane } from '@babylonjs/core/Maths/math.plane';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';

export function createRink(canvas:HTMLCanvasElement){const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});engine.setHardwareScalingLevel(Math.max(1,devicePixelRatio));const scene=new Scene(engine);scene.clearColor=new Color4(.08,.12,.18,1);const camera=new ArcRotateCamera('camera',-Math.PI/2,1.15,7,new Vector3(0,1.1,0),scene);camera.fov=.75;const ambient=new HemisphericLight('ambient',new Vector3(0,1,0),scene);ambient.intensity=.80;ambient.groundColor=new Color3(.26,.32,.39);const sun=new DirectionalLight('arena lights',new Vector3(-.4,-1,.3),scene);sun.position=new Vector3(0,10,-5);sun.intensity=1.16;sun.diffuse=new Color3(1,.970,.922);const shadows=new ShadowGenerator(512,sun);shadows.useBlurExponentialShadowMap=true;const mat=(name:string,c:Color3)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=c;return m};const white=mat('boards',new Color3(.92,.94,.98)), yellow=mat('kickplate',new Color3(.9,.65,.08)), glass=mat('glass',new Color3(.6,.8,.9));glass.alpha=.095;glass.specularColor.set(.46,.5,.53);const iceMat=mat('ice',new Color3(.81,.89,.94));iceMat.diffuseTexture=iceSurface(scene);iceMat.specularColor.set(.38,.43,.48);iceMat.specularPower=82;const ice=CreateBox('ice',{width:24,depth:12,height:.12},scene);ice.position.y=-.06;ice.material=iceMat;ice.receiveShadows=true;const mirror=new MirrorTexture('ice reflection',256,scene,true);mirror.mirrorPlane=new Plane(0,-1,0,0);mirror.level=.18;mirror.renderList=[];iceMat.reflectionTexture=mirror;const box=(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial)=>{const b=CreateBox(n,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=m;return b};for(const z of [-6,6]){box('board',24,1,.18,0,.5,z,white);box('trim',24,.12,.2,0,.06,z,yellow);box('glass',24,1.5,.05,0,1.75,z,glass)}for(const x of [-12,12]){box('board',.18,1,12,x,.5,0,white);box('glass',.05,1.5,12,x,1.75,0,glass)}const red=mat('red',new Color3(.65,.06,.08)),blue=mat('blue',new Color3(.05,.2,.65));for(const x of [-4,0,4])box('line',.09,.006,11.8,x,.005,0,x===0?red:blue);const circle=CreateTorus('center circle',{diameter:4,thickness:.035,tessellation:64},scene);circle.position.y=.018;circle.material=red;const seats=mat('stands',new Color3(.105,.143,.179));for(let i=0;i<5;i++)box('stands',25,.55,1,0,.4+i*.55,7+i*.8,seats);const rail=mat('rail',new Color3(.32,.38,.46)),seat=mat('seat backs',new Color3(.086,.139,.19)),wall=mat('arena wall',new Color3(.035,.055,.085));for(const z of [-6,6]){box('board cap',24,.07,.23,0,1.02,z,rail);for(let x=-11;x<=11;x+=2)box('glass post',.045,1.42,.056,x,1.75,z,rail)}box('arena wall',28,8,.3,0,4,12,wall);for(let i=0;i<5;i++)box('seat backs',24,.25,.12,0,.82+i*.55,7.45+i*.8,seat);
// Board seams and handrails sit behind the play space.
const sill=mat('galvanized rail',new Color3(.38,.43,.46));
const stair=mat('rubber stair tread',new Color3(.22,.255,.281));
const foundation=mat('concourse concrete',new Color3(.33,.361,.387));
box('concourse opening',27,.48,.28,0,3.58,11.58,foundation);
box('glass top rail',24,.044,.044,0,2.49,6,sill);
for(const pos of [-6,0,6]){
 for(let step=0;step<5;step++){
  box('aisle stair',.76,.19,.78,pos,.23+step*.55,6.72+step*.80,stair);
 }
 const handrail=box('aisle handrail',.045,.045,4.55,pos+.43,1.84,8.60,sill);
 handrail.rotation.x=-.55;
 for(let post=0;post<3;post++)box('aisle rail post',.047,.60,.047,pos+.43,.65+post*.60,6.8+post*1.05,sill);
}
const lighting=mat('arena lamp diffuser',new Color3(.78,.88,.97));
lighting.emissiveColor.set(.70,.78,.94);
const beam=mat('arena roof steel',new Color3(.12,.15,.19));
box('overhead support',27,.16,.20,0,5.05,9.90,beam);
for(const x of [-9,-4.5,0,4.5,9]){
 box('arena fixture',1.54,.15,.28,x,4.77,9.90,beam);
 box('light diffuser',1.37,.066,.116,x,4.71,9.73,lighting);
}
const signMat=(label:string,bg:string)=>{const tex=new DynamicTexture(label,{width:512,height:128},scene,false);tex.drawText(label,null,85,'bold 48px Arial','white',bg,true);const m=new StandardMaterial(label,scene);m.diffuseTexture=tex;m.emissiveColor=new Color3(.35,.35,.35);m.backFaceCulling=false;return m};const signs=[signMat('GO HARBOR!','#164c9a'),signMat('GO VISITORS!','#a51d32'),signMat('DROP THE GLOVES!','#172332'),signMat('FIGHT NIGHT','#172332')];for(let i=0;i<7;i++){const p=CreatePlane('board advertisement',{width:2.8,height:.48},scene);p.position.set(-9+i*3,.59,5.89);p.material=signs[i%4]}
for(const x of [-9,9]){box('goal line',.045,.008,11.8,x,.008,0,red);for(const z of [-3,3]){const ring=CreateTorus('faceoff circle',{diameter:2.3,thickness:.025,tessellation:32},scene);ring.position.set(x*.72,.014,z);ring.material=red;const dot=CreateCylinder('faceoff dot',{diameter:.16,height:.008,tessellation:16},scene);dot.position.set(x*.72,.012,z);dot.material=red}}
const skin=mat('fan skin',new Color3(.65,.45,.32)),skin2=mat('fan skin dark',new Color3(.35,.22,.15));const palette=[blue,red,white,seats,rail];const fans:{root:TransformNode;arms:TransformNode[];phase:number;sign:Mesh|null;lowDetail:boolean}[]=[];const sources:Mesh[]=[];const prototype=(n:string,w:number,h:number,d:number,m:StandardMaterial)=>{const b=CreateBox(n,{width:w,height:h,depth:d},scene);b.material=m;b.isVisible=false;sources.push(b);return b};const shirts=palette.map((m,i)=>{
 const mesh=CreateCylinder('spectator coat '+i,{height:.36,diameterTop:.30,diameterBottom:.245,tessellation:8},scene);
 mesh.scaling.z=.76;mesh.material=m;mesh.isVisible=false;return mesh;
});const limbs=palette.map((m,i)=>prototype('fan sleeve '+i,.085,.29,.09,m));const heads=[skin,skin2].map((m,i)=>{const b=CreateSphere('fan head '+i,{diameter:.19,segments:4},scene);b.material=m;b.isVisible=false;return b});const legs=prototype('fan legs',.24,.24,.19,seat);const inst=(source:Mesh,parent:TransformNode,x:number,y:number,z:number)=>{const b=source.createInstance('crowd');b.parent=parent;b.position.set(x,y,z);b.isVisible=true;return b};for(let row=0;row<5;row++)for(let col=0;col<34;col++){if(col===8||col===16||col===17||col===25||col===26||(col+row*7)%13===0)continue;const root=new TransformNode('spectator',scene);root.position.set(-11.5+col*.69,.72+row*.55,6.95+row*.8);root.scaling.y=.91+((col*9+row*4)%7)*.026;root.rotation.y=((col%5)-2)*.08;const k=(col*7+row*3)%5;inst(shirts[k],root,0,.39,0);inst(heads[(col+row)%2],root,0,.68,0);inst(legs,root,0,.12,0);const arms:TransformNode[]=[];for(const side of [-1,1]){const a=new TransformNode('cheering arm',scene);a.parent=root;a.position.set(side*.18,.49,0);inst(limbs[k],a,0,-.12,0);arms.push(a)}let sign:Mesh|null=null;if((col+row*3)%11===0){sign=CreatePlane('fan sign',{width:.64,height:.24},scene);sign.parent=root;sign.position.set(0,.91,-.12);sign.material=signs[(col+row)%3]}fans.push({root,arms,phase:col*1.7+row*.8,sign,lowDetail:(col+row)%2!==0})}let elapsed=0,crowdFrame=0,reducedCrowd=false;scene.onBeforeRenderObservable.add(()=>{elapsed+=Math.min(.05,engine.getDeltaTime()/1000);if(++crowdFrame%(reducedCrowd?5:3)!==0)return;for(const f of fans){if(reducedCrowd&&f.lowDetail)continue;const wave=Math.sin(elapsed*3+f.phase);f.root.rotation.z=wave*.045;f.arms.forEach((a,i)=>{a.rotation.z=(i===0?-1:1)*(f.sign?2.4:1.2+wave*.8)});if(f.sign)f.sign.rotation.z=wave*.09}});const setHighQuality=(high:boolean)=>{
  reducedCrowd=!high&&engine.getHardwareScalingLevel()>1.45;
  for(const fan of fans)fan.root.setEnabled(!reducedCrowd||!fan.lowDetail);
  iceMat.reflectionTexture=high?mirror:null;
  mirror.refreshRate=high?1:0;
  shadows.getShadowMap()!.refreshRate=high?1:3;
};
return {engine,scene,camera,ice,mirror,shadows,mat,setHighQuality}}
export type Rink=ReturnType<typeof createRink>;