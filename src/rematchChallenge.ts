import type { FightStyle } from './career';

type ChallengeEvent = 'snapBlock' | 'hammerDodge' | 'sweepBreak' | 'coldWhiff';

const challenges: Partial<Record<FightStyle, { title: string; verb: string; event: ChallengeEvent; goal: number }>> = {
  outboxer: { title: 'Read the Jab', verb: 'Block 2 Snap Jabs and win', event: 'snapBlock', goal: 2 },
  pressure: { title: 'Slip the Hammer', verb: 'Dodge a Hammer Hook and win', event: 'hammerDodge', goal: 1 },
  clinch: { title: 'Break the Sweep', verb: 'Break a Jersey Sweep and win', event: 'sweepBreak', goal: 1 },
  counter: { title: 'Leave Them Cold', verb: 'Skate out of Cold Counter range and win', event: 'coldWhiff', goal: 1 },
};

type BestResult = { bestCount: number; wins: number; clearTime: number | null; fastestWin: number | null };
const empty = (): BestResult => ({ bestCount: 0, wins: 0, clearTime: null, fastestWin: null });
const key = (style: FightStyle) => 'dtg-rematch-v1-' + style;
const seconds = (value: number) => (value / 10).toFixed(1) + ' s';

function read(style: FightStyle): BestResult {
  try {
    const value = JSON.parse(localStorage.getItem(key(style)) ?? 'null');
    if (!value) return empty();
    const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
    const time = (n: number) => integer(n) && n <= 600 ? n : null;
    return {
      bestCount: integer(value.bestCount) ? value.bestCount : 0,
      wins: integer(value.wins) ? value.wins : 0,
      clearTime: time(value.clearTime),
      fastestWin: time(value.fastestWin),
    };
  } catch {
    return empty();
  }
}

export function rematchDetails(style: FightStyle) {
  const challenge = challenges[style]!;
  const record = read(style);
  const best = record.clearTime !== null ? 'Challenge best '+seconds(record.clearTime) :
    record.bestCount || record.wins ? 'Best '+record.bestCount+' / '+challenge.goal+' · '+record.wins+(record.wins===1?' win':' wins') :
    'No result yet';
  return { ...challenge, best, cleared: record.clearTime !== null };
}

export class RematchChallenge {
  private count = 0;
  private finished = false;
  readonly details;

  constructor(private style: FightStyle) {
    this.details = rematchDetails(style);
  }

  note(event: ChallengeEvent) {
    if (!this.finished && event === this.details.event) this.count++;
  }

  progress() {
    return Math.min(this.count, this.details.goal)+' / '+this.details.goal;
  }

  finish(won: boolean, remaining: number) {
    if (this.finished) return null;
    this.finished = true;
    const time = Math.max(0, Math.min(600, Math.round((60 - remaining) * 10)));
    const previous = read(this.style);
    const bestTime = (record: number | null) => record === null ? time : Math.min(record, time);
    const cleared = won && this.count >= this.details.goal;
    const record: BestResult = {
      bestCount: Math.max(previous.bestCount, Math.min(this.count, this.details.goal)),
      wins: previous.wins + Number(won),
      clearTime: cleared ? bestTime(previous.clearTime) : previous.clearTime,
      fastestWin: won ? bestTime(previous.fastestWin) : previous.fastestWin,
    };
    try { localStorage.setItem(key(this.style), JSON.stringify(record)); } catch {}
    const headline = cleared ? previous.clearTime === null || time < previous.clearTime ? 'New challenge best' : 'Challenge cleared' : 'Challenge incomplete';
    const best = record.clearTime !== null ? ' · Best clear '+seconds(record.clearTime) :
      record.fastestWin !== null ? ' · Fastest win '+seconds(record.fastestWin) : '';
    return headline+' · '+this.progress()+best;
  }
}
