import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Character } from './character';
import type { Rink } from './render';

type Pose = { position: Vector3; rotation: Quaternion; quaternion: boolean };
type Frame = { time: number; poses: Pose[]; jersey: [number,number] };
type Clip = { title: string; priority: number; moment: number; end: number; frames: Frame[] };

export class FightHighlight {
  private nodes: TransformNode[];
  private buffer: Frame[] = [];
  private clip: Clip | null = null;
  private elapsed = 0;
  private sampleIn = 0;
  private restore: Frame | null = null;
  private playback = 0;
  private index = 0;
  private restorePhysics = true;
  get playing() { return this.restore !== null; }
  get falling() { return !!this.clip && this.clip.priority >= 3 && this.playback >= this.clip.moment; }
  get duration() {
    const frames = this.clip?.frames;
    return frames?.length ? frames[frames.length-1].time - frames[0].time : 0;
  }
  get time() { return this.playback - (this.clip?.frames[0]?.time ?? 0); }
  get impactTime() {
    return this.clip ? Math.max(0,Math.min(this.duration,this.clip.moment-this.clip.frames[0].time)) : 0;
  }
  get ended() { return this.time >= this.duration - .0001; }
  get available() { return (this.clip?.frames.length ?? 0) > 1; }

  constructor(private rink: Rink, private fighters: [Character,Character]) {
    this.nodes = fighters.flatMap(fighter=>fighter.replayNodes());
  }

  reset() {
    this.stop();
    this.buffer = [];
    this.clip = null;
    this.elapsed = this.sampleIn = 0;
  }

  mark(title: string, priority: number) {
    if (priority <= (this.clip?.priority ?? 0)) return;
    this.clip = { title, priority, moment: this.elapsed, end: this.elapsed + (priority >= 3 ? 1.55 : .78), frames: [...this.buffer] };
  }

  record(dt: number, jersey: [number,number]) {
    this.elapsed += dt;
    this.sampleIn -= dt;
    if (this.sampleIn > 0) return;
    this.sampleIn = Math.max(0,this.sampleIn+1/30);
    const frame = this.snapshot(jersey);
    this.buffer.push(frame);
    while (this.buffer[0].time < this.elapsed - .90) this.buffer.shift();
    if (this.clip && this.elapsed <= this.clip.end) this.clip.frames.push(frame);
  }

  start(jersey: [number,number]) {
    const clip = this.clip;
    if (this.playing || !clip || !this.available) return null;
    this.restore = this.snapshot(jersey);
    this.restorePhysics = this.rink.scene.physicsEnabled;
    this.rink.scene.physicsEnabled = false;
    this.fighters.forEach(fighter=>fighter.trackRagdoll(false));
    this.index = 0;
    this.seek(0);
    return clip.title;
  }

  update(dt: number, rate: number) {
    this.seek(this.time + dt * rate);
  }

  seek(time: number) {
    if (!this.playing || !this.clip) return;
    const frames = this.clip.frames;
    this.playback = frames[0].time + Math.max(0,Math.min(this.duration,time));
    while (this.index > 0 && frames[this.index].time > this.playback) this.index--;
    while (this.index+1 < frames.length && frames[this.index+1].time <= this.playback) this.index++;
    const before = frames[this.index], after = frames[this.index+1] ?? before;
    const weight = (this.playback-before.time) / Math.max(.001,after.time-before.time);
    for (const [i,node] of this.nodes.entries()) {
      Vector3.LerpToRef(before.poses[i].position,after.poses[i].position,weight,node.position);
      node.rotationQuaternion ??= new Quaternion();
      Quaternion.SlerpToRef(before.poses[i].rotation,after.poses[i].rotation,weight,node.rotationQuaternion);
    }
    this.fighters.forEach((fighter,i)=>fighter.updateJersey(before.jersey[i]));
  }

  stop() {
    if (!this.restore) return;
    const restore = this.restore;
    for (const [i,node] of this.nodes.entries()) {
      const pose = restore.poses[i];
      node.position.copyFrom(pose.position);
      node.rotationQuaternion = pose.quaternion ? pose.rotation : null;
      if (!pose.quaternion) pose.rotation.toEulerAnglesToRef(node.rotation);
    }
    this.fighters.forEach((fighter,i)=>{
      fighter.updateJersey(restore.jersey[i]);
      fighter.trackRagdoll(true);
    });
    this.rink.scene.physicsEnabled = this.restorePhysics;
    this.restore = null;
  }

  private snapshot(jersey: [number,number]): Frame {
    return {
      time: this.elapsed, jersey,
      poses: this.nodes.map(node=>({
        position: node.position.clone(),
        rotation: node.rotationQuaternion?.clone() ??
          Quaternion.FromEulerAngles(node.rotation.x,node.rotation.y,node.rotation.z),
        quaternion: node.rotationQuaternion !== null,
      })),
    };
  }
}
