import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

export type RecState = 'idle' | 'recording' | 'processing';

function pickMime(): string {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return types.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) ?? '';
}

const toBase64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] ?? '');
    r.onerror = rej;
    r.readAsDataURL(b);
  });

export const canRecord = () => typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

/** Tap to start, tap to stop. Low bitrate keeps uploads small on mobile data. Returns Urdu text. */
export function useRecorder(maxSeconds = 60) {
  const [state, setState] = useState<RecState>('idle');
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const parts = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);
  const resolver = useRef<((t: string) => void) | null>(null);
  const rejecter = useRef<((e: Error) => void) | null>(null);

  const cleanup = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    rec.current?.stream.getTracks().forEach((t) => t.stop());
  };
  useEffect(() => cleanup, []);

  const stop = useCallback(() => {
    if (rec.current && rec.current.state === 'recording') rec.current.stop();
  }, []);

  /** resolves with the transcript after the learner taps stop (or time runs out) */
  const start = useCallback(async (): Promise<string> => {
    if (!canRecord()) throw new Error('unsupported');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mimeType = pickMime();
    const r = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 24000 });
    rec.current = r;
    parts.current = [];
    setSeconds(0);
    setState('recording');
    timer.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= maxSeconds) stop();
        return s + 1;
      });
    }, 1000);
    r.ondataavailable = (e) => e.data.size && parts.current.push(e.data);
    const p = new Promise<string>((res, rej) => { resolver.current = res; rejecter.current = rej; });
    r.onstop = async () => {
      cleanup();
      setState('processing');
      try {
        const blob = new Blob(parts.current, { type: r.mimeType || 'audio/webm' });
        if (blob.size < 1500) throw new Error('empty');
        const out = await api<{ text: string }>('voice', 'stt', { audio: await toBase64(blob), mime: blob.type }, 45000);
        resolver.current?.(out.text);
      } catch (e) {
        rejecter.current?.(e as Error);
      } finally {
        setState('idle');
      }
    };
    r.start(1000);
    return p;
  }, [maxSeconds, stop]);

  return { state, seconds, start, stop };
}
