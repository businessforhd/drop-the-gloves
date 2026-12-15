export class FightAudio {
  enabled = false;
  private context?: AudioContext;

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.play(440, .08);
  }

  play(frequency: number, duration: number) {
    if (!this.enabled || typeof AudioContext === 'undefined') return;
    const context = this.context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
    const time = context.currentTime;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = frequency < 150 ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * .55, time + duration);
    envelope.gain.setValueAtTime(.12, time);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }
}
