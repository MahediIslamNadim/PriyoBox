// Copyright-free WebAudio synth melodies tailored per occasion

export const MELODY_PRESETS = [
  { id: 'birthday', label: 'Birthday Music Box' },
  { id: 'piano', label: 'Soft Piano Lullaby' },
  { id: 'eid', label: 'Crescent Oud Chime' },
  { id: 'folk', label: 'Bangla Folk Cadence' },
  { id: 'fanfare', label: 'Celebration Chime' },
];

const SEQUENCES = {
  birthday: {
    wave: 'triangle',
    notes: [
      [261.63, 0.42], [261.63, 0.32], [293.66, 0.65], [261.63, 0.65], [349.23, 0.65], [329.63, 1.1],
      [261.63, 0.42], [261.63, 0.32], [293.66, 0.65], [261.63, 0.65], [392.0, 0.65], [349.23, 1.1],
      [261.63, 0.42], [261.63, 0.32], [523.25, 0.65], [440.0, 0.65], [349.23, 0.65], [329.63, 0.65], [293.66, 1.0],
      [466.16, 0.42], [466.16, 0.32], [440.0, 0.65], [349.23, 0.65], [392.0, 0.65], [349.23, 1.3],
    ],
  },
  piano: {
    wave: 'sine',
    notes: [
      [261.63, 0.7], [329.63, 0.7], [392.0, 0.7], [493.88, 1.1],
      [220.0, 0.7], [261.63, 0.7], [329.63, 0.7], [440.0, 1.1],
      [174.61, 0.7], [261.63, 0.7], [349.23, 0.7], [440.0, 1.1],
      [196.0, 0.7], [246.94, 0.7], [293.66, 0.7], [392.0, 1.3],
    ],
  },
  eid: {
    // Gentle Hijaz-inspired warm chime arpeggio
    wave: 'triangle',
    notes: [
      [293.66, 0.55], [311.13, 0.45], [369.99, 0.65], [392.0, 0.85],
      [440.0, 0.55], [466.16, 0.45], [392.0, 0.65], [369.99, 0.95],
      [392.0, 0.55], [369.99, 0.45], [311.13, 0.65], [293.66, 1.2],
    ],
  },
  folk: {
    // Pentatonic Bhatiali / Bengali folk-inspired gentle melody
    wave: 'sine',
    notes: [
      [261.63, 0.55], [293.66, 0.55], [329.63, 0.8], [392.0, 0.8],
      [440.0, 0.65], [392.0, 0.55], [329.63, 0.9], [293.66, 0.7],
      [329.63, 0.55], [392.0, 0.55], [440.0, 0.75], [523.25, 1.0],
      [440.0, 0.55], [392.0, 0.55], [329.63, 0.75], [261.63, 1.2],
    ],
  },
  fanfare: {
    // Bright uplifting major-9th celebration motif
    wave: 'triangle',
    notes: [
      [261.63, 0.4], [329.63, 0.4], [392.0, 0.4], [523.25, 0.95],
      [493.88, 0.4], [440.0, 0.4], [392.0, 0.85],
      [349.23, 0.4], [440.0, 0.4], [523.25, 0.4], [587.33, 0.95],
      [523.25, 0.5], [493.88, 0.5], [523.25, 1.3],
    ],
  },
};

export function getMelodySequence(preset = 'birthday') {
  return SEQUENCES[preset] || SEQUENCES.birthday;
}

export function playSynthTone(freq, dur = 0.25, vol = 0.08, delay = 0, wave = 'triangle') {
  if (typeof window === 'undefined') return;
  if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(dur) || dur <= 0) return;
  const safeVol = Number.isFinite(vol) ? Math.min(1, Math.max(0.0002, vol)) : 0.08;
  const safeDelay = Number.isFinite(delay) && delay > 0 ? delay : 0;

  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!window.__tpAudioCtx) window.__tpAudioCtx = new AC();
    const ctx = window.__tpAudioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime + safeDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(safeVol, now + Math.min(0.025, dur * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // already disconnected
      }
    };
    osc.start(now);
    osc.stop(now + dur + 0.03);
  } catch {
    // ignore WebAudio restrictions
  }
}

export function playUnlockChime(muted, preset = 'birthday') {
  if (muted) return;
  const seq = getMelodySequence(preset);
  let offset = 0;
  seq.notes.slice(0, 4).forEach(([freq, dur]) => {
    playSynthTone(freq, dur * 0.85, 0.075, offset, seq.wave);
    offset += Math.min(0.28, dur * 0.5);
  });
}

export function playPop(muted) {
  if (muted) return;
  playSynthTone(540, 0.09, 0.12, 0, 'triangle');
}

export function playShutter(muted) {
  if (muted) return;
  playSynthTone(920, 0.035, 0.055, 0, 'triangle');
  playSynthTone(640, 0.04, 0.045, 0.03, 'triangle');
}

let __bgmTimer = null;

export function startBgmLoop(isMutedFn, preset = 'birthday') {
  stopBgmLoop();
  const seq = getMelodySequence(preset);
  const checkMuted = typeof isMutedFn === 'function' ? isMutedFn : () => Boolean(isMutedFn);
  let idx = 0;
  const playNext = () => {
    if (!checkMuted()) {
      const [freq, dur] = seq.notes[idx % seq.notes.length];
      playSynthTone(freq, dur * 1.15, 0.05, 0, seq.wave);
      playSynthTone(freq * 0.5, dur * 1.25, 0.022, 0, 'sine');
      idx += 1;
      __bgmTimer = setTimeout(playNext, dur * 820);
    } else {
      __bgmTimer = setTimeout(playNext, 500);
    }
  };
  playNext();
}

export function stopBgmLoop() {
  if (__bgmTimer) {
    clearTimeout(__bgmTimer);
    __bgmTimer = null;
  }
}
