import { attack, startSweep, strikeStats } from './combat';
import type { FightStyle } from './career';
import type { FighterState, Punch, SignatureStrike } from './state';

type SignatureMove = 'snap' | 'hammer' | 'sweep' | 'cold';
type Move = SignatureMove | 'jab' | 'right';
type Variation = 'signature' | 'feint' | 'jab' | 'right';
type DrillGrade = 'On time' | 'Too early' | 'Too late' | 'No counter' | 'Grip escaped' | 'Good read' | 'Bit on the feint';
export type DrillResult = { grade: DrillGrade; move: Move; feint: boolean };

const variations: readonly Variation[] = ['signature', 'feint', 'jab', 'right'];
type Debt = Record<Variation, number>;
type SessionScore = {
  strikes: number; onTime: number; feints: number; reads: number; tier: number;
};
type Progress = { completed: number; recent: SessionScore[]; debt: Debt };
type Attempt = { variation: Variation; delay: number; tempo: number };

const blankDebt = (): Debt => ({ signature: 0, feint: 0, jab: 0, right: 0 });
const progressKey = (style: FightStyle) => 'dtg-advanced-v1-' + style;
const rate = (part: number, total: number) => total ? Math.round(part / total * 100) : 0;

export function loadDrillProgress(style: FightStyle): Progress {
  const empty: Progress = { completed: 0, recent: [], debt: blankDebt() };
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey(style)) ?? 'null');
    if (!saved || !Number.isSafeInteger(saved.completed) || saved.completed < 0 || !Array.isArray(saved.recent)) return empty;
    const recent = saved.recent.filter((value: SessionScore) => value &&
      Number.isInteger(value.strikes) && value.strikes >= 0 && value.strikes <= 10 &&
      Number.isInteger(value.feints) && value.feints >= 0 && value.strikes + value.feints === 10 &&
      Number.isInteger(value.onTime) && value.onTime >= 0 && value.onTime <= value.strikes &&
      Number.isInteger(value.reads) && value.reads >= 0 && value.reads <= value.feints &&
      Number.isInteger(value.tier) && value.tier >= 1 && value.tier <= 3).slice(-5);
    const debt = blankDebt();
    for (const kind of variations) {
      const value = saved.debt?.[kind];
      if (typeof value === 'number' && Number.isFinite(value)) debt[kind] = Math.max(0, Math.min(4, value));
    }
    return { completed: Math.max(saved.completed, recent.length), recent, debt };
  } catch {
    return empty;
  }
}

export function formatDrillProgress(progress: Progress) {
  if (!progress.recent.length) return 'No completed Advanced sessions for this rival.';
  const first = progress.completed - progress.recent.length + 1;
  return progress.recent.slice(-3).map((entry, index, shown) => {
    const number = first + progress.recent.length - shown.length + index;
    return 'Session '+number+' � '+rate(entry.onTime,entry.strikes)+'% on time � '+rate(entry.reads,entry.feints)+'% feints read � Tempo '+entry.tier;
  }).join('\n');
}

function category(result: DrillResult): Variation {
  return result.feint ? 'feint' : result.move === 'jab' || result.move === 'right' ? result.move : 'signature';
}

function succeeded(result: DrillResult) {
  return result.grade === 'On time' || result.grade === 'Good read';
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
  private baseline: Variation[] = ['signature', 'signature', 'feint', 'jab', 'right'];
  private previous: Variation | null = null;
  private run = 0;
  private progress: Progress;
  private debt: Debt;
  private peakTier = 1;
  private saved = false;
  constructor(private style: FightStyle) {
    this.progress = loadDrillProgress(style);
    this.debt = { ...this.progress.debt };
  }

  private tempoTier() {
    const recent = this.progress.recent.slice(-3);
    const live = this.results.slice(-6);
    const strikes = recent.reduce((sum, s) => sum + s.strikes, 0) + live.filter(r => !r.feint).length;
    const feints = recent.reduce((sum, s) => sum + s.feints, 0) + live.filter(r => r.feint).length;
    const onTime = recent.reduce((sum, s) => sum + s.onTime, 0) + live.filter(r => r.grade === 'On time').length;
    const reads = recent.reduce((sum, s) => sum + s.reads, 0) + live.filter(r => r.grade === 'Good read').length;
    if (strikes >= 8 && feints >= 2 && onTime / strikes >= .82 && reads / feints >= .75) return 3;
    if (strikes >= 3 && onTime / strikes >= .65 && (!feints || reads / feints >= .45)) return 2;
    return 1;
  }
  private results: DrillResult[] = [];
  private feedbackTime = 0;
  get completed() { return this.results.length; }
  get attempt() { return Math.min(this.completed + 1, this.length); }
  get complete() { return this.completed === this.length; }

  next(): Attempt {
    const baselineSlot = this.completed < 2 || this.completed < 9 && this.completed % 2 === 1;
    const pool = baselineSlot && this.baseline.length ? this.baseline : variations;
    const eligible = pool.filter(move => move !== this.previous || this.run < 2);
    const choices = eligible.length ? eligible : pool;
    const weight = (move: Variation) => 1 + (baselineSlot ? 0 : this.debt[move] * 3);
    let draw = Math.random() * choices.reduce((sum, move) => sum + weight(move), 0);
    const variation = choices.find(move => (draw -= weight(move)) < 0) ?? choices[choices.length - 1];
    if (pool === this.baseline) this.baseline.splice(this.baseline.indexOf(variation), 1);
    this.run = variation === this.previous ? this.run + 1 : 1;
    this.previous = variation;
    const tier = this.tempoTier();
    this.peakTier = Math.max(this.peakTier, tier);
    const spread = [0, .04, .15, .23][tier];
    return {
      variation,
      delay: .85 + (Math.random() - .5) * [.0, .58, .99, 1.30][tier],
      tempo: 1 + (Math.random() * 2 - 1) * spread,
    };
  }

  record(result: DrillResult) {
    this.results.push(result);
    const kind = category(result);
    this.debt[kind] = Math.max(0, Math.min(4, this.debt[kind] + (succeeded(result) ? -.75 : 1)));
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
    if (this.complete && !this.saved) {
      this.saved = true;
      const score = { strikes: strikes.length, feints: feints.length, onTime, reads, tier: this.peakTier };
      this.progress = {
        completed: this.progress.completed + 1,
        recent: [...this.progress.recent, score].slice(-5),
        debt: this.debt,
      };
      try { localStorage.setItem(progressKey(this.style), JSON.stringify(this.progress)); } catch {}
    }
    return {
      history: formatDrillProgress(this.progress),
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
  private tempo: number;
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
    attempt: Attempt | null = null,
  ) {
    const variation = attempt?.variation ?? null;
    this.advanced = attempt !== null;
    this.feint = variation === 'feint';
    this.move = variation === 'jab' || variation === 'right' ? variation : moveForStyle[style]!;
    this.launchAt = attempt?.delay ?? setupTime;
    this.tempo = attempt?.tempo ?? 1;
    this.show(this.advanced ? 'Watch the opponent' : 'Get ready', this.advanced ? '' : moves[this.move].prompt);
  }

  prepare(player: FighterState, enemy: FighterState, dt: number) {
    this.elapsed += dt;
    if (this.finished) return;
    if (this.move === 'sweep' && this.elapsed <= dt) enemy.grab = true;
    if (!this.launched && this.elapsed >= this.launchAt) {
      this.launched = true;
      enemy.windupScale = this.tempo;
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
    const commitment = this.move === 'sweep' ? .34 * this.tempo : stats.duration * stats.contact * .63;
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
