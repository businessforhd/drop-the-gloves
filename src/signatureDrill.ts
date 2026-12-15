import { attack, startSweep, strikeStats } from './combat';
import type { FightStyle } from './career';
import type { FighterState, Punch, SignatureStrike } from './state';

type Move = 'snap' | 'hammer' | 'sweep' | 'cold';
type Controls = { block: boolean; dodge: boolean; retreat: boolean; break: boolean };

const moveForStyle: Partial<Record<FightStyle, Move>> = {
  outboxer: 'snap', pressure: 'hammer', clinch: 'sweep', counter: 'cold',
};
const moves: Record<Move, { control: keyof Controls; prompt: string; success: string }> = {
  snap: { control: 'block', prompt: 'Hold Block (L) through impact.', success: 'Your guard was up when the jab landed.' },
  hammer: { control: 'dodge', prompt: 'Dodge late with W/S or a sharp vertical stick move.', success: 'The hook passed during your dodge.' },
  sweep: { control: 'break', prompt: 'Tap Break (L) after the sweep tell starts.', success: 'You broke the grip before the sweep.' },
  cold: { control: 'retreat', prompt: 'Skate backward (A or stick left) as the tell starts.', success: 'You were out of uppercut range at impact.' },
};
const strikes: Record<SignatureStrike, Punch> = { snap: 'jab', hammer: 'right', cold: 'upper' };
const setupTime = .75;
const retryWindow = .52;

export class SignatureDrill {
  private move: Move;
  private elapsed = 0;
  private previousInput = false;
  private attemptTime: number | null = null;
  private impactTime: number | null = null;
  private launched = false;
  private finished = false;

  constructor(style: FightStyle, private show: (headline: string, description: string, replay: boolean) => void) {
    this.move = moveForStyle[style]!;
    this.show('Get ready', moves[this.move].prompt, false);
  }

  prepare(player: FighterState, enemy: FighterState, dt: number) {
    this.elapsed += dt;
    if (this.finished || this.launched) return;
    if (this.move === 'sweep' && this.elapsed <= dt) enemy.grab = true;
    if (this.elapsed < setupTime) return;

    this.launched = true;
    this.show('Read the tell', moves[this.move].prompt, false);
    if (this.move === 'sweep') {
      if (!startSweep(enemy, player)) this.finish('Too early', 'The grip opened before Avalanche planted their skates.');
    } else {
      attack(enemy, strikes[this.move], this.move);
    }
  }

  observeInput(controls: Controls) {
    const input = controls[moves[this.move].control];
    if (input && (!this.previousInput || this.move === 'sweep')) {
      this.attemptTime = this.elapsed;
      if (this.impactTime !== null && !this.finished) this.finish('Too late', 'Your response came after impact. Start before the meter runs out.');
    }
    this.previousInput = input;
  }

  observeOutcome(enemy: FighterState, landed: false | 'blocked' | 'clean', brokeGrip: boolean, swept: boolean, distance: number) {
    if (this.finished) return;
    if (this.impactTime !== null) {
      if (this.elapsed - this.impactTime >= retryWindow) {
        const title = this.attemptTime === null ? 'No counter' : 'Too early';
        const detail = this.attemptTime === null ? moves[this.move].prompt :
          this.move === 'hammer' ? 'Your dodge ended before the hook arrived. Wait until the meter is almost empty.' :
          this.move === 'snap' ? 'Your guard dropped before impact. Hold Block until the jab lands.' :
          'Your response ended before impact. Keep moving back until the uppercut misses.';
        this.finish(title, detail);
      }
      return;
    }
    if (this.move === 'sweep' && brokeGrip) {
      if (this.elapsed < setupTime) this.finish('Too early', 'You broke the grip before the tell. Wait for Avalanche to plant their skates.');
      else this.finish('On time', moves.sweep.success);
      return;
    }
    if (!this.launched) return;
    if (this.move === 'sweep' && !swept) {
      if (!enemy.grab && enemy.sweepWindup === 0) this.finish('Grip escaped', 'Try again and use Break during the sweep tell.');
      return;
    }
    if (this.move !== 'sweep' && !enemy.hit) return;
    this.impactTime = this.elapsed;
    const success = this.move === 'snap' ? landed === 'blocked' :
      this.move === 'hammer' ? !landed && distance <= strikeStats(enemy).reach :
      this.move === 'cold' ? !landed && distance > strikeStats(enemy).reach : false;
    if (success) {
      this.finish('On time', moves[this.move].success);
    } else if (this.move === 'cold' && this.previousInput) {
      this.finish('Too late', 'You were still in range at impact. Start skating back when Black Ice drops low.');
    } else {
      this.show('Impact', moves[this.move].prompt, false);
    }
  }

  private finish(headline: string, description: string) {
    this.finished = true;
    this.show(headline, description, true);
  }
}
