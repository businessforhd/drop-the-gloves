import type { FightStyle, Opponent } from './career';
import { attack, PunchBuffer, punchReach, pullBalanceLoss, strikeStats, updateGrip } from './combat';
import type { FighterState, Punch } from './state';

type Counter = 'break' | 'pull';

export class AI {
  private timer = 0;
  private grabHeld = false;
  private gripLatched = false;
  private recentGrabTime = 0;
  private grabReads = 0;
  private punishTime = 0;
  private counterWindow = 0;
  private sawContact = false;

  private comboBuffer = new PunchBuffer();
  private combo: Punch[] = [];
  private comboGrip = false;
  private comboQueued = false;
  private comboTime = 0;
  private playerStrike = 0;
  private playerSequence: Punch[] = [];
  private sequenceGap = 0;
  private reads = new Map<string, { count: number; expires: number }>();
  private elapsed = 0;
  private readStrike = false;
  private readDefense = 0;
  private readPunish = 0;

  private clearCombo() {
    this.combo = [];
    this.comboQueued = false;
    this.comboBuffer.reset();
  }

  private openCombo(f: FighterState, opener: Punch, followups: Punch[]) {
    if (!attack(f, opener)) return false;
    this.clearCombo();
    this.combo = followups;
    this.comboGrip = f.grab;
    this.comboTime = strikeStats(f).duration + .23;
    return true;
  }

  private continueCombo(f: FighterState, target: FighterState, distance: number, dt: number) {
    const next = this.combo[0];
    if (!next) return false;
    this.comboTime -= dt;
    if (this.comboTime <= 0 || f.grab !== this.comboGrip || f.counterPose > 0 ||
      f.dodge || f.block || target.dodge || f.impact > .72 || f.hit && !f.connected) {
      this.clearCombo();
      return false;
    }
    if (!f.connected || distance > punchReach(next, f.grab) + .035) return true;

    const input = this.comboQueued ? null : next;
    this.comboQueued = true;
    if (this.comboBuffer.step(f,input,false,dt)) {
      this.combo.shift();
      this.comboQueued = false;
      this.comboTime = strikeStats(f).duration + .23;
    }
    return true;
  }

  private observeSequence(player: FighterState, dt: number) {
    this.elapsed += dt;
    this.sequenceGap += dt;
    this.readDefense = Math.max(0,this.readDefense-dt);
    this.readPunish = Math.max(0,this.readPunish-dt);
    if (player.strikeId === this.playerStrike || player.attack <= 0) return;
    this.playerStrike = player.strikeId;
    if (this.sequenceGap > .87) this.playerSequence = [];
    this.sequenceGap = 0;
    this.readStrike = false;
    for (const width of [1,2]) {
      if (this.playerSequence.length < width) continue;
      const key = [...this.playerSequence.slice(-width),player.punch].join('>');
      const last = this.reads.get(key);
      const count = last && last.expires > this.elapsed ? last.count : 0;
      this.readStrike ||= count >= 2;
      this.reads.set(key,{count:Math.min(count+1,4),expires:this.elapsed+9});
    }
    this.playerSequence = [...this.playerSequence.slice(-1),player.punch];
  }

  private defendSequence(f: FighterState, player: FighterState, distance: number, style: FightStyle) {
    if (this.readDefense > 0) return true;
    if (this.readPunish > 0) {
      f.block = false;
      f.dodge = false;
      if (f.attack <= 0 && distance <= 1.39 && this.openCombo(f,'jab',distance <= 1.26 ? ['right'] : [])) {
        this.readPunish = 0;
        return true;
      }
    }
    if (!this.readStrike || player.hit || player.attack <= 0 || this.sequenceGap < .055 ||
      f.attack > 0 || f.counterPose > 0 || f.sweepWindup > 0 || f.grab || f.stamina < 13) return false;
    const stats = strikeStats(player);
    if (distance > stats.reach + .08 || player.attack - stats.duration*(1-stats.contact) > .12) return false;
    this.clearCombo();
    this.readStrike = false;
    f.dodge = style === 'counter' && player.punch !== 'jab';
    f.block = !f.dodge;
    if (f.dodge) f.stamina -= 12;
    this.readDefense = .16;
    this.readPunish = .65;
    return true;
  }

  reset() {
    this.timer = 0;
    this.grabHeld = false;
    this.gripLatched = false;
    this.recentGrabTime = 0;
    this.grabReads = 0;
    this.punishTime = 0;
    this.counterWindow = 0;
    this.sawContact = false;
    this.clearCombo();
    this.playerStrike = 0;
    this.playerSequence = [];
    this.sequenceGap = this.elapsed = 0;
    this.reads.clear();
    this.readStrike = false;
    this.readDefense = this.readPunish = 0;
  }

  skatingIntent(f: FighterState, player: FighterState, distance: number, opponent: Opponent) {
    if (f.attack > 0 || f.block || f.grab || player.grab || f.counterPose > 0) return 0;
    const range = opponent.style === 'counter' && this.counterWindow > 0 ? 1.04 : opponent.range;
    const keepsDistance = opponent.style === 'counter' || opponent.style === 'outboxer';
    const rest = f.stamina < 25 && opponent.style !== 'balanced' ? .17 : 0;
    const error = distance - range - rest;
    return Math.max(keepsDistance ? -.65 : 0, Math.min(1, error * 3.8));
  }

  update(
    f: FighterState, player: FighterState, dt: number, training: boolean, distance: number,
    level: number, grabIntent: boolean, relativeSpeed: number, style: FightStyle = "balanced",
  ): Counter | undefined {
    if (training || f.down || player.down) return;
    this.observeSequence(player,dt);
    if (this.defendSequence(f,player,distance,style) || this.continueCombo(f,player,distance,dt)) return;
    this.counterWindow = Math.max(0, this.counterWindow - dt);
    const recovering = player.attack > 0 && player.hit;
    if (recovering && !this.sawContact && player.contactTime === 0) this.counterWindow = .52;
    this.sawContact = recovering;
    const freshGrab = distance < 1.55 && (grabIntent && !this.grabHeld || player.grab && !this.gripLatched);
    this.gripLatched = player.grab;
    this.grabHeld = grabIntent;
    this.grabReads = Math.max(0, this.grabReads - dt * .29);
    this.recentGrabTime = Math.max(0, this.recentGrabTime - dt);
    if (freshGrab) {
      this.grabReads = Math.min(4, this.grabReads + 1);
      this.recentGrabTime = .43;
    }
    const predictable = this.grabReads >= 1.85 - level * .14;
    this.punishTime = Math.max(0, this.punishTime - dt);
    this.timer -= dt;
    if (freshGrab && predictable) this.timer = Math.min(this.timer, .17 - level * .03);
    if (this.timer > 0) return;
    const cadence = style === 'pressure' ? .72 : style === 'outboxer' ? 1.26 : 1;
    this.timer = cadence * (.22 - level * .035 + Math.random() * (.49 - level * .08));
    f.block = false;
    f.dodge = false;
    if (distance >= 1.44) f.grab = false;
    if (f.attack > 0 || f.counterPose > 0 || f.sweepWindup > 0 || distance >= 1.8) return;

    const canCounter = f.counterCooldown <= 0 && f.stamina >= 14 && distance < 1.44;
    const pullLoss = pullBalanceLoss(player, relativeSpeed);
    const vulnerable = player.balance <= pullLoss + (style === 'clinch' ? 20 : 11) || player.balance < (style === 'clinch' ? 72 : 57) &&
      (player.attack > 0 || relativeSpeed > .85 || player.offBalance > .34);
    if (canCounter && f.grab && vulnerable && (f.balance > 22 || player.balance <= pullLoss)) {
      return 'pull';
    }

    const gripPressure = player.gripPhase > Math.max(.17, .51 - level * .10);
    if (canCounter && player.grab && (predictable || f.balance < 54 || gripPressure && !f.grab)) {
      if (predictable) {
        this.punishTime = 1.05;
        this.timer = .30;
      }
      return 'break';
    }

    if (!player.grab && (this.punishTime > 0 || predictable && this.recentGrabTime > 0) && distance <= 1.39) {
      if (f.cooldown <= 0 && f.stamina >= 8) {
        attack(f, player.balance < 41 && distance <= 1.32 && f.stamina >= 16 ? 'right' : 'jab');
        this.punishTime = this.recentGrabTime = 0;
      }
      return;
    }

    if (f.grab && style === 'clinch' && f.stamina > 22 && f.gripPhase < 3) {
      if (canCounter && f.gripPhase > .27 && (relativeSpeed > .50 || player.balance < 70)) return 'pull';
      if (player.attack > 0 || f.gripPhase > .72) this.openCombo(f,'jab',distance <= 1.23 ? ['right','upper'] : ['right']);
      return;
    }

    if (f.grab && f.stamina > 24 && f.gripPhase < 2.25) {
      this.openCombo(f,'jab',distance <= 1.23 ? ['upper'] : ['right']);
      return;
    }
    f.grab = false;

    const choice = Math.random();
    if (style === 'counter') {
      if (player.attack > 0 && !player.hit) {
        f.block = distance <= 1.39;
        return;
      }
      if (this.counterWindow > 0 && distance <= 1.39 && f.stamina >= 18) {
        if (distance <= 1.30 && choice >= .33) attack(f,'upper','cold');
        else this.openCombo(f,'jab',distance <= 1.23 ? ['upper'] : ['right']);
        if (f.attack > 0) this.counterWindow = 0;
        return;
      }
      if (choice < (player.balance < 42 ? .56 : .24) && distance <= 1.39) attack(f, 'jab');
      return;
    }

    const defense = style === 'pressure' ? .18 : .28 + level * .12;
    if (player.attack > 0 && !player.hit && choice < defense) {
      f.dodge = f.stamina > 38 && choice < .09;
      f.block = !f.dodge;
      if (f.dodge) f.stamina -= 12;
      return;
    }
    if (f.stamina < 22) {
      f.block = player.attack > 0;
      return;
    }

    if (style === 'outboxer') {
      if (distance <= 1.44 && choice < .72) {
        if (choice < .40) attack(f,'jab','snap');
        else if (distance <= 1.39) this.openCombo(f,'jab',distance <= 1.25 ? ['left'] : ['jab']);
      }
      return;
    }

    if (style === 'pressure') {
      if (distance <= 1.39 && choice < .92) {
        if (distance <= 1.32 && f.stamina >= 30 && choice < .54) attack(f, 'right', 'hammer');
        else if (f.stamina >= 39 && distance <= 1.32) this.openCombo(f,'jab',['right','upper']);
        else this.openCombo(f,'jab',distance <= 1.32 ? ['right'] : []);
      }
      return;
    }

    if (style === 'clinch' && distance < 1.24) {
      updateGrip(f, player, true, distance);
      if (f.grab) return;
    }

    const wantsGrip = (player.block && choice < .48) ||
      (vulnerable && choice < .44 + level * .08) || (choice > .87 && choice < .97);
    if (wantsGrip && distance < 1.24) {
      updateGrip(f, player, true, distance);
      if (f.grab) return;
    }
    if (choice < .68 + level * .07) {
      attack(f, distance > 1.29 || f.stamina < 32 ? 'jab' : choice < .16 ? 'upper' : choice < .42 ? 'left' : 'right');
    }
  }
}
