import { ChevronLeft, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FAQ_SEED } from '../data/faq';
import { logEvent } from '../lib/learner';
import { clearWinner, searchApp, type SearchHit } from '../lib/siteSearch';
import { useApp } from '../store/app';
import { openHelp } from './HelpSheet';
import { MicButton } from './MicButton';
import { SpeakButton } from './SpeakButton';
import { Sheet } from './ui';

const SUGGEST = ['آج کا سبق', 'مرکز کیسے ڈھونڈوں؟', 'میرا پلان', 'کیا فیس دینی پڑے گی؟', 'مدد چاہیے'];

/** Search the whole app by typing or speaking. */
export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const hasPathway = useApp((s) => !!s.pathway);
  const [q, setQ] = useState('');
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const hits = useMemo(() => searchApp(q, FAQ_SEED, { hasPathway }), [q, hasPathway]);

  const close = () => { setQ(''); setOpenFaq(null); onClose(); };
  const go = (h: Extract<SearchHit, { kind: 'go' }>, via: 'tap' | 'voice') => {
    logEvent('search_used', { via, target: h.id });
    close();
    if (h.to === '#help') openHelp();
    else nav(h.to);
  };
  const onVoice = (text: string) => {
    setQ(text);
    const win = clearWinner(searchApp(text, FAQ_SEED, { hasPathway }));
    if (win) go(win, 'voice');
  };

  return (
    <Sheet open={open} onClose={close} title={<span className="flex items-center gap-2"><Search className="size-5" /> تلاش کریں</span>}>
      <div className="space-y-3">
        <div className="space-y-2">
          <input
            autoFocus
            dir={q ? 'auto' : 'rtl'}
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpenFaq(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]?.kind === 'go') go(hits[0], 'tap'); }}
            placeholder="کیا ڈھونڈنا ہے؟"
            aria-label="تلاش"
            className="min-h-14 w-full rounded-2xl border border-brand-200 bg-white px-4 text-lg outline-none focus:border-brand-600"
          />
          <div className="flex justify-center"><MicButton label="بول کر تلاش کریں" maxSeconds={15} onText={onVoice} /></div>
        </div>

        {!q && (
          <div className="flex flex-wrap gap-2">
            {SUGGEST.map((s) => (
              <button key={s} onClick={() => setQ(s)} className="min-h-11 rounded-full border border-brand-200 bg-white px-4 text-base text-brand-900">{s}</button>
            ))}
          </div>
        )}

        {q && (
          <ul className="space-y-2">
            {hits.map((h) => h.kind === 'go' ? (
              <li key={h.id}>
                <button onClick={() => go(h, 'tap')} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-start shadow-sm">
                  <span className="text-2xl">{h.emoji}</span>
                  <span className="flex-1 text-lg text-brand-900">{h.title_ur}</span>
                  <ChevronLeft className="size-5 text-ink/40" />
                </button>
              </li>
            ) : (
              <li key={h.id} className="rounded-2xl bg-white px-4 py-2 shadow-sm">
                <button onClick={() => { setOpenFaq(openFaq === h.id ? null : h.id); logEvent('search_used', { via: 'tap', target: h.id }); }} className="flex min-h-12 w-full items-center gap-3 text-start">
                  <span className="text-2xl">❓</span>
                  <span className="flex-1 text-lg text-brand-900">{h.q_ur}</span>
                </button>
                {openFaq === h.id && (
                  <div className="space-y-2 pb-2">
                    <p className="text-base leading-loose">{h.a_ur}</p>
                    <SpeakButton text={h.a_ur} compact />
                  </div>
                )}
              </li>
            ))}
            <li>
              <button
                onClick={() => { logEvent('search_used', { via: 'tap', target: 'ask' }); close(); nav(`/ask?q=${encodeURIComponent(q)}`); }}
                className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-dashed border-brand-300 px-4 text-start"
              >
                <span className="text-2xl">💬</span>
                <span className="flex-1 text-lg text-brand-900">{hits.length ? 'یہ نہیں ملا؟ یہی سوال پوچھیں' : 'یہ سوال پوچھیں'}</span>
              </button>
            </li>
          </ul>
        )}
      </div>
    </Sheet>
  );
}
