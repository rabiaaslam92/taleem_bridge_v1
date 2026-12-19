/* Data-quality flags: deterministic checks + optional AI verification-call scripts. */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Empty, inputCls, PageTitle, Spinner } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { api } from '../../lib/api';
import { dataQualityFlags, type DQFlag } from '../../lib/rules/directory';
import type { Centre } from '../../lib/rules/types';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';

const KIND_UR: Record<DQFlag['kind'], string> = { missing: 'خالی معلومات', stale: 'تصدیق باقی/پرانی', expired: 'بہت پرانی', duplicate: 'ممکنہ دہرا', phone: 'فون مشکوک' };

export default function Quality() {
  const [centres, setCentres] = useState<Centre[] | null>(null);
  const [kind, setKind] = useState<DQFlag['kind'] | ''>('missing');
  const [sel, setSel] = useState<string[]>([]);
  const [scripts, setScripts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    void supabase!.from('centres').select('*').neq('status', 'hidden').limit(5000).then(({ data }) => setCentres((data ?? []) as Centre[]));
  }, []);

  const flags = useMemo(() => (centres ? dataQualityFlags(centres) : []), [centres]);
  const byCentre = useMemo(() => {
    const m = new Map<string, DQFlag[]>();
    for (const f of flags) if (!kind || f.kind === kind) m.set(f.centre_id, [...(m.get(f.centre_id) ?? []), f]);
    return m;
  }, [flags, kind]);
  const cById = useMemo(() => new Map((centres ?? []).map((c) => [c.id, c])), [centres]);

  const gen = async () => {
    setBusy(true);
    try {
      const r = await api<{ scripts: { id: string; script_ur: string }[]; fallback?: boolean }>('ai', 'dq', { ids: sel.slice(0, 8) });
      setScripts((s) => ({ ...s, ...Object.fromEntries(r.scripts.map((x) => [x.id, x.script_ur])) }));
      if (r.fallback) toast('AI دستیاب نہیں — سادہ اسکرپٹ دیا گیا', 'info');
    } catch { toast('اسکرپٹ نہیں بن سکے', 'warn'); }
    setBusy(false);
  };

  if (!centres) return <Spinner />;
  const counts = Object.fromEntries((Object.keys(KIND_UR) as DQFlag['kind'][]).map((k) => [k, flags.filter((f) => f.kind === k).length]));
  return (
    <div className="space-y-3">
      <PageTitle sub="مرکز پر جائیں، فون کر کے پوچھیں، پھر لکھیں">ادھوری معلومات</PageTitle>
      <select aria-label="مسئلہ" className={inputCls} value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setLimit(10); }}>
        {(Object.keys(KIND_UR) as DQFlag['kind'][]).map((k) => <option key={k} value={k}>{KIND_UR[k]} ({counts[k]})</option>)}
        <option value="">سب ({flags.length})</option>
      </select>
      {sel.length > 0 && <Button size="sm" loading={busy} onClick={gen}>📞 فون پر کیا پوچھوں؟ ({Math.min(sel.length, 8)})</Button>}
      {byCentre.size === 0 ? <Empty emoji="✅">کوئی مسئلہ نہیں ملا</Empty> : (
        <div className="space-y-2">
          {[...byCentre.entries()].slice(0, limit).map(([id, fs]) => {
            const c = cById.get(id)!;
            return (
              <Card key={id} className="space-y-1">
                <div className="flex items-center gap-2">
                  <input type="checkbox" className="size-5" checked={sel.includes(id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, id] : s.filter((x) => x !== id)))} aria-label="منتخب" />
                  <Link to={`/admin/centres/${encodeURIComponent(id)}`} className="text-brand-800 underline">{c.name_ur}</Link>
                  <span className="text-sm text-ink/60">{districtByKey(c.district)?.ur ?? c.district}</span>
                </div>
                <div className="flex flex-wrap gap-1">{fs.map((f, i) => <Badge key={i} tone={f.kind === 'expired' || f.kind === 'phone' ? 'rose' : 'warn'}>{f.detail_ur}</Badge>)}</div>
                {scripts[id] && <p className="rounded-xl bg-brand-50 p-2 text-sm">{scripts[id]}</p>}
              </Card>
            );
          })}
          {byCentre.size > limit && <Button size="md" variant="secondary" className="w-full" onClick={() => setLimit(limit + 20)}>مزید دکھائیں (<span className="ltr">{byCentre.size - limit}</span>)</Button>}
        </div>
      )}
    </div>
  );
}
