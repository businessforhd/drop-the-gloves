export const opponents = [
  { name: 'ROOKIE' },
  { name: 'IRON' },
  { name: 'AVALANCHE' },
  { name: 'BLACK ICE' },
];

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
