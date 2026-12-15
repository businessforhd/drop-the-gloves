import { attack, startSweep, strikeStats } from './combat';
import type { FightStyle } from './career';
import type { FighterState, Punch, SignatureStrike } from './state';

type SignatureMove = 'snap' | 'hammer' | 'sweep' | 'cold';
type Move = SignatureMove | 'jab' | 'right';
type Variation = 'signature' | 'feint' | 'jab' | 'right';
type DrillGrade = 'On time' | 'Too early' | 'Too late' | 'No counter' | 'Grip escaped' | 'Good read' | 'Bit on the feint';
export type DrillResult = { grade: DrillGrade; move: Move; feint: boolean };

class DrillMix {
  private bag: Variation[] = [];
  private previous: Variation | null = null;

  next() {
    if (!this.bag.length) this.bag = ['signature', 'signature', 'feint', 'jab', 'right'];
    const choices = this.bag.filter(move => move !== this.previous || this.bag.every(item => item === move));
    const next = choices[Math.floor(Math.random() * choices.length)];
    this.bag.splice(this.bag.indexOf(next), 1);
    this.previous = next;
    return next;
  }


}
type Controls = { block: boolean; dodge: boolean; retreat: boolean; break: boolean };

const moveForStyle: Partial<Record<FightStyle, SignatureMove>> = {
  outboxer: 'snap', pressure: 'hammer', clinch: 'sweep', counter: 'cold',
};
const moves: Record<Move, { control: keyof Controls; prompt: string; success: string }> = {
  snap: { control: 'block', prompt: 'Hold Block (L) through impact.', success: 'Your guard was up when the jab landed.' },
  hammer: { control: 'dodge', prompt: 'Dodge late with W/S or a sharp vertical stick move.', success: 'The hook passed during your dodge.' },
  sweep: { control: 'break', prompt: 'Tap Break (L) after the sweep tell starts.', success: 'You broke the grip before the sweep.' },
  cold: { control: 'retreat', prompt: 'Skate backward (A or stick left) as the tell starts.', success: 'You were out of uppercut range at impact.' },
  jab: { control: 'block', prompt: 'Read the quick extension and block or dodge.', success: 'You defended the regular jab.' },
  right: { control: 'block', prompt: 'Read the rear shoulder and block or dodge.', success: 'You defended the regular hook.' },
};
const moveNames: Record<Move, string> = {
  snap: 'Snap Jab', hammer: 'Hammer Hook', sweep: 'Jersey Sweep',
  cold: 'Cold Counter', jab: 'Regular jab', right: 'Regular hook',
};
const practice: Record<Move, string> = {
  snap: 'Hold your guard through the lead-hand jab.',
  hammer: 'Wait for the coiled shoulder to unwind before dodging.',
  sweep: 'Break the grip after the skates plant, before the pull.',
  cold: 'Start skating backward as soon as Black Ice drops low.',
  jab: 'Watch the lead hand and hold guard through contact.',
  right: 'Watch the rear shoulder and block or dodge as it turns.',
};

export class AdvancedSession {
  readonly length = 10;
  private mix = new DrillMix();
  private results: DrillResult[] = [];
  private feedbackTime = 0;
  get completed() { return this.results.length; }
  get attempt() { return Math.min(this.completed + 1, this.length); }
  get complete() { return this.completed === this.length; }

  next() { return this.mix.next(); }

  record(result: DrillResult) {
    this.results.push(result);
    this.feedbackTime = 1.35;
  }

  tick(dt: number) {
    if (this.feedbackTime <= 0) return false;
    this.feedbackTime = Math.max(0, this.feedbackTime - dt);
    return this.feedbackTime === 0;
  }

  summary() {
    const strikes = this.results.filter(result => !result.feint);
    const feints = this.results.filter(result => result.feint);
    const count = (grade: DrillGrade) => strikes.filter(result => result.grade === grade).length;
    const onTime = count('On time'), early = count('Too early'), late = count('Too late');
    const missed = strikes.length - onTime - early - late;
    const reads = feints.filter(result => result.grade === 'Good read').length;
    const bites = feints.length - reads;
    const trouble = new Map<Move, number>();
    for (const result of strikes) {
      if (result.grade !== 'On time') trouble.set(result.move, (trouble.get(result.move) ?? 0) + 1);
    }
    const targets = [...trouble.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
    const advice = targets.map(([move]) => moveNames[move] + ' — ' + practice[move]);
    if (bites > 0) advice.push('Feints — Watch for the follow-through before you commit to a dodge or grip break.');
    if (!advice.length) advice.push('Try another rival to practice a different signature windup.');
    return {
      timing: onTime+' / '+strikes.length+' on time · '+early+' early · '+late+' late · '+missed+' missed',
      feints: reads+' / '+feints.length+' feints read · '+bites+(bites === 1 ? ' bite' : ' bites'),
      advice,
    };
  }
}

const strikes: Record<SignatureStrike, Punch> = { snap: 'jab', hammer: 'right', cold: 'upper' };
const setupTime = .75;
const retryWindow = .52;

export class SignatureDrill {
  private move: Move;
  private elapsed = 0;
  private launchAt: number;
  private feint: boolean;
  readonly advanced: boolean;
  private releaseAt: number | null = null;
  private reactedToFeint = false;
  private previousInput = false;
  private attemptTime: number | null = null;
  private impactTime: number | null = null;
  private launched = false;
  private finished = false;

  constructor(
    style: FightStyle,
    private show: (headline: string, description: string, result?: DrillResult) => void,
    variation: Variation | null = null,
  ) {
    this.advanced = variation !== null;
    this.feint = variation === 'feint';
    this.move = variation === 'jab' || variation === 'right' ? variation : moveForStyle[style]!;
    this.launchAt = this.advanced ? .55 + Math.random() * .75 : setupTime;
    this.show(this.advanced ? 'Watch the opponent' : 'Get ready', this.advanced ? '' : moves[this.move].prompt);
  }

  prepare(player: FighterState, enemy: FighterState, dt: number) {
    this.elapsed += dt;
    if (this.finished) return;
    if (this.move === 'sweep' && this.elapsed <= dt) enemy.grab = true;
    if (!this.launched && this.elapsed >= this.launchAt) {
      this.launched = true;
      if (!this.advanced) this.show('Read the windup', moves[this.move].prompt);
      if (this.move === 'sweep') {
        if (!startSweep(enemy, player)) {
          this.finish('Too early', 'The grip opened before Avalanche planted their skates.');
          return;
        }
      } else if (this.move === 'jab' || this.move === 'right') {
        attack(enemy, this.move);
      } else {
        attack(enemy, strikes[this.move], this.move);
      }
    }
    if (!this.feint || !this.launched || this.releaseAt !== null) return;

    const stats = strikeStats(enemy);
    const commitment = this.move === 'sweep' ? .34 : stats.duration * stats.contact * .63;
    if (this.elapsed - this.launchAt + dt < commitment) return;
    enemy.attack = 0;
    enemy.sweepWindup = 0;
    enemy.grab = false;
    this.releaseAt = this.elapsed;
  }

  observeInput(controls: Controls) {
    const regular = this.move === 'jab' || this.move === 'right';
    const input = this.feint || regular ? Object.values(controls).some(Boolean) : controls[moves[this.move].control];
    if (this.feint && input && this.releaseAt === null) this.reactedToFeint = true;
    if (input && (!this.previousInput || this.move === 'sweep')) {
      this.attemptTime = this.elapsed;
      if (this.impactTime !== null && !this.finished) this.finish('Too late', 'Your response came after impact. Start while the opponent is still winding up.');
    }
    this.previousInput = input;
  }

  observeOutcome(enemy: FighterState, landed: false | 'blocked' | 'clean', brokeGrip: boolean, swept: boolean, distance: number) {
    if (this.finished) return;
    if (this.feint) {
      if (brokeGrip || this.releaseAt !== null && this.elapsed - this.releaseAt >= .23) {
        if (this.reactedToFeint || brokeGrip) this.finish('Bit on the feint', 'The rival sold the windup, then pulled out. Wait for the full motion before committing.');
        else this.finish('Good read', 'The rival pulled out before impact. You held your response.');
      }
      return;
    }
    if (this.impactTime !== null) {
      if (this.elapsed - this.impactTime >= retryWindow) {
        const title = this.attemptTime === null ? 'No counter' : 'Too early';
        const detail = this.attemptTime === null ? moves[this.move].prompt :
          this.move === 'hammer' ? 'Your dodge ended before the hook arrived. Wait for the shoulder to unwind.' :
          this.move === 'snap' ? 'Your guard dropped before impact. Hold Block until the jab lands.' :
          this.move === 'cold' ? 'Your response ended before impact. Keep moving back until the uppercut misses.' :
          'Your defense ended before the strike arrived. Hold guard longer or dodge closer to impact.';
        this.finish(title, detail);
      }
      return;
    }
    if (this.move === 'sweep' && brokeGrip) {
      if (this.elapsed < this.launchAt) this.finish('Too early', 'You broke the grip before the tell. Wait for Avalanche to plant their skates.');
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
      this.move === 'cold' ? !landed && distance > strikeStats(enemy).reach :
      this.move !== 'sweep' && (landed === 'blocked' || !landed && this.attemptTime !== null);
    if (success) {
      this.finish('On time', moves[this.move].success);
    } else if (this.move === 'cold' && this.previousInput) {
      this.finish('Too late', 'You were still in range at impact. Start skating back when Black Ice drops low.');
    } else {
      this.show('Impact', this.advanced ? '' : moves[this.move].prompt);
    }
  }

  private finish(headline: DrillGrade, description: string) {
    this.finished = true;
    const name = moveNames[this.move];
    this.show(headline, this.advanced ? (this.feint ? name+' feint' : name)+'. '+description : description,
      { grade: headline, move: this.move, feint: this.feint });
  }
}
