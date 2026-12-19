/* Questions the AI refused (no grounded answer) → admin turns them into FAQ entries. */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Empty, PageTitle, Spinner } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { api } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { ago } from '../staff/util';

interface Topic { topic_ur: string; count: number; example_ur: string; suggested_faq_q_ur: string }

export default function Unanswered() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [status, setStatus] = useState('open');
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase!.from('unanswered_questions').select('*').eq('status', status).order('created_at', { ascending: false }).limit(300);
    setRows(data ?? []);
  }, [status]);
  useEffect(() => { void load(); }, [load]);

  const set = async (id: string, s: string) => {
    await supabase!.from('unanswered_questions').update({ status: s }).eq('id', id);
    setRows((r) => r?.filter((x) => x.id !== id) ?? null);
  };

  const summarize = async () => {
    setBusy(true);
    try {
      const r = await api<{ topics: Topic[]; fallback?: boolean }>('ai', 'summarize');
      setTopics(r.topics);
      if (r.fallback) toast('AI دستیاب نہیں — نیچے کی فہرست خود دیکھیں', 'warn');
    } catch { toast('خلاصہ نہیں بن سکا', 'warn'); }
    setBusy(false);
  };

  const faqLink = (q: string) => `/admin/faq?q=${encodeURIComponent(q)}`;
  return (
    <div className="space-y-3">
      <PageTitle sub="ان کا جواب ابھی ایپ کے پاس نہیں">سوال جن کا جواب لکھنا ہے</PageTitle>

      {topics && (
        <Card tone="brand" className="space-y-2">
          {topics.length === 0 && <p>کوئی موضوع نہیں</p>}
          {topics.map((t, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 pb-1 last:border-0">
              <div><strong>{t.topic_ur}</strong> <Badge>{t.count}</Badge><div className="text-sm text-ink/60">مثال: {t.example_ur}</div></div>
              <Link className="text-sm text-brand-800 underline" to={faqLink(t.suggested_faq_q_ur)}>➕ FAQ: {t.suggested_faq_q_ur}</Link>
            </div>
          ))}
        </Card>
      )}

      <div className="grid grid-cols-3 gap-1">
        {[['open', 'نئے'], ['answered', 'جواب دیا'], ['dismissed', 'چھوڑ دیے']].map(([v, l]) => (
          <button key={v} onClick={() => setStatus(v)} className={`min-h-10 rounded-xl px-3 ${status === v ? 'bg-brand-700 text-white' : 'bg-white'}`}>{l}</button>
        ))}
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty emoji="✅">کوئی سوال نہیں</Empty> : rows.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2">
          <div><div dir="auto" className="text-right">{r.question}</div><div className="text-xs text-ink/50">{districtByKey(r.district ?? '')?.ur ?? ''} · {ago(r.created_at)}</div></div>
          {status === 'open' && (
            <div className="flex gap-1 text-sm">
              <Link to={faqLink(r.question)} onClick={() => set(r.id, 'answered')} className="inline-flex min-h-10 items-center rounded-xl bg-brand-50 px-2">✏️ جواب لکھیں</Link>
              <button className="min-h-10 rounded-xl px-2 hover:bg-gray-100" onClick={() => set(r.id, 'dismissed')}>چھوڑ دیں</button>
            </div>
          )}
        </Card>
      ))}
      {status === 'open' && (rows?.length ?? 0) > 5 && <Button size="sm" variant="secondary" loading={busy} onClick={summarize}>🤖 ملتے جلتے سوال اکٹھے کریں</Button>}
    </div>
  );
}
