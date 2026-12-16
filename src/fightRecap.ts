import { strikeStats } from './combat';
import type { FighterState, Punch } from './state';

type Contact = false | 'blocked' | 'clean';
const punchNames: Record<Punch,string> = { jab:'Jab', left:'Left hook', right:'Right hook', upper:'Uppercut' };

class FighterTotals {
  clean = 0;
  blocked = 0;
  dodged = 0;
  breaks = 0;
  private chain: Punch[] = [];
  private bestChain: Punch[] = [];

  contact(fighter: FighterState, outcome: Contact) {
    if (outcome !== 'clean') {
      this.chain = [];
      return;
    }
    this.clean++;
    if (fighter.linkedFrom === null) this.chain = [];
    this.chain.push(fighter.punch);
    if (this.chain.length > this.bestChain.length) this.bestChain = [...this.chain];
  }

  combination() {
    return this.bestChain.length > 1 ? this.bestChain.map(punch=>punchNames[punch]).join(' → ') : 'No linked hits';
  }
}

export class FightRecap {
  private player = new FighterTotals();
  private enemy = new FighterTotals();

  record(
    player: FighterState, enemy: FighterState, distance: number,
    playerContact: boolean, enemyContact: boolean, playerLanded: Contact, enemyLanded: Contact,
    playerBreak: boolean, enemyBreak: boolean,
  ) {
    if (playerContact) this.contact(player, enemy, this.player, this.enemy, playerLanded, distance);
    if (enemyContact) this.contact(enemy, player, this.enemy, this.player, enemyLanded, distance);
    if (playerBreak) this.player.breaks++;
    if (enemyBreak) this.enemy.breaks++;
  }

  private contact(attacker: FighterState, defender: FighterState, offense: FighterTotals, defense: FighterTotals, result: Contact, distance: number) {
    offense.contact(attacker,result);
    if (result === 'blocked') defense.blocked++;
    if (!result && defender.dodge && distance <= strikeStats(attacker).reach) defense.dodged++;
  }

  show(opponent: string, player: FighterState, enemy: FighterState, remaining: number) {
    document.getElementById('recapOpponent')!.textContent = opponent;
    document.getElementById('recapTime')!.textContent = (60-Math.max(0,remaining)).toFixed(1)+' s on the ice';
    const stats: [string, string | number, string | number][] = [
      ['Clean punches',this.player.clean+' / '+player.strikeId,this.enemy.clean+' / '+enemy.strikeId],
      ['Longest clean combo',this.player.combination(),this.enemy.combination()],
      ['Blocks',this.player.blocked,this.enemy.blocked],
      ['Dodges',this.player.dodged,this.enemy.dodged],
      ['Grip breaks',this.player.breaks,this.enemy.breaks],
      ['Health left',Math.ceil(player.health),Math.ceil(enemy.health)],
    ];
    document.getElementById('recapRows')!.replaceChildren(...stats.map(([label,home,away])=>{
      const row=document.createElement('tr');
      const name=document.createElement('th');name.scope='row';name.textContent=label;
      const first=document.createElement('td');first.textContent=String(home);
      const second=document.createElement('td');second.textContent=String(away);
      row.append(name,first,second);
      return row;
    }));
  }
}
