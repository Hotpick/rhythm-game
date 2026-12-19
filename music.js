export const BPM = 126;
export const BEAT = 60 / BPM;

function voice(context, bus, time, length, volume, wave, pitch, endPitch = pitch) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(pitch, time);
  oscillator.frequency.exponentialRampToValueAtTime(endPitch, time + length);
  envelope.gain.setValueAtTime(.0001, time);
  envelope.gain.exponentialRampToValueAtTime(volume, time + .008);
  envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
  oscillator.connect(envelope).connect(bus);
  oscillator.start(time);
  oscillator.stop(time + length);
}

function noise(context, bus, buffer, time, length, volume, frequency, type = 'highpass') {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = buffer;
  filter.type = type;
  filter.frequency.value = frequency;
  envelope.gain.setValueAtTime(volume, time);
  envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
  source.connect(filter).connect(envelope).connect(bus);
  source.start(time);
  source.stop(time + length);
}

const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

function compose(duration) {
  if (!globalThis.OfflineAudioContext) return Promise.resolve(null);
  const rate = 22050;
  const context = new OfflineAudioContext(1, Math.ceil(duration * rate), rate);
  const mix = context.createDynamicsCompressor();
  mix.threshold.value = -16;
  mix.connect(context.destination);
  const texture = context.createBuffer(1, rate / 2, rate);
  const samples = texture.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const motifs = [
    [62, 69, null, 65, 67, null, 62, 60],
    [62, null, 65, 69, 72, 69, 67, null],
    [60, 67, null, 63, 65, null, 67, 63],
    [57, null, 64, 69, 70, 67, 64, null],
  ];
  for (let step = 0; step * BEAT / 2 < duration; step++) {
    const time = step * BEAT / 2;
    const position = step % 8;
    const bar = Math.floor(step / 8);
    const bass = [38, 38, 36, 33][bar % 4];

    if ([0, 3, 5, 6].includes(position)) {
      voice(context, mix, time, .24, .65, 'sine', 135, 40);
      voice(context, mix, time, .31, .19, 'triangle', frequency(bass));
      voice(context, mix, time, .19, .070, 'sawtooth', frequency(bass + 12));
    }
    if (position === 2 || position === 6) {
      noise(context, mix, texture, time, .19, .32, 980, 'bandpass');
      voice(context, mix, time, .14, .23, 'triangle', 195, 86);
    }
    noise(context, mix, texture, time, .05, position % 2 ? .11 : .05, 4900);
    const note = motifs[bar % 4][position];
    if (note !== null) {
      voice(context, mix, time, .25, .085, 'triangle', frequency(note), frequency(note) * .992);
      voice(context, mix, time, .075, .027, 'square', frequency(note + 12), frequency(note + 12) * .96);
    }
    if (position === 0) {
      voice(context, mix, time, 1.65, .072, 'sine', frequency(bass + 12));
      voice(context, mix, time, 1.65, .037, 'triangle', frequency(bass + 19));
    }
  }
  return context.startRendering();
}

export class Sound {
  constructor(duration) {
    this.enabled = true;
    this.track = compose(duration).catch(() => null);
    this.version = 0;
  }

  unlock() {
    if (!globalThis.AudioContext) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.output = this.context.createGain();
      this.output.gain.value = this.enabled ? .76 : 0;
      this.output.connect(this.context.destination);
    }
    this.context.resume().catch(() => {});
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.output) this.output.gain.value = enabled ? .76 : 0;
  }

  async play(getElapsed) {
    this.stop();
    const version = this.version;
    const track = await this.track;
    if (!track || !this.context || this.version !== version) return;
    const elapsed = getElapsed();
    if (elapsed < 0 || elapsed >= track.duration) return;
    const source = this.context.createBufferSource();
    source.buffer = track;
    source.connect(this.output);
    source.start(0, elapsed);
    this.source = source;
  }

  stop() {
    this.version++;
    this.source?.stop();
    this.source = null;
  }

  cue(action, quality) {
    if (!this.context) return;
    const time = this.context.currentTime;
    if (quality === 'miss') {
      voice(this.context, this.output, time, .17, .30, 'triangle', 105, 46);
      return;
    }
    const pitches = [880, 630, 155, 480, 1050];
    const pitch = pitches[action];
    voice(this.context, this.output, time, .14, .19, 'triangle', pitch, pitch * .48);
    if (quality === 'perfect') voice(this.context, this.output, time, .14, .10, 'sine', pitch * 1.5);
  }
}
