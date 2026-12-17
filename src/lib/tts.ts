/* "Sunain / Listen" (PRD §8.1). Fallback chain:
 *  1. pre-recorded MP3 in /public/audio/<key>.mp3 (if provided)
 *  2. cloud Urdu voice (/api/voice?task=tts — Azure free tier, if configured)
 *  3. the phone's own Urdu voice (speechSynthesis, ur-PK)
 *  4. none -> tell the learner kindly and offer a facilitator. */
import { create } from 'zustand';
import { getHealth } from './api';

export const useSpeech = create<{ speakingId: string | null }>(() => ({ speakingId: null }));

let current: HTMLAudioElement | null = null;
let cancelled = false;

export function stopSpeaking() {
  cancelled = true;
  if (current) { current.pause(); current = null; }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  useSpeech.setState({ speakingId: null });
}

/** split long Urdu text into sentence-sized chunks */
function chunks(text: string, max: number): string[] {
  const parts = text.replace(/\s+/g, ' ').split(/(?<=[۔؟!?.])\s+/);
  const out: string[] = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + ' ' + p).length > max && cur) { out.push(cur); cur = p; } else cur = cur ? `${cur} ${p}` : p;
  }
  if (cur) out.push(cur);
  return out.flatMap((c) => (c.length > max ? c.match(new RegExp(`.{1,${max}}`, 'g')) ?? [] : [c]));
}

function playUrl(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const a = new Audio(url);
    current = a;
    a.onended = () => resolve();
    a.onerror = () => reject(new Error('audio error'));
    a.play().catch(reject);
  });
}

function urduVoice(): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const vs = window.speechSynthesis.getVoices();
  return vs.find((v) => v.lang?.toLowerCase().startsWith('ur')) ?? null;
}

// voices load asynchronously on Chrome
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

function browserSpeak(text: string, voice: SpeechSynthesisVoice): Promise<void> {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang || 'ur-PK';
    u.rate = 0.9;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export type SpeakResult = 'recorded' | 'cloud' | 'browser' | 'none';

export async function speak(id: string, text: string, audioKey?: string): Promise<SpeakResult> {
  stopSpeaking();
  cancelled = false;
  useSpeech.setState({ speakingId: id });
  const done = (r: SpeakResult) => { if (!cancelled) useSpeech.setState({ speakingId: null }); return r; };

  if (audioKey) {
    try { await playUrl(`/audio/${audioKey}.mp3`); return done('recorded'); } catch { /* not recorded yet */ }
  }
  const health = await getHealth();
  if (health.tts && navigator.onLine) {
    try {
      for (const c of chunks(text, 600)) {
        if (cancelled) return 'cloud';
        await playUrl(`/api/voice?task=tts&t=${encodeURIComponent(c)}`);
      }
      return done('cloud');
    } catch { /* fall through */ }
  }
  const v = urduVoice();
  if (v) {
    for (const c of chunks(text, 180)) {
      if (cancelled) return 'browser';
      await browserSpeak(c, v);
    }
    return done('browser');
  }
  return done('none');
}
