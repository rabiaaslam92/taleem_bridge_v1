import { CircleHelp, Hand, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logEvent } from '../lib/learner';
import { supabase } from '../lib/supabase';
import { toast } from '../lib/toast';
import { useApp } from '../store/app';
import { openHelp } from './HelpSheet';
import { SpeakButton } from './SpeakButton';
import { Card, Sheet, Spinner } from './ui';

/** Every AI text gets: 🔊 سنیں · ✋ یہ صحیح نہیں ہے · ❓ یہ کیوں؟ (PRD §7, §8.1) */
export function AiBlock({ text, why, loading, isAI, editPath = '/summary', onUnclear }: { text?: string; why?: string; loading?: boolean; isAI?: boolean; editPath?: string; onUnclear?: () => void }) {
  const [showWhy, setShowWhy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const nav = useNavigate();
  const { mode, learnerId, answers } = useApp();

  const reportWrong = async (kind: string) => {
    setWrong(false);
    logEvent('ai_flagged', { kind });
    if (kind === 'info') return nav(editPath);
    if (kind === 'unclear') {
      if (onUnclear) onUnclear();
      else openHelp();
      return;
    }
    if (kind === 'help') {
      if (supabase && mode === 'learner') {
        await supabase.from('help_requests').insert({ learner_id: learnerId, district: answers.district ?? null, reason: 'AI وضاحت درست نہیں لگی' });
        toast('فیسلیٹیٹر کو بتا دیا گیا ہے۔', 'ok');
      } else openHelp();
    }
  };

  if (loading) return <Card tone="brand"><Spinner label="آسان الفاظ میں وضاحت تیار ہو رہی ہے…" /></Card>;
  if (!text) return null;
  return (
    <Card tone="brand" className="space-y-2">
      {isAI && (
        <div className="flex items-center gap-1 text-sm text-brand-800">
          <Sparkles className="size-4" /> یہ وضاحت کمپیوٹر (AI) نے آپ کے راستے سے لکھی ہے۔ فیسلیٹیٹر اسے دیکھ سکتی ہیں۔
        </div>
      )}
      <p className="text-lg">{text}</p>
      {showWhy && why && <p className="rounded-2xl bg-white p-3 text-base">❓ {why}</p>}
      <div className="no-print flex flex-wrap gap-2">
        <SpeakButton text={text} />
        <button onClick={() => setWrong(true)} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white px-3 text-rose-800">
          <Hand className="size-5" /> یہ صحیح نہیں ہے
        </button>
        {why && (
          <button onClick={() => setShowWhy((v) => !v)} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white px-3 text-brand-800">
            <CircleHelp className="size-5" /> یہ کیوں؟
          </button>
        )}
      </div>
      <Sheet open={wrong} onClose={() => setWrong(false)} title="✋ کیا غلط لگا؟">
        <div className="grid gap-2">
          <button onClick={() => reportWrong('info')} className="min-h-14 rounded-2xl bg-white px-4 text-right">📝 میری معلومات غلط لکھی گئی ہیں — تبدیل کروں</button>
          <button onClick={() => reportWrong('unclear')} className="min-h-14 rounded-2xl bg-white px-4 text-right" >🤔 بات سمجھ نہیں آئی</button>
          <button onClick={() => reportWrong('help')} className="min-h-14 rounded-2xl bg-sun px-4 text-right">🤝 فیسلیٹیٹر سے بات کرنی ہے</button>
        </div>
      </Sheet>
    </Card>
  );
}
