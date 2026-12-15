export type FightStyle = 'outboxer' | 'pressure' | 'clinch' | 'counter' | 'balanced';

export type Jersey = { primary: number; trim: number; helmet: number; number: string; crest: 'bars' | 'ring' | 'peaks' | 'diamond' };
export type Stance = { blade: number; lean: number; crouch: number; width: number; lead: number; rear: number };
export type Opponent = {
  name: string;
  label: string;
  style: FightStyle;
  range: number;
  pace: number;
  jersey: Jersey;
  stance: Stance;
  signature: string;
};

export const standardStance: Stance = { blade: -.48, lean: .10, crouch: 0, width: .24, lead: -.85, rear: -.74 };
export const harborJersey: Jersey = { primary: 0x145cc2, trim: 0xf1f5fa, helmet: 0x103976, number: '27', crest: 'bars' };
const ironJersey: Jersey = { primary: 0xc02532, trim: 0xf0b348, helmet: 0x47161b, number: '44', crest: 'ring' };

export const opponents: readonly Opponent[] = [
  {
    name: 'ROOKIE', label: 'Outside fighter', style: 'outboxer', range: 1.31, pace: 1.02,
    jersey: { primary: 0x16833e, trim: 0xf4f8d9, helmet: 0x204b2d, number: '18', crest: 'bars' },
    stance: { blade: -.65, lean: .04, crouch: -.04, width: .19, lead: -1.13, rear: -.66 },
    signature: 'Snap Jab',
  },
  {
    name: 'IRON', label: 'Pressure puncher', style: 'pressure', range: 1.00, pace: 1.36,
    jersey: ironJersey,
    stance: { blade: -.34, lean: .18, crouch: .08, width: .31, lead: -.90, rear: -.93 },
    signature: 'Hammer Hook',
  },
  {
    name: 'AVALANCHE', label: 'Clinch specialist', style: 'clinch', range: .98, pace: 1.24,
    jersey: { primary: 0xeeeeef, trim: 0x7930a0, helmet: 0x441854, number: '68', crest: 'peaks' },
    stance: { blade: -.28, lean: .17, crouch: .17, width: .36, lead: -1.35, rear: -.79 },
    signature: 'Jersey Sweep',
  },
  {
    name: 'BLACK ICE', label: 'Counterpuncher', style: 'counter', range: 1.25, pace: 1.18,
    jersey: { primary: 0x202638, trim: 0x51ebe7, helmet: 0x111721, number: '91', crest: 'diamond' },
    stance: { blade: -.55, lean: .02, crouch: .10, width: .23, lead: -.96, rear: -1.19 },
    signature: 'Cold Counter',
  },
];

export const quickOpponent: Opponent = {
  name: 'IRON', label: 'Balanced', style: 'balanced', range: 1.19, pace: 1.15,
  jersey: ironJersey, stance: standardStance, signature: '',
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
