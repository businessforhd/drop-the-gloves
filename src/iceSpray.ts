import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Rink } from './render';
import type { SkateMotion } from './skateMotion';

export class IceSpray {
  private particles;
  private cursor = 0;

  constructor(rink: Rink) {
    const source = CreateBox('ice chip prototype', { size: .046 }, rink.scene);
    const material = rink.mat('ice chips', new Color3(.55, .77, .9));
    material.emissiveColor.set(.24,.36,.43);
    material.specularColor.set(0,0,0);
    source.material = material;
    source.isVisible = false;
    this.particles = Array.from({ length: 32 }, (_, index) => {
      const chip = source.createInstance('ice chip ' + index);
      chip.setEnabled(false);
      chip.isPickable = false;
      return { chip, velocity: Vector3.Zero(), life: 0, duration: 0 };
    });
  }

  burst(origin: Vector3, vx: number, vz: number, count: number, force: number) {
    const heading = Math.atan2(vz, vx);
    for (let i = 0; i < count; i++) {
      const particle = this.particles[this.cursor++ % this.particles.length];
      const spread = heading + (i / Math.max(1, count - 1) - .5) * 2.0;
      const speed = force * (.55 + (i % 4) * .16);
      particle.chip.position.set(origin.x,.055 + (i % 3) * .022,origin.z);
      particle.velocity.set(Math.cos(spread)*speed,.70 + (i % 4)*.2,Math.sin(spread)*speed);
      particle.duration = particle.life = .22 + (i % 5)*.045;
      particle.chip.scaling.set(1.25,.55,1);
      particle.chip.rotation.set(i*.7,i*1.13,.15);
      particle.chip.setEnabled(true);
    }
  }

  brake(origin: Vector3, motion: SkateMotion, previous: number) {
    if (motion.brake >= .24 && previous < .24) {
      const moving = Math.hypot(motion.vx,motion.vz) > .08;
      this.burst(origin,moving?-motion.vx:1,moving?-motion.vz:0,8,1.6);
    }
    return motion.brake;
  }

  step(dt: number) {
    for (const particle of this.particles) {
      if (particle.life <= 0) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.chip.setEnabled(false);
        continue;
      }
      particle.velocity.y -= dt * 5.2;
      particle.chip.position.addInPlaceFromFloats(particle.velocity.x*dt,particle.velocity.y*dt,particle.velocity.z*dt);
      particle.chip.position.y = Math.max(.025,particle.chip.position.y);
      const fade = Math.min(1, particle.life / (particle.duration*.55));
      particle.chip.scaling.set(fade*1.25,fade*.55,fade);
      particle.chip.rotation.z += dt*5;
    }
  }

  reset() {
    for (const particle of this.particles) {
      particle.life = 0;
      particle.chip.setEnabled(false);
    }
  }
}
