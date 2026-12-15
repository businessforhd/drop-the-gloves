import { FighterState, type Punch } from './state';

export const punches = {
  jab:   { damage: 7,  cost: 8,  duration: .32, contact: .39, reach: 1.39 },
  left:  { damage: 13, cost: 14, duration: .52, contact: .48, reach: 1.29 },
  right: { damage: 15, cost: 16, duration: .56, contact: .5,  reach: 1.32 },
  upper: { damage: 19, cost: 22, duration: .7,  contact: .46, reach: 1.23 },
};

export function attack(fighter: FighterState, punch: Punch) {
  const { cost, duration } = punches[punch];
  if (fighter.cooldown > 0 || fighter.stamina < cost || fighter.down || fighter.block || fighter.dodge) return;
  fighter.punch = punch;
  fighter.stamina -= cost;
  fighter.attack = duration;
  fighter.cooldown = duration + .18;
  fighter.hit = false;
}

function advance(fighter: FighterState, distance: number, dt: number) {
  fighter.contactTime = Math.max(0, fighter.contactTime - dt);
  fighter.impact = Math.max(0, fighter.impact - dt * 2.8);
  fighter.guardImpact = Math.max(0, fighter.guardImpact - dt * 5.8);
  fighter.cooldown = Math.max(0, fighter.cooldown - dt);
  fighter.grab &&= distance < 1.65 && fighter.stamina > 1 && !fighter.block;
  const staminaRate = fighter.grab ? -12 : fighter.block ? 5 : fighter.attack > 0 ? 4 : 14;
  fighter.stamina = Math.min(100, Math.max(0, fighter.stamina + dt * staminaRate));
  fighter.balance = Math.min(100, fighter.balance + dt * 7);
  if (fighter.down || fighter.attack <= 0) return false;

  const { duration, contact, reach } = punches[fighter.punch];
  fighter.attack = Math.max(0, fighter.attack - dt);
  if (fighter.hit || fighter.attack > duration * (1 - contact)) return false;
  fighter.hit = true;
  return distance <= reach;
}

function hit(attacker: FighterState, defender: FighterState) {
  if (defender.dodge) return false;
  attacker.contactTime = .12;
  const { damage } = punches[attacker.punch];
  const guarded = defender.block && defender.stamina >= 5;
  attacker.guardedContact = guarded;
  if (guarded) {
    defender.stamina = Math.max(0, defender.stamina - damage * .55);
    defender.guardImpact = Math.min(1, .38 + damage / 32);
  } else {
    defender.impact = Math.min(1, .22 + damage / 20);
  }
  defender.recoil = attacker.punch === 'left' ? -1 : 1;
  defender.health = Math.max(0, defender.health - damage * (guarded ? .2 : 1));
  defender.balance = Math.max(0, defender.balance - damage * (guarded ? .45 : 1.8));
  return guarded ? 'blocked' : 'clean';
}

export function tickCombat(player: FighterState, enemy: FighterState, dt: number, distance: number) {
  const playerContact = advance(player, distance, dt);
  const enemyContact = advance(enemy, distance, dt);
  const playerLanded = playerContact && hit(player, enemy);
  const enemyLanded = enemyContact && hit(enemy, player);
  if (player.grab && !enemy.dodge) enemy.balance = Math.max(0, enemy.balance - 19 * dt);
  if (enemy.grab && !player.dodge) player.balance = Math.max(0, player.balance - 19 * dt);
  player.down = player.health <= 0 || player.balance <= 0;
  enemy.down = enemy.health <= 0 || enemy.balance <= 0;
  return { playerLanded, enemyLanded };
}
