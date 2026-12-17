/* CSV exports for donors/partners — aggregated or pseudonymous, never phone numbers or names. */
import { useState } from 'react';
import { Button, Card, PageTitle } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { downloadText, toCSV } from '../staff/util';

const day = () => new Date().toISOString().slice(0, 10);

export default function Reports() {
  const [from, setFrom] = useState(new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10));
  const [busy, setBusy] = useState('');

  const run = async (key: string, fn: () => Promise<Record<string, unknown>[]>) => {
    setBusy(key);
    try {
      const rows = await fn();
      if (!rows.length) toast('اس مدت میں کوئی ڈیٹا نہیں', 'warn');
      else downloadText(`taleembridge-${key}-${day()}.csv`, toCSV(rows));
    } catch (e) { toast((e as Error).message, 'warn'); }
    setBusy('');
  };

  const referrals = () => run('referrals', async () => {
    const { data, error } = await supabase!.from('referrals').select('code,centre_id,centre_name,status,via,consent_followup,created_at,updated_at').gte('created_at', from);
    if (error) throw error;
    return data ?? [];
  });

  const funnel = () => run('funnel-by-day', async () => {
    const { data, error } = await supabase!.from('events').select('event,created_at').gte('created_at', from).limit(50000);
    if (error) throw error;
    const m = new Map<string, Record<string, number>>();
    for (const e of data ?? []) {
      const d = e.created_at.slice(0, 10);
      const r = m.get(d) ?? {};
      r[e.event] = (r[e.event] ?? 0) + 1;
      m.set(d, r);
    }
    const events = [...new Set((data ?? []).map((e) => e.event))].sort();
    return [...m.entries()].sort().map(([date, r]) => ({ date, ...Object.fromEntries(events.map((e) => [e, r[e] ?? 0])) }));
  });

  const byDistrict = () => run('learners-by-district', async () => {
    const { data, error } = await supabase!.from('profiles').select('district,created_at').eq('role', 'learner').gte('created_at', from);
    if (error) throw error;
    const m = new Map<string, number>();
    for (const p of data ?? []) m.set(p.district ?? '—', (m.get(p.district ?? '—') ?? 0) + 1);
    return [...m.entries()].map(([d, n]) => ({ district: d, district_ur: districtByKey(d)?.ur ?? '', learners: n }));
  });

  const pathways = () => run('pathways', async () => {
    const { data, error } = await supabase!.from('pathway_outputs').select('rule_version,confidence,output,created_at').gte('created_at', from);
    if (error) throw error;
    return (data ?? []).map((p: any) => ({
      date: p.created_at.slice(0, 10), rule_version: p.rule_version, confidence: p.confidence,
      pathway: p.output?.recommended?.key, stages: (p.output?.recommended?.stages ?? []).map((s: any) => s.key).join('>'),
      one_year_matric_prep: p.output?.one_year_matric_prep_allowed ?? false,
    }));
  });

  const ai = () => run('ai-quality', async () => {
    const { data, error } = await supabase!.from('ai_audit_log').select('feature,model,prompt_version,grounded,refused,fallback_used,flagged_hallucination,latency_ms,created_at').gte('created_at', from).limit(50000);
    if (error) throw error;
    return data ?? [];
  });

  const centres = () => run('centres', async () => {
    const { data, error } = await supabase!.from('centres').select('id,name_ur,type,province,district,status,source,last_verified,is_free,women_only,seats_status');
    if (error) throw error;
    return data ?? [];
  });

  const items: [string, string, () => void][] = [
    ['referrals', 'ریفرل (کوڈ اور حالت — نام/فون نہیں)', referrals],
    ['funnel-by-day', 'روزانہ فنل (انٹیک → راستہ → ریفرل)', funnel],
    ['learners-by-district', 'ضلع وار طالبات کی تعداد', byDistrict],
    ['pathways', 'تجویز کردہ راستے (بغیر شناخت)', pathways],
    ['ai-quality', 'AI معیار (انکار، متبادل، نشاندہی)', ai],
    ['centres', 'مراکز اور تصدیق کی حالت', centres],
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <PageTitle sub="کسی فائل میں طالبہ کا نام یا فون نمبر شامل نہیں">📄 رپورٹس</PageTitle>
      <Card>
        <label className="flex items-center gap-2">تاریخ سے: <input type="date" className="ltr rounded-xl border px-2 py-1" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      </Card>
      {items.map(([k, label, fn]) => (
        <Card key={k} className="flex items-center justify-between gap-2">
          <span>{label}</span>
          <Button size="sm" variant="secondary" loading={busy === k} onClick={fn}>⬇ CSV</Button>
        </Card>
      ))}
    </div>
  );
}
