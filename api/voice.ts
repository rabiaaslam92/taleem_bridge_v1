/* /api/voice?task=stt   (POST {audio: base64, mime})  -> Groq Whisper, Urdu
 * /api/voice?task=tts   (GET  ?t=<urdu text>)          -> Urdu mp3: ElevenLabs (eleven_multilingual_v2), else Azure Speech
 * Browser speechSynthesis is the client-side fallback when TTS is not configured. */
import { audit, checkDailyLimit } from './_lib/audit.js';
import { AIUnavailable, hasTTS, transcribe } from './_lib/llm.js';
import { HttpError, RAW, router, str, type Ctx } from './_lib/http.js';

const MAX_AUDIO_B64 = 4_000_000; // ~3 MB of audio (Vercel body limit is 4.5 MB)

async function stt(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const b64 = str(ctx.body.audio, MAX_AUDIO_B64 + 1);
  if (!b64) throw new HttpError(400, 'audio required');
  if (b64.length > MAX_AUDIO_B64) throw new HttpError(413, 'audio too long', { code: 'too_long' });
  const mime = str(ctx.body.mime, 60) || 'audio/webm';
  try {
    const r = await transcribe(Buffer.from(b64, 'base64'), mime);
    await audit(ctx, { feature: 'stt', model: r.model, input: { bytes: Math.round(b64.length * 0.75), mime }, output: { chars: r.text.length }, latency_ms: r.latency });
    return { text: r.text };
  } catch (e) {
    if (e instanceof AIUnavailable) throw new HttpError(503, 'stt unavailable', { code: 'stt_unavailable' });
    throw e;
  }
}

const ttsHits = new Map<string, { day: string; n: number }>();
const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

/** ElevenLabs: only eleven_multilingual_v2 and eleven_v3 speak Urdu (flash/turbo models reject 'ur'). */
async function elevenLabs(text: string): Promise<Buffer | null> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  const voice = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL'; // "Sarah" — calm, mature female
  for (const model of (process.env.ELEVENLABS_MODELS || 'eleven_multilingual_v2,eleven_v3').split(',').map((m) => m.trim()).filter(Boolean)) {
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.6, similarity_boost: 0.75, speed: 0.9 } }),
      });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      console.warn('[tts] elevenlabs', model, r.status, (await r.text()).slice(0, 160));
    } catch (e) {
      console.warn('[tts] elevenlabs', model, (e as Error).message);
    }
  }
  return null;
}

async function azure(text: string): Promise<Buffer | null> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) return null;
  const voice = process.env.AZURE_SPEECH_VOICE || 'ur-PK-UzmaNeural';
  const ssml = `<speak version="1.0" xml:lang="ur-PK"><voice name="${voice}"><prosody rate="-12%">${xml(text)}</prosody></voice></speak>`;
  const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'taleembridge',
    },
    body: ssml,
  });
  return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
}

async function tts(ctx: Ctx) {
  if (!hasTTS()) throw new HttpError(404, 'tts not configured', { code: 'tts_unavailable' });
  const text = str(ctx.query.t, 700).trim();
  if (!text) throw new HttpError(400, 'text required');

  const day = new Date().toISOString().slice(0, 10);
  const h = ttsHits.get(ctx.ip);
  const n = h && h.day === day ? h.n + 1 : 1;
  ttsHits.set(ctx.ip, { day, n });
  if (n > 300) throw new HttpError(429, 'daily limit');

  const buf = (await elevenLabs(text)) ?? (await azure(text));
  if (!buf) throw new HttpError(503, 'tts failed', { code: 'tts_unavailable' });
  ctx.res.setHeader('Content-Type', 'audio/mpeg');
  // identical text is served from Vercel's CDN cache => saves the voice quota
  ctx.res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=31536000, immutable');
  ctx.res.status(200).send(buf);
  return RAW;
}

export default router({ stt, tts });
