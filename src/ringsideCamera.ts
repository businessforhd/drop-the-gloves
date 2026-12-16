import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';

export class RingsideCamera {
  private impact = 0;

  constructor(private camera: ArcRotateCamera) {}

  hit(strength: number) {
    this.impact = Math.max(this.impact, strength);
  }

  reset() { this.impact = 0; }

  update(a: Vector3, b: Vector3, aspect: number, dt: number, dynamic: boolean, active: boolean, attacking: boolean, down: boolean, menu = false) {
    const close = dynamic && active;
    const spacing = Math.hypot(a.x-b.x,a.z-b.z);
    const menuView=menu&&aspect>=1.25;
    const compact = aspect < 1.52;
    const kick = close && !down ? this.impact : 0;
    const baseRadius = compact ? 5.35 : aspect > 1.92 ? 4.45 : 4.15;
    const radius = close ? Math.max(baseRadius, Math.min(7.8, 3.65 + spacing*.77) - (attacking ? .12 : 0)) + kick*.12 : menuView ? 6.25 : 7;
    const angle = close ? Math.max(-.22,Math.min(.22,.11 + (b.z-a.z)*.15)) : 0;
    const beta = close ? down ? 1.24 : compact ? 1.37 : 1.43 : 1.15;
    const focus = new Vector3((a.x+b.x)*.5,close ? down ? .69 : aspect > 1.92 ? 1.10 : 1.06 : 1.05,(a.z+b.z)*.5);
    focus.y += kick*.065;
    if(menuView)focus.x-=1.20;
    const smooth = 1 - Math.exp(-dt * (kick > .03 ? 6.5 : 4.5));
    this.camera.target = Vector3.Lerp(this.camera.target,focus,smooth);
    this.camera.radius += (radius-this.camera.radius)*smooth;
    this.camera.alpha += (-Math.PI/2+angle+kick*.024-this.camera.alpha)*smooth;
    this.camera.beta += (beta-this.camera.beta)*smooth;
    this.impact *= Math.exp(-dt*11);
  }
}
