/**
 * Soft sound cues made with the Web Audio API (M12): no audio files, nothing to download.
 *
 *   pop    a short, rounded bubble (card drop, hand-off, copy)
 *   chime  three gentle rising notes (a Pomodoro interval is complete)
 *
 * Browsers only allow sound after the person has interacted with the page, so call unlock()
 * from a click or key press; until then play() quietly does nothing. play() never throws.
 * The factory takes the AudioContext class as an argument so the logic can be tested with a fake.
 */

export function createSoundPlayer(getContextClass = () => globalThis.AudioContext || globalThis.webkitAudioContext) {
  let context = null;

  function ensureContext() {
    if (!context) {
      const ContextClass = getContextClass();
      if (!ContextClass) return null;
      try {
        context = new ContextClass();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended' && typeof context.resume === 'function') {
      try {
        const resumed = context.resume();
        if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
      } catch {
        /* ignore */
      }
    }
    return context;
  }

  // One soft tone: a quick fade in, a long fade out, optionally gliding to another pitch.
  function tone(ctx, { freq, glideTo, at, duration, peak }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  const cues = {
    pop(ctx, at) {
      tone(ctx, { freq: 620, glideTo: 300, at, duration: 0.11, peak: 0.12 });
      tone(ctx, { freq: 1240, glideTo: 620, at, duration: 0.06, peak: 0.03 });
    },
    chime(ctx, at) {
      [523.25, 659.25, 783.99].forEach((freq, index) => {
        tone(ctx, { freq, at: at + index * 0.16, duration: 0.9, peak: 0.09 });
      });
    },
  };

  return {
    /** Call from a click or key press so later cues are allowed to play. */
    unlock() {
      ensureContext();
    },
    /** Plays a cue if `enabled`. Returns true if it started one. */
    play(name, enabled = true) {
      if (!enabled || !cues[name]) return false;
      const ctx = ensureContext();
      if (!ctx) return false;
      try {
        cues[name](ctx, ctx.currentTime + 0.01);
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** The one player the app shares. */
export const sound = createSoundPlayer();
