import { CalendarDays, ChevronLeft, Download, Printer, Save } from 'lucide-react';
import { More, Screen } from '../../components/Screen';
import { useEffect, useMemo } from 'react';
import { GuideCard } from '../../components/GuideCard';
import { Link, Navigate } from 'react-router-dom';
import { Badge, Button, cx, fmtDate, Spinner } from '../../components/ui';
import { NCHD_HQ } from '../../data/nchdOffices';
import { useCentres } from '../../lib/centres';
import { CALL_CENTRE_STEP } from '../../lib/rules/engine';
import { buildGuide, type Guide } from '../../lib/rules/guide';
import { logEvent, toggleMilestone } from '../../lib/learner';
import type { Plan as PlanT } from '../../lib/rules/types';
import { isDemo } from '../../lib/supabase';
import { useApp } from '../../store/app';

function planHtml(plan: PlanT, title: string, next: string, g: Guide): string {
  const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]!);
  const q = plan.quarters
    .map((x) => `<section><h2>سہ ماہی ${x.q} — ${esc(x.months_ur)}: ${esc(x.title_ur)}</h2><ul>${x.milestones.map((m) => `<li>${plan.progress[m.id] ? '☑' : '☐'} ${esc(m.text_ur)}</li>`).join('')}</ul></section>`)
    .join('');
  return `<!doctype html><html lang="ur" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>میری تعلیم کا پلان</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@700&display=swap">
<style>body{font-family:"Jameel Noori Nastaleeq","Noto Nastaliq Urdu",serif;line-height:2.3;max-width:720px;margin:auto;padding:16px;color:#1f2937}h1{color:#0f766e}section{border:1px solid #ccc;border-radius:12px;padding:8px 16px;margin:12px 0}ul{list-style:none;padding:0}.note{background:#fef3c7;padding:8px 16px;border-radius:12px}</style></head>
<body><h1>📅 میری تعلیم کا پلان</h1><p>${esc(title)}</p>
<section><h2>کہاں جانا ہے؟</h2><p>${esc([g.where_ur, g.area_ur, ...g.tags_ur].filter(Boolean).join(' · '))}</p>${g.centre?.contact_phone ? `<p>فون: <span dir="ltr">${esc(g.centre.contact_phone)}</span></p>` : ''}
<h2>کیوں؟</h2><ul>${g.why_ur.map((w) => `<li>✓ ${esc(w)}</li>`).join('')}</ul><h2>کیا کرنا ہے؟</h2><p>${esc(next)}</p></section>${q}
${plan.tips_ur.length ? `<h2>مشورے</h2><ul>${plan.tips_ur.map((t) => `<li>💡 ${esc(t)}</li>`).join('')}</ul>` : ''}
<p class="note">${esc(plan.honest_note_ur)}</p><p>مدد کے لیے: NCHD ${NCHD_HQ.phone} — تعلیم برِج</p></body></html>`;
}

export default function Plan() {
  const { plan, pathway, mode, learnerName, answers } = useApp();
  const { items, loading } = useCentres();
  const guide = useMemo(() => (pathway ? buildGuide(pathway.output, answers, items) : null), [pathway, answers, items]);
  useEffect(() => { logEvent('plan_viewed'); }, []);
  if (!plan || !pathway || !guide) return <Navigate to="/summary" replace />;

  const all = plan.quarters.flatMap((q) => q.milestones);
  const done = all.filter((m) => plan.progress[m.id]).length;
  const pct = Math.round((done / Math.max(1, all.length)) * 100);

  // a step set by a facilitator, or by her own situation (e.g. talk to family first), wins over the general one
  const special = plan.status !== 'draft' || (plan.weekly_step_ur !== CALL_CENTRE_STEP && guide.kind !== 'school' && guide.kind !== 'home');
  const step = special ? plan.weekly_step_ur.replace(/^اس ہفتے:\s*/, '') : guide.todo_ur;

  const download = () => {
    const blob = new Blob([planHtml(plan, pathway.output.recommended.title_ur, step, guide)], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'meri-taleem-ka-plan.html';
    a.click();
    URL.revokeObjectURL(a.href);
    logEvent('plan_downloaded');
  };

  // spoken: where, why, what to do, then only the part of the year she is in now
  const now = plan.quarters.find((q) => q.milestones.some((m) => !plan.progress[m.id])) ?? plan.quarters[0];
  const say = `${special ? guide.say_ur.replace(guide.todo_ur, step) : guide.say_ur} پھر ${now.months_ur} میں: ${now.milestones.map((m) => m.text_ur).join('، ')}۔`;

  return (
    <Screen icon={CalendarDays} title="میرا پلان" say={say}>
      <div className="print-only text-center">
        <h1 className="text-2xl">تعلیم برج — میری تعلیم کا پلان</h1>
        <p>{learnerName ? `${learnerName} — ` : ''}{fmtDate(plan.created_at)}</p>
        <p>{pathway.output.recommended.title_ur}</p>
      </div>

      {plan.status !== 'draft' ? (
        <p className="text-center"><Badge tone="ok">✔ معاون نے دیکھ لیا</Badge></p>
      ) : pathway.output.confidence === 'low' ? (
        <p className="text-center"><Badge tone="warn">معاون کا جائزہ باقی</Badge></p>
      ) : null}

      {loading ? <Spinner label="آپ کی جگہ ڈھونڈ رہے ہیں…" /> : <GuideCard g={guide} step={step} />}

      <div className="no-print rounded-3xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between"><span>پیش رفت</span><span className="ltr text-lg">{pct}%</span></div>
        <div className="h-4 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        {done > 0 && <p className="mt-1 text-center text-brand-800">شاباش! 🌱</p>}
      </div>

      {plan.review_note && <p className="rounded-2xl bg-brand-50 p-3">🧑‍🏫 {plan.review_note}</p>}

      <div className="space-y-2">
        {plan.quarters.map((q) => {
          const qd = q.milestones.filter((m) => plan.progress[m.id]).length;
          return (
            <details key={q.q} open={q.q === 1} className="print-card group rounded-2xl border border-black/5 bg-white shadow-sm [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-lg text-brand-900"><span className="ltr">{q.q}</span></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-[1.9] text-ink/55">{q.months_ur}</span>
                  <span className="block truncate leading-[2]">{q.title_ur}</span>
                </span>
                <span className="ltr text-sm text-ink/50">{qd}/{q.milestones.length}</span>
                <ChevronLeft className="size-5 text-ink/40 transition group-open:-rotate-90" />
              </summary>
              <ul className="space-y-2 px-3 pb-3">
                {q.milestones.map((m) => {
                  const on = !!plan.progress[m.id];
                  return (
                    <li key={m.id}>
                      <label className={cx('flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-3', on ? 'bg-emerald-50' : 'bg-gray-50')}>
                        <input type="checkbox" checked={on} onChange={() => toggleMilestone(m.id)} className="size-6 shrink-0 accent-brand-700" />
                        <span className={on ? 'text-emerald-900' : ''}>{m.text_ur}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>

      <More title="مشورے اور سچی بات">
        {plan.tips_ur.map((t) => <p key={t}>💡 {t}</p>)}
        <p className="rounded-2xl bg-amber-50 p-3">🤝 {plan.honest_note_ur}</p>
      </More>
      <p className="print-only">مدد کے لیے: NCHD ہیڈ آفس {NCHD_HQ.phone}</p>

      <div className="no-print grid grid-cols-2 gap-3">
        <Button variant="secondary" size="md" onClick={() => { logEvent('plan_printed'); window.print(); }} icon={<Printer className="size-5" />}>پرنٹ</Button>
        <Button variant="secondary" size="md" onClick={download} icon={<Download className="size-5" />}>فون میں رکھیں</Button>
      </div>
      {mode === 'guest' && !isDemo && (
        <Link to="/register?save=1" className="no-print flex min-h-12 items-center justify-center gap-2 text-brand-900 underline">
          <Save className="size-5" /> پلان آن لائن محفوظ کریں
        </Link>
      )}
    </Screen>
  );
}
