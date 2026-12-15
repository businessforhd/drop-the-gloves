export type FightStyle = 'outboxer' | 'pressure' | 'clinch' | 'counter' | 'balanced';

export type Opponent = {
  name: string;
  label: string;
  style: FightStyle;
  range: number;
  pace: number;
};

export const opponents: readonly Opponent[] = [
  { name: 'ROOKIE', label: 'Outside fighter', style: 'outboxer', range: 1.31, pace: 1.02 },
  { name: 'IRON', label: 'Pressure puncher', style: 'pressure', range: 1.00, pace: 1.36 },
  { name: 'AVALANCHE', label: 'Clinch specialist', style: 'clinch', range: .98, pace: 1.24 },
  { name: 'BLACK ICE', label: 'Counterpuncher', style: 'counter', range: 1.25, pace: 1.18 },
];

export const quickOpponent: Opponent = {
  name: 'IRON', label: 'Balanced', style: 'balanced', range: 1.19, pace: 1.15,
};

const saveKey = 'dtg-career-v1';

export class Career {
  stage = 0;

  constructor() {
    try {
      const saved = Number(localStorage.getItem(saveKey));
      if (Number.isInteger(saved) && saved >= 0 && saved <= opponents.length) this.stage = saved;
    } catch {
      // Storage can be unavailable in private or embedded browsing.
    }
  }

  win() {
    this.stage = Math.min(this.stage + 1, opponents.length);
    try {
      localStorage.setItem(saveKey, String(this.stage));
    } catch {
      // Continue the current session even if saving fails.
    }
  }
}
