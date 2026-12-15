import { strikeStats, sweepWindupDuration } from './combat';
import type { FighterState } from './state';

const cues = {
  snap: ['Snap Jab', 'Lead hand lifts · Block'],
  hammer: ['Hammer Hook', 'Shoulder coils · Dodge as it swings'],
  sweep: ['Jersey Sweep', 'Skates plant · Break the grip'],
  cold: ['Cold Counter', 'Drops low · Skate back'],
};

export function createSignatureTell() {
  const panel = document.getElementById('signatureTell')!;
  const title = panel.querySelector('strong')!;
  const hint = panel.querySelector('span')!;
  const bar = panel.querySelector('i')!;
  let previous: keyof typeof cues | null = null;
  return (fighter: FighterState, active: boolean) => {
    const move = active ? fighter.sweepWindup > 0 ? 'sweep' :
      fighter.attack > 0 && !fighter.hit ? fighter.signature : null : null;
    if (move !== previous) {
      panel.hidden = move === null;
      if (move) [title.textContent, hint.textContent] = cues[move];
      previous = move;
    }
    if (!move) return;
    const stats = strikeStats(fighter);
    const fraction = move === 'sweep' ? fighter.sweepWindup / (sweepWindupDuration * fighter.windupScale) :
      1 - (stats.duration - fighter.attack) / (stats.duration * stats.contact);
    bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, fraction)) + ')';
  };
}
