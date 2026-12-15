import { attack, updateGrip } from './combat';
import { FighterState } from './state';

export class AI {
  timer = 0;

  update(f: FighterState, player: FighterState, dt: number, training: boolean, distance: number, level: number) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = .24 - level * .035 + Math.random() * (.58 - level * .09);
    f.block = false;
    f.dodge = false;
    if (training || f.down || distance >= 1.44) f.grab = false;
    if (training || f.down || f.attack > 0 || distance >= 1.8) return;

    if (f.grab && f.stamina > 25 && f.gripPhase < 2.1) {
      attack(f, Math.random() < .65 ? 'right' : 'upper');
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
    if ((player.block && choice < .48) || choice > .87 && choice < .97) {
      updateGrip(f, player, true, distance);
      return;
    }
    if (choice < .68 + level * .07) {
      attack(f, distance > 1.5 || f.stamina < 32 ? 'jab' : choice < .16 ? 'upper' : choice < .42 ? 'left' : 'right');
    }
  }
}
