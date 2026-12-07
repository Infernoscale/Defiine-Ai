import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getAvailableVoices,
  speakText,
  stopAllSpeech,
} from '../utils/tts';

describe('tts utility (headless & browser-safe speech controller)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stopAllSpeech();
  });

  afterEach(() => {
    stopAllSpeech();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns curated virtual voice profiles when speechSynthesis is absent', () => {
    const origSynth = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: undefined,
    });

    try {
      const voices = getAvailableVoices();
      expect(voices.length).toBe(4);
      expect(voices.map((v) => v.label)).toEqual([
        'Aria (Warm Studio)',
        'Marcus (Clear Baritone)',
        'Sora (Neutral Editorial)',
        'Devon (Crisp Tenor)',
      ]);
      for (const voice of voices) {
        expect(voice.systemVoiceName).toBeUndefined();
      }
    } finally {
      if (origSynth) {
        Object.defineProperty(window, 'speechSynthesis', origSynth);
      }
    }
  });

  it('resolves deterministically with { completed: true, cancelled: false } when speechSynthesis is absent', async () => {
    const onStart = vi.fn();
    const onProgress = vi.fn();
    const onComplete = vi.fn();
    const onCancel = vi.fn();

    const handle = speakText(
      'Walk me through your distributed systems debugging strategy.',
      { voiceName: 'Aria (Warm Studio)', fastPreview: true },
      { onStart, onProgress, onComplete, onCancel }
    );

    expect(onStart).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(500);
    const result = await handle.promise;

    expect(result).toEqual({ completed: true, cancelled: false });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onProgress).toHaveBeenLastCalledWith(1);
  });

  it('completes deterministically even when speechSynthesis exists but utterance.onend never fires', async () => {
    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();
    const origSynth = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
    const origUtterance = Object.getOwnPropertyDescriptor(
      window,
      'SpeechSynthesisUtterance'
    );

    class MockUtterance {
      text: string;
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [],
        speak: speakSpy,
        cancel: cancelSpy,
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: MockUtterance,
    });

    try {
      const handle = speakText(
        'Short deterministic test prompt',
        { rate: 1.0 },
        {}
      );

      expect(speakSpy).toHaveBeenCalledTimes(1);

      // Advance past watchdog (min 1200ms + 350ms = 1550ms)
      await vi.advanceTimersByTimeAsync(2000);
      const result = await handle.promise;
      expect(result).toEqual({ completed: true, cancelled: false });
    } finally {
      if (origSynth) {
        Object.defineProperty(window, 'speechSynthesis', origSynth);
      } else {
        delete (window as unknown as Record<string, unknown>).speechSynthesis;
      }
      if (origUtterance) {
        Object.defineProperty(window, 'SpeechSynthesisUtterance', origUtterance);
      } else {
        delete (window as unknown as Record<string, unknown>)
          .SpeechSynthesisUtterance;
      }
    }
  });

  it('cancels cleanly via handle.cancel() with { completed: false, cancelled: true } and zero rejections', async () => {
    const unhandled: unknown[] = [];
    const listener = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', listener);

    try {
      const onCancel = vi.fn();
      const onComplete = vi.fn();

      const handle = speakText(
        'This response will be cancelled mid-playback.',
        { rate: 1.0 },
        { onCancel, onComplete }
      );

      await vi.advanceTimersByTimeAsync(120);
      handle.cancel();
      // Idempotent second cancel should be a safe no-op
      handle.cancel();

      const result = await handle.promise;
      expect(result).toEqual({ completed: false, cancelled: true });
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onComplete).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(5000);
      expect(unhandled).toHaveLength(0);
    } finally {
      process.off('unhandledRejection', listener);
    }
  });

  it('cancels active speech via stopAllSpeech() and supersedes prior speakText() calls cleanly', async () => {
    const onCancelFirst = vi.fn();
    const first = speakText('First utterance', { fastPreview: false }, { onCancel: onCancelFirst });

    stopAllSpeech();
    const firstResult = await first.promise;
    expect(firstResult).toEqual({ completed: false, cancelled: true });
    expect(onCancelFirst).toHaveBeenCalledTimes(1);

    const onCancelSecond = vi.fn();
    const second = speakText('Second utterance', { fastPreview: true }, { onCancel: onCancelSecond });
    const third = speakText('Third utterance', { fastPreview: true });

    const secondResult = await second.promise;
    expect(secondResult).toEqual({ completed: false, cancelled: true });
    expect(onCancelSecond).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(400);
    const thirdResult = await third.promise;
    expect(thirdResult).toEqual({ completed: true, cancelled: false });
  });
});
