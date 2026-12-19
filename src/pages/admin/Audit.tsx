/* AI audit log: every AI call with input/output/model/prompt version/sources. Admin can flag hallucinations. */
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, inputCls, PageTitle, Spinner } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { ago } from '../staff/util';

const FEATURES = ['explain', 'ask', 'intake', 'intake_free', 'plan', 'message', 'search', 'dq', 'summarize', 'stt', 'tts', 'human_override'];
const PAGE = 15;
const FEATURE_UR: Record<string, string> = { explain: 'راستے کی وضاحت', ask: 'سوال کا جواب', intake: 'جواب سمجھنا', intake_free: 'کہانی سمجھنا', plan: 'پلان', message: 'پیغام', search: 'تلاش', dq: 'فون کے سوال', summarize: 'خلاصہ', stt: 'آواز سے لکھائی', tts: 'لکھائی سے آواز', human_override: 'عملے کی تبدیلی' };

export default function Audit() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [feature, setFeature] = useState('');
  const [only, setOnly] = useState<'' | 'refused' | 'fallback' | 'flagged' | 'ungrounded'>('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    let q = supabase!.from('ai_audit_log').select('*').order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (feature) q = q.eq('feature', feature);
    if (only === 'refused') q = q.eq('refused', true);
    if (only === 'fallback') q = q.eq('fallback_used', true);
    if (only === 'flagged') q = q.eq('flagged_hallucination', true);
    if (only === 'ungrounded') q = q.eq('grounded', false);
    const { data, error } = await q;
    if (error) toast(error.message, 'warn');
    setRows(data ?? []);
  }, [feature, only, page]);
  useEffect(() => { void load(); }, [load]);

  const flag = async (id: string, v: boolean) => {
    await supabase!.from('ai_audit_log').update({ flagged_hallucination: v }).eq('id', id);
    setRows((r) => r?.map((x) => (x.id === id ? { ...x, flagged_hallucination: v } : x)) ?? null);
  };

  return (
    <div className="space-y-3">
      <PageTitle sub="تفصیل کے لیے دبائیں">AI کا ریکارڈ</PageTitle>
      <div className="grid grid-cols-2 gap-2">
        <select className={inputCls} value={feature} onChange={(e) => { setPage(0); setFeature(e.target.value); }}>
          <option value="">ہر کام</option>{FEATURES.map((f) => <option key={f} value={f}>{FEATURE_UR[f]}</option>)}
        </select>
        <select className={inputCls} value={only} onChange={(e) => { setPage(0); setOnly(e.target.value as typeof only); }}>
          <option value="">سب</option><option value="refused">انکار</option><option value="fallback">بغیر AI متبادل</option><option value="ungrounded">بغیر ذرائع</option><option value="flagged">غلط کی نشاندہی</option>
        </select>
      </div>
      {!rows ? <Spinner /> : rows.map((r) => (
        <Card key={r.id} className="space-y-1 !p-3 text-sm">
          <button className="flex w-full flex-wrap items-center gap-2 text-right" onClick={() => setOpen(open === r.id ? null : r.id)}>
            <span className="text-base">{FEATURE_UR[r.feature] ?? r.feature}</span>
            {r.refused && <Badge tone="warn">انکار</Badge>}
            {r.fallback_used && <Badge tone="grey">متبادل</Badge>}
            {r.grounded === false && <Badge tone="warn">بغیر ذرائع</Badge>}
            {r.flagged_hallucination && <Badge tone="rose">غلط</Badge>}
            {r.human_override && <Badge tone="warn">انسانی تبدیلی</Badge>}
            <span className="mr-auto text-xs text-ink/50">{ago(r.created_at)}</span>
          </button>
          {open === r.id && (
            <div className="space-y-2">
              <div className="ltr text-xs text-ink/60">{r.model ?? '—'} · {r.prompt_version ?? ''} · {r.latency_ms ?? '?'}ms</div>
              {(['input', 'output', 'grounding_sources', 'human_override'] as const).map((k) => r[k] != null && (
                <div key={k}>
                  <div className="ltr text-xs text-ink/50">{k}</div>
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-gray-50 p-2 text-xs" dir="auto">{JSON.stringify(r[k], null, 2)}</pre>
                </div>
              ))}
              <Button size="sm" variant={r.flagged_hallucination ? 'secondary' : 'danger'} onClick={() => flag(r.id, !r.flagged_hallucination)}>
                {r.flagged_hallucination ? 'نشاندہی ہٹائیں' : '⚠️ غلط / من گھڑت جواب کی نشاندہی'}
              </Button>
            </div>
          )}
        </Card>
      ))}
      <div className="flex justify-between">
        <Button size="sm" variant="soft" disabled={page === 0} onClick={() => setPage(page - 1)}>→ نئے</Button>
        <Button size="sm" variant="soft" disabled={!rows || rows.length < PAGE} onClick={() => setPage(page + 1)}>پرانے ←</Button>
      </div>
    </div>
  );
}
