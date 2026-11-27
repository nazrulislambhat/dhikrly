/* ─────────────────────────────────────────────
   sounds.ts
   Web Audio API sound effects & authentic physical tasbeeh acoustics.
   Supports studio-recorded takes for Olive Wood, Baltic Amber,
   Black Onyx, Persian Turquoise, and Sandalwood with procedural synthesis fallback.
───────────────────────────────────────────── */

export type BeadMaterial = 'olive-wood' | 'amber' | 'onyx' | 'turquoise' | 'sandalwood';

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx || ctx.state === 'closed') {
    try {
      ctx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext)();
    } catch {
      return null;
    }
  }
  // Resume if suspended (browser autoplay policy)
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

/** Short soft envelope utility */
function envelope(
  gain: GainNode,
  audioCtx: AudioContext,
  attack: number,
  sustain: number,
  release: number,
  peak: number
) {
  const now = audioCtx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peak, now + attack);
  gain.gain.setValueAtTime(peak, now + attack + sustain);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + sustain + release);
}

/**
 * Check sound — warm rising chime (D5 → F#5)
 * Feels satisfying and rewarding.
 */
export function playCheck(): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  const notes = [587.33, 739.99]; // D5, F#5
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime + i * 0.06;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.005, now + 0.12);

    envelope(gain, audioCtx, 0.008, 0.04, 0.18, 0.22);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  });
}

/**
 * Uncheck sound — subtle descending click (F#5 → D5)
 */
export function playUncheck(): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  const notes = [739.99, 587.33];
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime + i * 0.04;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.995, now + 0.08);

    envelope(gain, audioCtx, 0.005, 0.02, 0.1, 0.12);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  });
}

/**
 * Streak milestone sound — joyful rising major chord (D5, F#5, A5, D6)
 */
export function playMilestone(): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  const notes = [587.33, 739.99, 880.0, 1174.66]; // D-F#-A-D
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime + i * 0.08;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 0.3);

    envelope(gain, audioCtx, 0.01, 0.08, 0.35, 0.25);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  });
}

/**
 * All prayers complete sound — celestial harmonic chord
 */
export function playComplete(): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  // Rich chord: D4, A4, D5, F#5, A5
  const notes = [293.66, 440.0, 587.33, 739.99, 880.0];
  const now = audioCtx.currentTime;

  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const noteTime = now + i * 0.04;

    osc.type = i < 2 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, noteTime);

    envelope(gain, audioCtx, 0.03, 0.2, 0.6, 0.18);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(noteTime);
    osc.stop(noteTime + 0.9);
  });
}

/**
 * SubhanAllah chime for Azan notification
 */
export function playAzanChime(): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  // Gentle pentatonic sequence: D5, E5, G5, A5
  const notes = [587.33, 659.25, 783.99, 880.0];
  const now = audioCtx.currentTime;

  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const noteTime = now + i * 0.18;
    const duration = 0.55;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, noteTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.998, noteTime + duration);

    gain.gain.setValueAtTime(0, noteTime);
    gain.gain.linearRampToValueAtTime(0.2, noteTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(noteTime);
    osc.stop(noteTime + duration + 0.1);
  });
}

/* ─────────────────────────────────────────────────────────────
   AUTHENTIC PHYSICAL BEAD ACOUSTICS
   Preloads and caches studio takes for each bead material.
   Supports round-robin variation + multi-layer synthesis fallback.
───────────────────────────────────────────────────────────── */

// In-memory AudioBuffer cache: material -> Map<'count'|'undo', AudioBuffer[]>
const beadBufferCache = new Map<BeadMaterial, Map<'count' | 'undo', AudioBuffer[]>>();
const lastTakeIndex = new Map<string, number>();

/** Preload studio audio files for a material into memory */
export async function preloadBeadSounds(material: BeadMaterial): Promise<void> {
  const audioCtx = getCtx();
  if (!audioCtx) return;
  if (beadBufferCache.has(material)) return;

  const matMap = new Map<'count' | 'undo', AudioBuffer[]>();
  beadBufferCache.set(material, matMap);

  const countTakes: AudioBuffer[] = [];
  const undoTakes: AudioBuffer[] = [];

  // Load 6 count takes and 3 undo takes in parallel
  const loadTake = async (type: 'count' | 'undo', index: number) => {
    try {
      const res = await fetch(`/sounds/tasbeeh/${material}/${type}-${index}.wav`);
      if (!res.ok) return null;
      const arrayBuf = await res.arrayBuffer();
      return await audioCtx.decodeAudioData(arrayBuf);
    } catch {
      return null;
    }
  };

  const [c1, c2, c3, c4, c5, c6, u1, u2, u3] = await Promise.all([
    loadTake('count', 1),
    loadTake('count', 2),
    loadTake('count', 3),
    loadTake('count', 4),
    loadTake('count', 5),
    loadTake('count', 6),
    loadTake('undo', 1),
    loadTake('undo', 2),
    loadTake('undo', 3),
  ]);

  [c1, c2, c3, c4, c5, c6].forEach((b) => {
    if (b) countTakes.push(b);
  });
  [u1, u2, u3].forEach((b) => {
    if (b) undoTakes.push(b);
  });

  if (countTakes.length > 0) matMap.set('count', countTakes);
  if (undoTakes.length > 0) matMap.set('undo', undoTakes);
}

/**
 * Play authentic physical bead clack sound.
 * Tries high-fidelity studio recorded take first, with pitch jitter & gain variance.
 * Falls back to material-tuned dual-layer procedural synthesis.
 */
export function playBeadClick(
  material: BeadMaterial = 'olive-wood',
  type: 'count' | 'undo' = 'count'
): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  // 1. Check if studio audio buffers are loaded
  const matMap = beadBufferCache.get(material);
  const takes = matMap?.get(type);

  if (takes && takes.length > 0) {
    try {
      const cacheKey = `${material}-${type}`;
      let takeIdx = Math.floor(Math.random() * takes.length);
      const prevIdx = lastTakeIndex.get(cacheKey) ?? -1;
      if (takes.length > 1 && takeIdx === prevIdx) {
        takeIdx = (takeIdx + 1) % takes.length;
      }
      lastTakeIndex.set(cacheKey, takeIdx);

      const source = audioCtx.createBufferSource();
      source.buffer = takes[takeIdx];

      // Subtle human micro-variance
      const pitchJitter = 0.98 + Math.random() * 0.04; // ±2% pitch variation
      source.playbackRate.setValueAtTime(pitchJitter, audioCtx.currentTime);

      const gain = audioCtx.createGain();
      const vol = type === 'undo' ? 0.35 : 0.48;
      gain.gain.setValueAtTime(vol + (Math.random() - 0.5) * 0.04, audioCtx.currentTime);

      source.connect(gain);
      gain.connect(audioCtx.destination);
      source.start();
      return;
    } catch {
      // Fallback to procedural synthesis below
    }
  } else {
    // Trigger background preload for next taps
    preloadBeadSounds(material).catch(() => {});
  }

  // 2. High-precision procedural acoustic synthesis fallback
  try {
    const now = audioCtx.currentTime;

    // Distinct frequency & resonance profiles per material
    let baseFreq = 720;
    let endFreq = 260;
    let transientFreq = 2600;
    let decayTime = 0.045;
    let volume = 0.24;

    if (material === 'amber') {
      // Baltic Amber: light, glassy, bright resinous honey ping
      baseFreq = 1120;
      endFreq = 540;
      transientFreq = 3900;
      decayTime = 0.06;
      volume = 0.22;
    } else if (material === 'onyx') {
      // Black Onyx: heavy, solid volcanic mineral thud, low pitch, sharp attack
      baseFreq = 460;
      endFreq = 180;
      transientFreq = 1750;
      decayTime = 0.038;
      volume = 0.28;
    } else if (material === 'turquoise') {
      // Persian Turquoise: smooth ceramic mineral chime with crystal sheen
      baseFreq = 890;
      endFreq = 380;
      transientFreq = 3100;
      decayTime = 0.05;
      volume = 0.23;
    } else if (material === 'sandalwood') {
      // Sandalwood: hollow, warm, soft aromatic cedar-wood knock
      baseFreq = 560;
      endFreq = 220;
      transientFreq = 1600;
      decayTime = 0.048;
      volume = 0.26;
    }

    if (type === 'undo') {
      baseFreq *= 0.88;
      volume *= 0.75;
    }

    const pitchJitter = (Math.random() - 0.5) * 35;

    // A. Warm resonant body oscillator
    const bodyOsc = audioCtx.createOscillator();
    const bodyGain = audioCtx.createGain();

    bodyOsc.type = material === 'amber' ? 'sine' : material === 'onyx' ? 'sawtooth' : 'triangle';
    bodyOsc.frequency.setValueAtTime(baseFreq + pitchJitter, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(endFreq, now + decayTime);

    bodyGain.gain.setValueAtTime(volume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + decayTime);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(audioCtx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + decayTime + 0.01);

    // B. Physical impact contact clack transient
    const clickOsc = audioCtx.createOscillator();
    const clickGain = audioCtx.createGain();

    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(transientFreq + pitchJitter * 2, now);
    clickOsc.frequency.exponentialRampToValueAtTime(transientFreq * 0.35, now + 0.012);

    clickGain.gain.setValueAtTime(volume * 0.7, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

    clickOsc.connect(clickGain);
    clickGain.connect(audioCtx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.018);
  } catch {
    // AudioContext policy
  }
}
