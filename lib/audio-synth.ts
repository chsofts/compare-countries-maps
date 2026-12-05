import { ComparisonScene } from './geo-slicer';

export type MusicMood = 'synth-pulse' | 'dramatic-tick' | 'upbeat-pluck' | 'none';
export type TtsVoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export const MUSIC_MOODS: Array<{ id: MusicMood; label: string; description: string }> = [
  { id: 'synth-pulse', label: 'Synth Pulse', description: 'Driving arpeggio & crisp beat (like reference)' },
  { id: 'dramatic-tick', label: 'Dramatic Tension', description: 'Rising pitch ticks & sub-bass drop' },
  { id: 'upbeat-pluck', label: 'Upbeat Marimba', description: 'Bright rhythmic plucks & warm chords' },
  { id: 'none', label: 'No Music', description: 'Silent export or custom audio only' },
];

export const TTS_VOICES: Array<{ id: TtsVoiceName; label: string; description: string }> = [
  { id: 'Kore', label: 'Kore', description: 'Clear & balanced documentary' },
  { id: 'Puck', label: 'Puck', description: 'Energetic Shorts creator' },
  { id: 'Charon', label: 'Charon', description: 'Deep & authoritative' },
  { id: 'Fenrir', label: 'Fenrir', description: 'Bold & punchy' },
  { id: 'Zephyr', label: 'Zephyr', description: 'Warm & conversational' },
];

export interface VoiceoverClipPlacement {
  buffer: AudioBuffer;
  startSec: number;
  maxDurationSec: number;
}

/** Computes exact start & duration of Fact Card 1 and Fact Card 2 matching canvas-renderer.ts */
export function computeFactTickerWindows(
  scene: ComparisonScene,
  showAreaTicker: boolean,
  showFactTicker: boolean
): Array<{ startSec: number; durationSec: number }> {
  if (!showFactTicker) return [];
  const { timeline } = scene;
  const totalCards = (showAreaTicker ? 2 : 0) + 2;
  const baseDur = timeline.baseDuration ?? timeline.totalDuration;
  const tickerStart = baseDur <= 10 ? baseDur * 0.3 : 5.0;
  const tickerEnd = Math.max(
    tickerStart + 1.0,
    Math.min(timeline.endCardStart, baseDur) - 0.35
  );
  const slotDur = (tickerEnd - tickerStart) / totalCards;
  const firstFactIdx = showAreaTicker ? 2 : 0;

  return [
    { startSec: tickerStart + firstFactIdx * slotDur, durationSec: slotDur },
    { startSec: tickerStart + (firstFactIdx + 1) * slotDur, durationSec: slotDur },
  ];
}

function scheduleNote(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  time: number,
  freq: number,
  dur: number,
  type: OscillatorType,
  gainVal: number
) {
  if (time < 0) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);

  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal), time + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + dur + 0.02);
}

function scheduleKick(ctx: OfflineAudioContext, dest: AudioNode, time: number, gainVal: number) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

  g.gain.setValueAtTime(gainVal, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.2);
}

export async function renderSceneAudioBuffer(
  scene: ComparisonScene,
  mood: MusicMood,
  options?: {
    customAudio?: AudioBuffer | null;
    volume?: number;
    sampleRate?: number;
    voiceoverClips?: VoiceoverClipPlacement[];
    voiceoverVolume?: number;
  }
): Promise<AudioBuffer> {
  const sampleRate = options?.sampleRate ?? 44100;
  const volume = options?.volume ?? 0.75;
  const voiceoverVolume = options?.voiceoverVolume ?? 0.9;
  const voiceoverClips = options?.voiceoverClips ?? [];
  const duration = scene.timeline.totalDuration;
  const length = Math.ceil(duration * sampleRate);

  const offline = new OfflineAudioContext(2, length, sampleRate);
  const musicMaster = offline.createGain();
  musicMaster.gain.setValueAtTime(volume, 0);
  musicMaster.connect(offline.destination);

  // Duck background music smoothly while voiceover speaks
  if (voiceoverClips.length > 0 && volume > 0) {
    const duckVol = Math.max(0.05, volume * 0.3);
    for (const clip of voiceoverClips) {
      const rate =
        clip.buffer.duration > clip.maxDurationSec - 0.15
          ? Math.min(1.28, clip.buffer.duration / Math.max(0.6, clip.maxDurationSec - 0.15))
          : 1.0;
      const playDur = Math.min(clip.maxDurationSec - 0.08, clip.buffer.duration / rate);
      const s = Math.max(0, clip.startSec);
      const e = Math.min(duration, s + playDur);
      if (e > s + 0.05) {
        musicMaster.gain.setValueAtTime(volume, Math.max(0, s - 0.02));
        musicMaster.gain.linearRampToValueAtTime(duckVol, Math.min(duration, s + 0.12));
        musicMaster.gain.setValueAtTime(duckVol, Math.max(s + 0.12, e - 0.1));
        musicMaster.gain.linearRampToValueAtTime(volume, Math.min(duration, e + 0.18));
      }
    }
  }

  // Schedule Voiceover TTS clips at exact Fact Card timestamps
  if (voiceoverClips.length > 0 && voiceoverVolume > 0) {
    const voiceMaster = offline.createGain();
    voiceMaster.gain.setValueAtTime(voiceoverVolume, 0);
    voiceMaster.connect(offline.destination);

    for (const clip of voiceoverClips) {
      if (clip.startSec >= duration - 0.1) continue;
      const src = offline.createBufferSource();
      src.buffer = clip.buffer;

      const available = Math.max(0.6, Math.min(clip.maxDurationSec - 0.12, duration - clip.startSec - 0.08));
      const rate =
        clip.buffer.duration > available
          ? Math.min(1.28, clip.buffer.duration / available)
          : 1.0;
      src.playbackRate.setValueAtTime(rate, clip.startSec);

      const g = offline.createGain();
      const endAt = Math.min(duration, clip.startSec + available);
      g.gain.setValueAtTime(0.001, clip.startSec);
      g.gain.linearRampToValueAtTime(1.0, Math.min(duration, clip.startSec + 0.05));
      g.gain.setValueAtTime(1.0, Math.max(clip.startSec + 0.05, endAt - 0.08));
      g.gain.linearRampToValueAtTime(0.001, endAt);

      src.connect(g);
      g.connect(voiceMaster);
      src.start(clip.startSec);
      src.stop(endAt + 0.02);
    }
  }

  // Schedule background music (either user's custom track or procedural mood)
  if (options?.customAudio) {
    const src = offline.createBufferSource();
    src.buffer = options.customAudio;
    src.loop = options.customAudio.duration < duration;
    const g = offline.createGain();
    g.gain.setValueAtTime(0.01, 0);
    g.gain.linearRampToValueAtTime(0.85, Math.min(0.6, duration * 0.1));
    g.gain.setValueAtTime(0.85, Math.max(0.6, duration - 1.0));
    g.gain.linearRampToValueAtTime(0.001, duration);
    src.connect(g);
    g.connect(musicMaster);
    src.start(0);
    return offline.startRendering();
  }

  if (mood === 'none') {
    return offline.startRendering();
  }

  const { timeline } = scene;
  const scaleNotes =
    mood === 'upbeat-pluck'
      ? [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]
      : [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

  const stepSec = mood === 'dramatic-tick' ? 0.25 : 0.22;
  let stepIdx = 0;

  for (let t = 0; t < duration - 0.15; t += stepSec) {
    const inPause =
      timeline.oneLeftPauseStart !== null &&
      timeline.oneLeftPauseEnd !== null &&
      t >= timeline.oneLeftPauseStart &&
      t < timeline.oneLeftPauseEnd;

    const inEndCardOrCta =
      t >= timeline.endCardStart ||
      (timeline.ctaStart !== null && t >= timeline.ctaStart);

    if (inEndCardOrCta) {
      if (stepIdx % 4 === 0) {
        scheduleNote(offline, musicMaster, t, scaleNotes[0] * 0.5, 0.5, 'sine', 0.08);
      }
      stepIdx++;
      continue;
    }

    if (inPause) {
      if (Math.abs(t - (timeline.oneLeftPauseStart ?? 0)) < stepSec) {
        scheduleNote(offline, musicMaster, t, 196.0, 0.9, 'triangle', 0.14);
        scheduleNote(offline, musicMaster, t + 0.05, 293.66, 0.85, 'sine', 0.1);
      }
      stepIdx++;
      continue;
    }

    const progress =
      t < timeline.pourStart
        ? 0
        : t > timeline.pourEnd
          ? 1
          : (t - timeline.pourStart) / Math.max(0.1, timeline.pourEnd - timeline.pourStart);

    const baseOffset = Math.floor(progress * 3);
    const pattern = [0, 2, 4, 2, 3, 5, 4, 2];
    const note = scaleNotes[(pattern[stepIdx % pattern.length] + baseOffset) % scaleNotes.length];

    if (mood === 'synth-pulse') {
      scheduleNote(offline, musicMaster, t, note, 0.19, 'triangle', 0.16);
      if (stepIdx % 2 === 0) {
        scheduleKick(offline, musicMaster, t, 0.22);
      }
      if (stepIdx % 4 === 0) {
        scheduleNote(offline, musicMaster, t, note * 0.25, 0.42, 'sine', 0.14);
      }
    } else if (mood === 'dramatic-tick') {
      scheduleNote(offline, musicMaster, t, note * 1.5, 0.11, 'sine', 0.14);
      if (stepIdx % 2 === 0) {
        scheduleNote(offline, musicMaster, t, 55, 0.35, 'triangle', 0.16);
      }
    } else {
      scheduleNote(offline, musicMaster, t, note * 1.25, 0.18, 'sine', 0.17);
      if (stepIdx % 2 === 0) {
        scheduleKick(offline, musicMaster, t, 0.16);
      }
    }

    stepIdx++;
  }

  scheduleKick(offline, musicMaster, timeline.pourEnd, 0.35);
  scheduleNote(offline, musicMaster, timeline.pourEnd, 523.25, 0.55, 'triangle', 0.2);
  scheduleNote(offline, musicMaster, timeline.pourEnd + 0.04, 659.25, 0.55, 'sine', 0.16);

  scheduleNote(offline, musicMaster, timeline.verdictStart, 261.63, 0.9, 'triangle', 0.18);
  scheduleNote(offline, musicMaster, timeline.verdictStart, 329.63, 0.9, 'sine', 0.15);
  scheduleNote(offline, musicMaster, timeline.verdictStart, 392.0, 0.9, 'sine', 0.14);

  scheduleNote(offline, musicMaster, timeline.punchlineStart, 293.66, 1.1, 'triangle', 0.18);
  scheduleNote(offline, musicMaster, timeline.punchlineStart, 440.0, 1.1, 'sine', 0.15);
  scheduleNote(offline, musicMaster, timeline.punchlineStart, 587.33, 1.1, 'sine', 0.14);

  return offline.startRendering();
}
