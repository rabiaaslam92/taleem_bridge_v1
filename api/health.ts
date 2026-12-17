/* /api/health?task=status — which services are configured (the app adapts its UI / fallbacks).
 * /api/health?task=ping   — touches the database (used by the keep-alive GitHub Action). */
import { chatModels, hasAI, hasTTS, sttModels } from './_lib/llm.js';
import { router } from './_lib/http.js';
import { getAnon, hasSupabase } from './_lib/supabase.js';
import { PROMPT_VERSION } from './_prompts/index.js';

export default router({
  status: async () => ({
    ai: hasAI(),
    stt: hasAI(),
    tts: hasTTS(),
    db: hasSupabase(),
    pin: !!process.env.PIN_PEPPER,
    models: hasAI() ? { chat: chatModels(), stt: sttModels() } : null,
    prompt_version: PROMPT_VERSION,
  }),
  ping: async () => {
    if (!hasSupabase()) return { db: false };
    const { count, error } = await getAnon().from('centres').select('id', { count: 'exact', head: true }).eq('status', 'active');
    return { db: !error, centres: count ?? 0, at: new Date().toISOString() };
  },
});
