// Tiny synthesized sound effects (WebAudio, no audio files): a punch is a short filtered
// thump, a kick a deeper one, a block a click, a K.O. a falling tone. The context is created
// on the first key or click, so autoplay rules never block the page, and M mutes everything.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      context = new AC();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    punch() {
      blip(160, 0.09, 'sine', 0.5, 70);
    },
    kick() {
      blip(110, 0.14, 'sine', 0.6, 45);
    },
    block() {
      blip(900, 0.05, 'square', 0.12, 700);
    },
    jump() {
      blip(300, 0.08, 'sine', 0.15, 520);
    },
    round() {
      blip(440, 0.12, 'square', 0.18);
      setTimeout(() => blip(660, 0.16, 'square', 0.18), 130);
    },
    ko() {
      blip(320, 0.5, 'sawtooth', 0.25, 60);
    },
  };
}
