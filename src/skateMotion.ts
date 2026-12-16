export class SkateMotion {
  vx = 0;
  vz = 0;
  push = 0;
  brake = 0;
  phase = 0;

  reset() {
    this.vx = this.vz = this.push = this.brake = this.phase = 0;
  }

  step(position: { x: number; z: number }, x: number, z: number, dt: number, minX: number, maxX: number, pace: number) {
    const input = Math.min(1, Math.hypot(x, z));
    const scale = Math.max(1, Math.hypot(x, z));
    const speed = Math.hypot(this.vx, this.vz);
    const reversing = x * this.vx + z * this.vz < -.12;
    const slowing = input === 0 && speed < .34;
    const rate = reversing ? 12 : input > 0 ? 4.2 : slowing ? 12 : 2.4;
    const blend = 1 - Math.exp(-rate * dt);
    this.vx += (x / scale * pace - this.vx) * blend;
    this.vz += (z / scale * pace - this.vz) * blend;
    const nextX = position.x + this.vx * dt;
    const nextZ = position.z + this.vz * dt;
    position.x = Math.max(minX, Math.min(maxX, nextX));
    position.z = Math.max(-1.2, Math.min(1.2, nextZ));
    const atEdge = position.x !== nextX || position.z !== nextZ;
    if (position.x !== nextX || Math.abs(x) < .01 && Math.abs(this.vx) < .025) this.vx = 0;
    if (position.z !== nextZ || Math.abs(z) < .01 && Math.abs(this.vz) < .025) this.vz = 0;
    const braking = reversing || atEdge || slowing;
    const animationBlend = 1 - Math.exp(-dt * 9);
    this.push += ((braking ? 0 : input) - this.push) * animationBlend;
    this.brake += ((braking ? Math.min(1, speed * 2.2) : 0) - this.brake) * animationBlend;
    if (input > 0 && !braking) this.phase += dt * (5 + speed * 2.5);
  }
}

export function skateClearance(zA: number, zB: number) {
  return Math.sqrt(Math.max(0,.90 ** 2 - (zA-zB) ** 2));
}
