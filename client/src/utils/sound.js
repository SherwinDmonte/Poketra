let audioContext;

const TONES = {
  click: {
    notes: [{ frequency: 540, delay: 0 }],
    duration: 0.09,
    type: 'sine',
    gain: 0.16,
  },
  success: {
    notes: [
      { frequency: 660, delay: 0 },
      { frequency: 880, delay: 0.065 },
    ],
    duration: 0.15,
    type: 'sine',
    gain: 0.18,
  },
  error: {
    notes: [
      { frequency: 220, delay: 0 },
      { frequency: 155, delay: 0.07 },
    ],
    duration: 0.17,
    type: 'triangle',
    gain: 0.17,
  },
  reward: {
    notes: [
      { frequency: 660, delay: 0 },
      { frequency: 880, delay: 0.075 },
      { frequency: 1175, delay: 0.15 },
    ],
    duration: 0.2,
    type: 'sine',
    gain: 0.18,
  },
  battle: {
    notes: [
      { frequency: 130, delay: 0 },
      { frequency: 92, delay: 0.055 },
    ],
    duration: 0.14,
    type: 'sawtooth',
    gain: 0.14,
  },
};

function getAudioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;

  if (!audioContext || audioContext.state === 'closed') {
    audioContext = new AudioContext({ latencyHint: 'interactive' });
  }

  return audioContext;
}

export function isAudioSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.AudioContext || window.webkitAudioContext)
  );
}

export async function unlockAudio() {
  if (!isAudioSupported()) return false;

  try {
    const context = getAudioContext();
    if (!context) return false;

    if (context.state !== 'running' && typeof context.resume === 'function') {
      await context.resume();
    }

    return !context.state || context.state === 'running';
  } catch {
    return false;
  }
}

export async function playTone(name = 'click', volume = 0.5) {
  const normalizedVolume = Math.max(0, Math.min(Number(volume) || 0, 1));
  if (normalizedVolume === 0 || !(await unlockAudio())) return false;

  const tone = TONES[name] || TONES.click;
  const context = getAudioContext();
  if (!context) return false;

  try {
    const baseTime = context.currentTime + 0.008;
    const perNoteGain = tone.gain * normalizedVolume;

    tone.notes.forEach((note) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startTime = baseTime + note.delay;
      const attackEnd = startTime + 0.008;
      const stopTime = startTime + tone.duration;

      oscillator.type = tone.type;
      oscillator.frequency.setValueAtTime(note.frequency, startTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(note.frequency * 0.78, 40),
        stopTime,
      );

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(perNoteGain, attackEnd);
      gain.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startTime);
      oscillator.stop(stopTime + 0.01);
    });

    return true;
  } catch {
    return false;
  }
}

