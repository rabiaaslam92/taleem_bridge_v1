/* Admin dashboard — KPI tiles + simple single-hue bars (no chart library; keeps the admin bundle small). */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { STATUS_STEPS } from '../../components/StatusStepper';
import { Card, PageTitle, Spinner } from '../../components/ui';
import { supabase } from '../../lib/supabase';

type Range = 7 | 30 | 90;
const fmt = (n: number) => n.toLocaleString('ur-PK');
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');

function Tile({ label, value, sub, to }: { label: string; value: string; sub?: string; to?: string }) {
  const body = (
    <Card className="h-full">
      <div className="text-sm text-ink/60">{label}</div>
      <div className="ltr text-right text-3xl text-brand-900" style={{ fontFamily: 'system-ui' }}>{value}</div>
      {sub && <div className="text-xs text-ink/50">{sub}</div>}
    </Card>
  );
  return to ? <Link to={to} className="block hover:opacity-90">{body}</Link> : body;
}

/** Horizontal bars, one hue (magnitude, not identity); label + value always visible as text. */
function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-2 text-sm" title={`${r.label}: ${r.value}`}>
          <span className="truncate">{r.label}</span>
          <div className="h-4 rounded-l bg-gray-100">
            <div className="h-4 rounded-l-[4px] bg-brand-600" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 3 : 0 }} />
          </div>
          <span className="ltr text-left tabular-nums">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Daily column chart (one series → no legend; title names it). Hover shows the value. */
function Daily({ days, counts }: { days: string[]; counts: number[] }) {
  const max = Math.max(1, ...counts);
  return (
    <div>
      <div className="flex h-32 items-end gap-[2px] [direction:ltr]" role="img" aria-label="روزانہ گنتی">
        {counts.map((c, i) => (
          <div key={days[i]} className="group relative flex h-full flex-1 items-end hover:bg-brand-50">
            <div className="w-full rounded-t-[4px] bg-brand-600" style={{ height: `${(c / max) * 100}%`, minHeight: c ? 2 : 0 }} />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-gray-800 px-2 text-xs text-white group-hover:block">
              {days[i].slice(5)}: {c}
            </span>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-ink/50 [direction:ltr]"><span>{days[0]?.slice(5)}</span><span>{days[days.length - 1]?.slice(5)}</span></div>
    </div>
  );
}

export default function Dashboard() {
  const [range, setRange] = useState<Range>(30);
  const [d, setD] = useState<null | {
    events: { event: string; created_at: string }[];
    refs: { status: string }[];
    ai: { feature: string; refused: boolean; fallback_used: boolean; flagged_hallucination: boolean }[];
    centres: { status: string; last_verified: string | null; source: string }[];
    plans: { status: string; needs_review: boolean }[];
    learners: number;
    openHelp: number;
    openQs: number;
  }>(null);

  useEffect(() => {
    if (!supabase) return;
    const since = new Date(Date.now() - range * 864e5).toISOString();
    void (async () => {
      const sb = supabase!;
      const [ev, rf, ai, ce, pl, le, hr, uq] = await Promise.all([
        sb.from('events').select('event,created_at').gte('created_at', since).limit(20000),
        sb.from('referrals').select('status').gte('created_at', since),
        sb.from('ai_audit_log').select('feature,refused,fallback_used,flagged_hallucination').gte('created_at', since).limit(20000),
        sb.from('centres').select('status,last_verified,source'),
        sb.from('plans').select('status,needs_review').gte('created_at', since),
        sb.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'learner'),
        sb.from('help_requests').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        sb.from('unanswered_questions').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      ]);
      setD({
        events: ev.data ?? [], refs: rf.data ?? [], ai: ai.data ?? [], centres: ce.data ?? [], plans: pl.data ?? [],
        learners: le.count ?? 0, openHelp: hr.count ?? 0, openQs: uq.count ?? 0,
      });
    })();
  }, [range]);

  const m = useMemo(() => {
    if (!d) return null;
    const c = (e: string) => d.events.filter((x) => x.event === e).length;
    const days: string[] = [];
    for (let i = range - 1; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
    const daily = days.map((day) => d.events.filter((x) => x.event === 'intake_completed' && x.created_at.startsWith(day)).length);
    const aiCalls = d.ai.filter((a) => a.feature !== 'human_override');
    const now = Date.now();
    const verifiedFresh = d.centres.filter((x) => x.status === 'active' && x.last_verified && now - new Date(x.last_verified).getTime() < 90 * 864e5).length;
    return {
      started: c('intake_started'), completed: c('intake_completed'), pathways: c('pathway_generated'), voice: c('voice_story_used'),
      dir: c('directory_viewed'), asks: c('ask_question'), refused: c('ask_refused'), flagged: c('ai_flagged'),
      days, daily,
      refsBy: STATUS_STEPS.map((s) => ({ label: `${s.emoji} ${s.ur}`, value: d.refs.filter((r) => r.status === s.value).length })),
      aiCalls: aiCalls.length, fallback: aiCalls.filter((a) => a.fallback_used).length,
      halluc: d.ai.filter((a) => a.flagged_hallucination).length,
      overrides: d.plans.filter((p) => p.status === 'overridden').length, reviewed: d.plans.filter((p) => p.status !== 'draft').length,
      pending: d.plans.filter((p) => p.needs_review && p.status === 'draft').length,
      centresActive: d.centres.filter((x) => x.status === 'active').length,
      centresPending: d.centres.filter((x) => x.status === 'pending').length,
      verifiedFresh,
    };
  }, [d, range]);

  if (!supabase) return <Card>ڈیمو موڈ: Supabase سیٹ نہیں — ڈیش بورڈ کے لیے ڈیٹا بیس ضروری ہے۔</Card>;
  return (
    <div className="space-y-4">
      <PageTitle
        sub="صرف گنتی — کسی طالبہ کی ذاتی معلومات نہیں"
        action={
          <div className="flex gap-1" role="group" aria-label="مدت">
            {([7, 30, 90] as Range[]).map((r) => (
              <button key={r} onClick={() => setRange(r)} className={`min-h-10 rounded-xl px-3 text-sm ${r === range ? 'bg-brand-700 text-white' : 'bg-white'}`}>{r} دن</button>
            ))}
          </div>
        }
      >📊 ڈیش بورڈ</PageTitle>

      {!m ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="انٹیک شروع" value={fmt(m.started)} />
            <Tile label="انٹیک مکمل" value={fmt(m.completed)} sub={`تکمیل کی شرح ${pct(m.completed, m.started)}`} />
            <Tile label="راستے بنے" value={fmt(m.pathways)} sub={`بول کر: ${m.voice}`} />
            <Tile label="رجسٹرڈ طالبات (کل)" value={fmt(d!.learners)} />
            <Tile label="ڈائریکٹری دیکھی" value={fmt(m.dir)} />
            <Tile label="ریفرل" value={fmt(d!.refs.length)} sub={`داخلہ: ${m.refsBy.find((r) => r.label.includes('داخلہ'))?.value ?? 0}`} />
            <Tile label="کھلی مدد کی درخواستیں" value={fmt(d!.openHelp)} to="/f" />
            <Tile label="جائزہ باقی پلان" value={fmt(m.pending)} to="/f" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-2">
              <h2 className="text-lg text-brand-900">روزانہ مکمل انٹیک</h2>
              <Daily days={m.days} counts={m.daily} />
            </Card>
            <Card className="space-y-2">
              <h2 className="text-lg text-brand-900">ریفرل — حالت کے مطابق</h2>
              <Bars rows={m.refsBy} />
            </Card>
          </div>

          <h2 className="text-lg text-brand-900">🤖 AI نگرانی</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="AI کالز" value={fmt(m.aiCalls)} sub={`متبادل (بغیر AI) ${pct(m.fallback, m.aiCalls)}`} to="/admin/audit" />
            <Tile label="سوال پوچھے" value={fmt(m.asks)} sub={`انکار: ${m.refused} (${pct(m.refused, m.asks)})`} />
            <Tile label="غلط جواب کی نشاندہی" value={fmt(m.flagged + m.halluc)} sub="طالبہ + ایڈمن" to="/admin/audit" />
            <Tile label="انسانی تبدیلی کی شرح" value={pct(m.overrides, m.reviewed)} sub={`${m.overrides} / ${m.reviewed} جائزے`} />
            <Tile label="بغیر جواب سوال (کھلے)" value={fmt(d!.openQs)} to="/admin/unanswered" />
          </div>

          <h2 className="text-lg text-brand-900">🏫 ڈائریکٹری</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="فعال مراکز" value={fmt(m.centresActive)} to="/admin/centres" />
            <Tile label="90 دن میں تصدیق شدہ" value={fmt(m.verifiedFresh)} sub={pct(m.verifiedFresh, m.centresActive)} to="/admin/quality" />
            <Tile label="تصدیق کی قطار" value={fmt(m.centresPending)} to="/admin/centres?status=pending" />
          </div>
        </>
      )}
    </div>
  );
}
