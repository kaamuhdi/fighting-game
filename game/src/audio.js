// Synthesized sound, no audio files: every effect is an oscillator or a burst
// of filtered noise through WebAudio, built on the first user gesture so the
// browser's autoplay rules stay happy. Silent when the context cannot start.
export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted || context.state === 'suspended') return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ensure() || muted || context.state === 'suspended') return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    hit(heavy) {
      noise(0.09, heavy ? 0.5 : 0.32, heavy ? 900 : 1400);
      tone(heavy ? 140 : 190, 0.1, 'triangle', 0.35, 60);
    },
    block() {
      tone(520, 0.06, 'square', 0.14, 380);
      noise(0.04, 0.14, 3200);
    },
    special() {
      noise(0.35, 0.3, 2400);
      tone(220, 0.3, 'sawtooth', 0.16, 880);
    },
    ko() {
      tone(90, 0.5, 'sine', 0.5, 40);
      noise(0.4, 0.4, 500);
    },
    jump() {
      tone(280, 0.12, 'sine', 0.12, 520);
    },
    click() {
      tone(660, 0.05, 'square', 0.12);
    },
    round() {
      tone(440, 0.12, 'square', 0.18);
      setTimeout(() => tone(660, 0.16, 'square', 0.18), 130);
    },
    /** A soft pentatonic loop for the title screen, quiet enough to ignore. */
    startMusic() {
      if (!ensure() || musicTimer) return;
      const notes = [262, 294, 330, 392, 440, 392, 330, 294];
      let i = 0;
      musicTimer = setInterval(() => {
        if (muted || context.state === 'suspended') return;
        tone(notes[i % notes.length], 0.5, 'sine', 0.05);
        i += 1;
      }, 420);
    },
    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
