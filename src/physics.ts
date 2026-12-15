import '@babylonjs/core/Physics/v2/physicsEngineComponent';
import HavokPhysics from '@babylonjs/havok';
import havokWasmUrl from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url';
import { Scene } from '@babylonjs/core/scene';
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { PhysicsAggregate } from '@babylonjs/core/Physics/v2/physicsAggregate';
import { PhysicsShapeType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';
import { Mesh } from '@babylonjs/core/Meshes/mesh';

export async function setupPhysics(scene:Scene,ice:Mesh){const havok=await HavokPhysics({ locateFile: () => havokWasmUrl });scene.enablePhysics(new Vector3(0,-9.81,0),new HavokPlugin(true,havok));new PhysicsAggregate(ice,PhysicsShapeType.BOX,{mass:0,friction:.15},scene)}
export function droppedGlove(scene:Scene,mesh:Mesh){new PhysicsAggregate(mesh,PhysicsShapeType.BOX,{mass:.25,restitution:.25,friction:.2},scene)}