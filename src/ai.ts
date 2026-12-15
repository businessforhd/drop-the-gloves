import { attack, pullBalanceLoss, updateGrip } from './combat';
import type { FighterState } from './state';

type Counter = 'break' | 'pull';

export class AI {
  private timer = 0;
  private grabHeld = false;
  private gripLatched = false;
  private recentGrabTime = 0;
  private grabReads = 0;
  private punishTime = 0;

  reset() {
    this.timer = 0;
    this.grabHeld = false;
    this.gripLatched = false;
    this.recentGrabTime = 0;
    this.grabReads = 0;
    this.punishTime = 0;
  }

  update(
    f: FighterState, player: FighterState, dt: number, training: boolean, distance: number,
    level: number, grabIntent: boolean, relativeSpeed: number,
  ): Counter | undefined {
    if (training || f.down || player.down) return;
    const freshGrab = distance < 1.55 && (grabIntent && !this.grabHeld || player.grab && !this.gripLatched);
    this.gripLatched = player.grab;
    this.grabHeld = grabIntent;
    this.grabReads = Math.max(0, this.grabReads - dt * .29);
    this.recentGrabTime = Math.max(0, this.recentGrabTime - dt);
    if (freshGrab) {
      this.grabReads = Math.min(4, this.grabReads + 1);
      this.recentGrabTime = .43;
    }
    const predictable = this.grabReads >= 1.85 - level * .14;
    this.punishTime = Math.max(0, this.punishTime - dt);
    this.timer -= dt;
    if (freshGrab && predictable) this.timer = Math.min(this.timer, .17 - level * .03);
    if (this.timer > 0) return;
    this.timer = .22 - level * .035 + Math.random() * (.49 - level * .08);
    f.block = false;
    f.dodge = false;
    if (distance >= 1.44) f.grab = false;
    if (f.attack > 0 || f.counterPose > 0 || distance >= 1.8) return;

    const canCounter = f.counterCooldown <= 0 && f.stamina >= 14 && distance < 1.44;
    const pullLoss = pullBalanceLoss(player, relativeSpeed);
    const vulnerable = player.balance <= pullLoss + 11 || player.balance < 57 &&
      (player.attack > 0 || relativeSpeed > .85 || player.offBalance > .34);
    if (canCounter && f.grab && vulnerable && (f.balance > 22 || player.balance <= pullLoss)) {
      return 'pull';
    }

    const gripPressure = player.gripPhase > Math.max(.17, .51 - level * .10);
    if (canCounter && player.grab && (predictable || f.balance < 54 || gripPressure && !f.grab)) {
      if (predictable) {
        this.punishTime = 1.05;
        this.timer = .30;
      }
      return 'break';
    }

    if (!player.grab && (this.punishTime > 0 || predictable && this.recentGrabTime > 0) && distance <= 1.39) {
      if (f.cooldown <= 0 && f.stamina >= 8) {
        attack(f, player.balance < 41 && distance <= 1.32 && f.stamina >= 16 ? 'right' : 'jab');
        this.punishTime = this.recentGrabTime = 0;
      }
      return;
    }

    if (f.grab && f.stamina > 24 && f.gripPhase < 2.25) {
      attack(f, distance > 1.23 || Math.random() < .65 ? 'right' : 'upper');
      return;
    }
    f.grab = false;

    const choice = Math.random();
    if (player.attack > 0 && choice < .28 + level * .12) {
      f.dodge = f.stamina > 38 && choice < .09;
      f.block = !f.dodge;
      if (f.dodge) f.stamina -= 12;
      return;
    }
    if (f.stamina < 22) {
      f.block = player.attack > 0;
      return;
    }

    const wantsGrip = (player.block && choice < .48) ||
      (vulnerable && choice < .44 + level * .08) || (choice > .87 && choice < .97);
    if (wantsGrip && distance < 1.24) {
      updateGrip(f, player, true, distance);
      if (f.grab) return;
    }
    if (choice < .68 + level * .07) {
      attack(f, distance > 1.29 || f.stamina < 32 ? 'jab' : choice < .16 ? 'upper' : choice < .42 ? 'left' : 'right');
    }
  }
}
