import { FighterState, type Punch, type SignatureStrike } from './state';

export const punches = {
  jab:   { damage: 7,  cost: 8,  duration: .32, contact: .39, reach: 1.39 },
  left:  { damage: 13, cost: 14, duration: .52, contact: .48, reach: 1.29 },
  right: { damage: 15, cost: 16, duration: .56, contact: .5,  reach: 1.32 },
  upper: { damage: 19, cost: 22, duration: .7,  contact: .46, reach: 1.23 },
};

const clinchPunches = {
  jab:   { damage: 6,  cost: 7,  duration: .25, contact: .43, reach: 1.28 },
  right: { damage: 11, cost: 12, duration: .42, contact: .49, reach: 1.27 },
  upper: { damage: 15, cost: 17, duration: .49, contact: .47, reach: 1.24 },
};

const signatureStats = {
  snap: { damage: 8, cost: 9, duration: .57, contact: .60, reach: 1.44 },
  hammer: { damage: 21, cost: 23, duration: 1.08, contact: .65, reach: 1.32 },
  cold: { damage: 20, cost: 19, duration: .79, contact: .70, reach: 1.30 },
};

function resolveStrike(punch: Punch, signature: SignatureStrike | null, clinched: boolean) {
  if (signature) return signatureStats[signature];
  if (clinched) return clinchPunches[punch === 'left' ? 'right' : punch];
  return punches[punch];
}

export function strikeStats(fighter: FighterState) {
  const stats = resolveStrike(fighter.punch, fighter.signature, fighter.clinchPunch);
  return fighter.windupScale === 1 ? stats : { ...stats, duration: stats.duration * fighter.windupScale };
}

export function attack(fighter: FighterState, punch: Punch, signature: SignatureStrike | null = null, linked = false, arm: number | null = null) {
  const clinched = fighter.grab || fighter.pulled > 0;
  if (clinched && arm === 0) return false;
  if (clinched && punch === 'left') punch = 'right';
  const { cost, duration } = resolveStrike(punch, signature, clinched);
  if (fighter.counterPose > 0 || !linked && fighter.cooldown > 0 || fighter.stamina < cost ||
    fighter.down || fighter.block || fighter.dodge) return false;

  fighter.linkedFrom = linked ? fighter.punchArm : null;
  fighter.strikeId++;
  fighter.punch = punch;
  fighter.signature = signature;
  fighter.clinchPunch = clinched;
  fighter.punchArm = clinched ? 1 : arm ?? (punch === 'left' || punch === 'jab' ? 0 : 1);
  fighter.stamina -= cost;
  fighter.attack = duration * fighter.windupScale;
  fighter.cooldown = fighter.attack + (signature === 'hammer' ? .38 : fighter.clinchPunch ? .09 : .14);
  fighter.hit = fighter.connected = false;
  fighter.contactTime = 0;
  return true;
}

export function punchReach(punch: Punch, clinched: boolean) {
  return resolveStrike(punch, null, clinched).reach;
}

export class PunchBuffer {
  private next: Punch | null = null;
  private remaining = 0;
  private arm: number | null = null;

  reset() {
    this.next = null;
    this.arm = null;
    this.remaining = 0;
  }

  step(fighter: FighterState, input: Punch | null, cancel: boolean, dt: number, arm: number | null = null) {
    if (cancel || fighter.down || fighter.dodge || fighter.block) {
      this.reset();
      return false;
    }
    this.remaining -= dt;
    if (input) {
      this.next = input;
      this.arm = arm;
      this.remaining = .56;
    }
    if (!this.next || this.remaining <= 0) {
      this.reset();
      return false;
    }
    const clinched = fighter.grab || fighter.pulled > 0;
    if (clinched && this.arm === 0) {
      this.reset();
      return false;
    }
    const next = clinched && this.next === 'left' ? 'right' : this.next;
    const distinct = next !== fighter.punch || this.arm !== null && this.arm !== fighter.punchArm;
    const recovery = fighter.clinchPunch ? .16 : .13;
    const linked = !fighter.signature && fighter.connected && distinct &&
      fighter.attack > 0 && fighter.attack <= recovery && fighter.contactTime <= .025;
    if (!attack(fighter, next, null, linked, this.arm)) return false;
    this.reset();
    return true;
  }
}

function advance(fighter: FighterState, distance: number, dt: number) {
  fighter.gripLock = Math.max(0, fighter.gripLock - dt);
  fighter.counterCooldown = Math.max(0, fighter.counterCooldown - dt);
  fighter.counterPose = Math.max(0, fighter.counterPose - dt);
  fighter.offBalance = Math.max(0, fighter.offBalance - dt * 2.3);
  fighter.contactTime = Math.max(0, fighter.contactTime - dt);
  fighter.impact = Math.max(0, fighter.impact - dt * 2.8);
  fighter.guardImpact = Math.max(0, fighter.guardImpact - dt * 5.8);
  fighter.cooldown = Math.max(0, fighter.cooldown - dt);
  const staminaRate = fighter.grab ? -9 : fighter.block ? 5 : fighter.attack > 0 ? 4 : 14;
  fighter.stamina = Math.min(100, Math.max(0, fighter.stamina + dt * staminaRate));
  if (!fighter.down && !fighter.offBalance) fighter.balance = Math.min(100, fighter.balance + dt * 7);
  if (fighter.down || fighter.attack <= 0) return false;

  const { duration, contact, reach } = strikeStats(fighter);
  fighter.attack = Math.max(0, fighter.attack - dt);
  if (fighter.hit || fighter.attack > duration * (1 - contact)) return false;
  fighter.hit = true;
  return distance <= reach;
}

function hit(attacker: FighterState, defender: FighterState): false | "blocked" | "clean" {
  if (defender.dodge) return false;
  attacker.contactTime = attacker.clinchPunch ? .085 : .12;
  attacker.connected = true;
  const { damage } = strikeStats(attacker);
  const guarded = defender.block && defender.stamina >= 5;
  attacker.guardedContact = guarded;
  if (guarded) {
    defender.stamina = Math.max(0, defender.stamina - damage * .55);
    defender.guardImpact = Math.min(1, .38 + damage / 32);
  } else {
    defender.impact = Math.min(1, .22 + damage / 20);
  }
  defender.recoil = attacker.punch === 'left' ? -1 : 1;
  const damageScale = guarded ? attacker.signature === 'snap' ? 0 : .2 : 1;
  defender.health = Math.max(0, defender.health - damage * damageScale);
  defender.balance = Math.max(0, defender.balance - damage * (guarded ? .45 : 1.8));
  return guarded ? 'blocked' : 'clean';
}

export function updateGrip(holder: FighterState, target: FighterState, intent: boolean, distance: number) {
  const handAvailable = holder.attack <= 0 || holder.punchArm === 1;
  holder.grab = intent && holder.gripLock <= 0 && handAvailable && !holder.down && !target.down &&
    !holder.dodge && !target.dodge && !holder.block &&
    holder.stamina > (holder.grab ? 3 : 12) && distance < (holder.grab ? 1.44 : 1.24);
}

export const sweepWindupDuration = .62;

export function startSweep(actor: FighterState, target: FighterState) {
  if (actor.sweepWindup > 0 || !actor.grab || actor.stamina < 25 || actor.attack > 0 ||
    actor.counterCooldown > 0 || actor.down || target.down) return false;
  actor.sweepWindup = sweepWindupDuration * actor.windupScale;
  return true;
}

export function advanceSweep(actor: FighterState, target: FighterState, dt: number) {
  if (actor.sweepWindup <= 0) return false;
  if (!actor.grab || actor.down || target.down || target.dodge) {
    actor.sweepWindup = 0;
    return false;
  }
  actor.sweepWindup = Math.max(0, actor.sweepWindup - dt);
  return actor.sweepWindup === 0;
}

export function pullBalanceLoss(target: FighterState, speed: number) {
  const leverage = Math.min(1, Math.max(0, speed) / 1.45);
  return (target.attack > 0 || target.balance < 45 ? 30 : 15) + leverage * 15;
}

export function clinchCounter(actor: FighterState, rival: FighterState, kind: 'break' | 'pull', speed: number, sweep = false) {
  if (actor.down || rival.down || actor.attack > 0 || actor.counterCooldown > 0) return false;
  const cost = sweep ? 19 : 14;
  if (actor.stamina < cost || (kind === 'break' ? !rival.grab : !actor.grab)) return false;

  actor.stamina -= cost;
  actor.counterKind = kind;
  actor.counterPose = .28;
  actor.counterCooldown = .80;
  if (kind === 'break') {
    actor.grab = rival.grab = false;
    actor.sweepWindup = rival.sweepWindup = 0;
    actor.gripLock = rival.gripLock = .62;
    actor.pulled = rival.pulled = 0;
    rival.offBalance = .36;
    return true;
  }

  const leverage = Math.min(1, Math.max(0, speed) / 1.45);
  rival.offBalance = .55 + leverage * .45;
  rival.balance = Math.max(0, rival.balance - pullBalanceLoss(rival, speed) - (sweep ? 5 : 0));
  if (rival.balance === 0) {
    rival.down = rival.fellFromClinch = true;
    actor.grab = rival.grab = false;
  }
  return true;
}

function tension(fighter: FighterState, dt: number) {
  fighter.gripPhase = fighter.grab ? fighter.gripPhase + dt : 0;
  const cycle = Math.max(0, Math.sin(fighter.gripPhase * 8));
  fighter.tug = fighter.grab ? .32 + cycle * cycle * .68 : 0;
}

export function tickCombat(player: FighterState, enemy: FighterState, dt: number, distance: number) {
  const playerContact = advance(player, distance, dt);
  const enemyContact = advance(enemy, distance, dt);
  const playerLanded = playerContact && hit(player, enemy);
  const enemyLanded = enemyContact && hit(enemy, player);
  updateGrip(player, enemy, player.grab, distance);
  updateGrip(enemy, player, enemy.grab, distance);
  tension(player, dt);
  tension(enemy, dt);
  player.pulled = enemy.tug;
  enemy.pulled = player.tug;
  player.balance = Math.max(0, player.balance - player.pulled * 22 * dt);
  enemy.balance = Math.max(0, enemy.balance - enemy.pulled * 22 * dt);
  player.fellFromClinch ||= player.balance <= 0 && player.pulled > 0 && enemyLanded !== "clean";
  player.down = player.health <= 0 || player.balance <= 0;
  enemy.fellFromClinch ||= enemy.balance <= 0 && enemy.pulled > 0 && playerLanded !== "clean";
  enemy.down = enemy.health <= 0 || enemy.balance <= 0;
  if (player.down || enemy.down) {
    player.grab = enemy.grab = false;
    player.tug = enemy.tug = player.pulled = enemy.pulled = 0;
  }
  return { playerLanded, enemyLanded };
}
