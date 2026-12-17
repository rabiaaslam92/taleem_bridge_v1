/* LLM + speech-to-text client with a provider/model fallback chain (PRD §6.2 + v1.1 fallbacks).
 * Order is set by AI_PROVIDER_ORDER (default "groq,openai"): Groq (GROQ_API_KEY, free tier) first, then
 * OpenAI (OPENAI_API_KEY, gpt-4o-mini) as a paid backup if its key is set → caller's template fallback.
 * To make OpenAI the main AI later, set AI_PROVIDER_ORDER=openai,groq.
 * Any failure (429, 5xx, timeout, bad JSON, invalid shape) moves to the next model.
 * If every model fails, AIUnavailable is thrown and callers use their rule/template fallback. */

const TOTAL_BUDGET_MS = 24_000;

export class AIUnavailable extends Error {}

interface Provider { name: 'openai' | 'groq'; base: string; key: string; chat: string[]; stt: string[] }

const list = (v: string | undefined, d: string) => (v || d).split(',').map((s) => s.trim()).filter(Boolean);

function providers(): Provider[] {
  const all: Record<string, Provider | null> = {
    openai: process.env.OPENAI_API_KEY ? {
      name: 'openai',
      base: 'https://api.openai.com/v1',
      key: process.env.OPENAI_API_KEY,
      chat: list(process.env.OPENAI_CHAT_MODELS, 'gpt-4o-mini'),
      stt: list(process.env.OPENAI_STT_MODELS, 'gpt-4o-mini-transcribe,whisper-1'),
    } : null,
    groq: process.env.GROQ_API_KEY ? {
      name: 'groq',
      base: 'https://api.groq.com/openai/v1',
      key: process.env.GROQ_API_KEY,
      chat: list(process.env.GROQ_CHAT_MODELS, 'openai/gpt-oss-120b,llama-3.3-70b-versatile,openai/gpt-oss-20b'),
      stt: list(process.env.GROQ_STT_MODELS, 'whisper-large-v3,whisper-large-v3-turbo'),
    } : null,
  };
  const order = list(process.env.AI_PROVIDER_ORDER, 'groq,openai').map((s) => s.toLowerCase());
  for (const k of ['groq', 'openai']) if (!order.includes(k)) order.push(k);
  return order.map((k) => all[k]).filter((p): p is Provider => !!p);
}

export const hasAI = () => providers().length > 0;
export const hasTTS = () => !!(process.env.ELEVENLABS_API_KEY || (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION));
export const chatModels = () => providers().flatMap((p) => p.chat.map((m) => `${p.name}:${m}`));
export const sttModels = () => providers().flatMap((p) => p.stt.map((m) => `${p.name}:${m}`));

async function fetchWithTimeout(url: string, init: RequestInit, ms: number) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ac.signal });
  } finally {
    clearTimeout(t);
  }
}

export function parseJSONLoose(s: string): any | null {
  try {
    return JSON.parse(s);
  } catch {
    const a = s.indexOf('{');
    const b = s.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try { return JSON.parse(s.slice(a, b + 1)); } catch { /* ignore */ }
    }
    return null;
  }
}

export interface ChatResult<T> { data: T; model: string; latency: number }

export async function chatJSON<T = any>(opts: {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  validate?: (x: any) => boolean;
}): Promise<ChatResult<T>> {
  const ps = providers();
  if (!ps.length) throw new AIUnavailable('no AI key configured');
  const start = Date.now();
  let lastErr = 'no models';
  for (const p of ps) {
    for (const model of p.chat) {
      const remaining = TOTAL_BUDGET_MS - (Date.now() - start);
      if (remaining < 2500) break;
      try {
        const body: Record<string, unknown> = {
          model,
          messages: [
            { role: 'system', content: opts.system },
            { role: 'user', content: opts.user },
          ],
          temperature: opts.temperature ?? 0.2,
          max_completion_tokens: opts.maxTokens ?? 2000,
          response_format: { type: 'json_object' },
        };
        if (model.startsWith('openai/gpt-oss')) body.reasoning_effort = 'low';
        const r = await fetchWithTimeout(`${p.base}/chat/completions`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${p.key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }, Math.min(16_000, remaining));
        if (!r.ok) {
          lastErr = `${p.name}:${model}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`;
          continue;
        }
        const j = (await r.json()) as any;
        const data = parseJSONLoose(j?.choices?.[0]?.message?.content ?? '');
        if (!data) { lastErr = `${p.name}:${model}: bad json`; continue; }
        if (opts.validate && !opts.validate(data)) { lastErr = `${p.name}:${model}: invalid shape`; continue; }
        return { data, model, latency: Date.now() - start };
      } catch (e) {
        lastErr = `${p.name}:${model}: ${(e as Error).message}`;
      }
    }
  }
  console.warn('[llm] all chat models failed:', lastErr);
  throw new AIUnavailable(lastErr);
}

/** Speech-to-text, same provider order (Groq Whisper large-v3 / OpenAI gpt-4o-mini-transcribe). Returns Urdu text. */
export async function transcribe(audio: Buffer, mime: string): Promise<{ text: string; model: string; latency: number }> {
  const ps = providers();
  if (!ps.length) throw new AIUnavailable('no AI key configured');
  const start = Date.now();
  const ext = mime.includes('mp4') || mime.includes('m4a') ? 'm4a' : mime.includes('ogg') ? 'ogg' : mime.includes('wav') ? 'wav' : mime.includes('mpeg') || mime.includes('mp3') ? 'mp3' : 'webm';
  let lastErr = '';
  for (const p of ps) {
    for (const model of p.stt) {
      const remaining = TOTAL_BUDGET_MS - (Date.now() - start);
      if (remaining < 3000) break;
      try {
        const fd = new FormData();
        fd.append('file', new Blob([new Uint8Array(audio)], { type: mime || 'audio/webm' }), `speech.${ext}`);
        fd.append('model', model);
        fd.append('language', 'ur');
        fd.append('response_format', 'json');
        fd.append('temperature', '0');
        // vocabulary hint keeps output in Urdu script and helps with education words
        fd.append('prompt', 'یہ اردو میں بات چیت ہے۔ جماعت، پرائمری، مڈل، میٹرک، سرٹیفکیٹ، سلائی، خواندگی، راولپنڈی، بچے، گھر والے۔');
        const r = await fetchWithTimeout(`${p.base}/audio/transcriptions`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${p.key}` },
          body: fd,
        }, Math.min(20_000, remaining));
        if (!r.ok) { lastErr = `${p.name}:${model}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`; continue; }
        const j = (await r.json()) as any;
        return { text: String(j.text ?? '').trim(), model, latency: Date.now() - start };
      } catch (e) {
        lastErr = `${p.name}:${model}: ${(e as Error).message}`;
      }
    }
  }
  throw new AIUnavailable(lastErr || 'stt failed');
}

/** Optional prompt-injection classifier (Llama Prompt Guard on Groq). Returns true if the text looks malicious. */
export async function promptGuard(text: string): Promise<boolean> {
  const model = process.env.GROQ_GUARD_MODEL;
  const key = process.env.GROQ_API_KEY;
  if (!model || !key) return false;
  try {
    const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: text.slice(0, 1500) }] }),
    }, 4000);
    if (!r.ok) return false;
    const j = (await r.json()) as any;
    const out = String(j?.choices?.[0]?.message?.content ?? '');
    const score = parseFloat(out);
    return Number.isFinite(score) ? score > 0.9 : /malicious|injection|jailbreak/i.test(out);
  } catch {
    return false;
  }
}
