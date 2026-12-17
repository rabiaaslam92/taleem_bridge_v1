/* Admin centres CMS: filter, verify today, hide/show, CSV import/export. */
import { Download, Plus, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FreshBadge } from '../../components/CentreCard';
import { Badge, Button, Card, inputCls, PageTitle, Spinner } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { clearCentreCache } from '../../lib/centres';
import { CENTRE_TYPE_UR, freshness } from '../../lib/rules/directory';
import type { Centre } from '../../lib/rules/types';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { useAuth } from '../../store/auth';
import { downloadText, parseCSV, toCSV } from '../staff/util';

const COLS = ['id', 'name_ur', 'name_en', 'type', 'province', 'district', 'area_ur', 'address', 'contact_phone', 'contact_whatsapp', 'contact_person',
  'eligibility_ur', 'cost_ur', 'is_free', 'timing_ur', 'women_only', 'women_friendly_ur', 'seats_status', 'source', 'source_url', 'last_verified', 'status'] as const;
const today = () => new Date().toISOString().slice(0, 10);

export default function Centres() {
  const me = useAuth((s) => s.userId);
  const [sp, setSp] = useSearchParams();
  const [rows, setRows] = useState<Centre[] | null>(null);
  const [q, setQ] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const status = sp.get('status') ?? '';
  const fresh = sp.get('fresh') ?? '';
  const type = sp.get('type') ?? '';

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('centres').select('*').order('updated_at', { ascending: false }).limit(5000);
    if (error) toast(error.message, 'warn');
    setRows((data ?? []) as Centre[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const list = useMemo(() => (rows ?? []).filter((c) =>
    (!status || c.status === status) && (!type || c.type === type) && (!fresh || freshness(c).state === fresh) &&
    (!q || `${c.name_ur} ${c.name_en ?? ''} ${c.district} ${districtByKey(c.district)?.ur ?? ''} ${c.contact_phone ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [rows, status, type, fresh, q]);

  const setF = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };

  const patch = async (id: string, p: Partial<Centre>) => {
    const { error } = await supabase!.from('centres').update({ ...p, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast(error.message, 'warn');
    clearCentreCache();
    setRows((r) => r?.map((c) => (c.id === id ? { ...c, ...p } : c)) ?? null);
  };
  const verify = (c: Centre) => patch(c.id, { last_verified: today(), verified_by: me, status: c.status === 'hidden' ? 'hidden' : 'active' } as Partial<Centre>);

  const exportCsv = () => downloadText(`centres-${today()}.csv`, toCSV(list.map((c) => Object.fromEntries(COLS.map((k) => [k, (c as any)[k] ?? ''])))));

  const importCsv = async (f: File) => {
    const parsed = parseCSV(await f.text());
    const bool = (v?: string) => (v === '' || v == null ? null : ['true', '1', 'yes', 'ہاں'].includes(v.toLowerCase()));
    const ok: Record<string, unknown>[] = [];
    let bad = 0;
    for (const r of parsed) {
      if (!r.name_ur || !r.type || !r.province || !r.district || !(r.type in CENTRE_TYPE_UR)) { bad++; continue; }
      const row: Record<string, unknown> = {};
      for (const k of COLS) if (r[k] !== undefined && r[k] !== '') row[k] = r[k];
      row.is_free = bool(r.is_free); row.women_only = bool(r.women_only) ?? false;
      row.status = ['active', 'hidden', 'pending'].includes(r.status) ? r.status : 'pending';
      row.source = ['nchd_website', 'manual', 'partner', 'facilitator'].includes(r.source) ? r.source : 'manual';
      if (!row.id) delete row.id;
      ok.push(row);
    }
    if (!ok.length) return toast(`کوئی درست قطار نہیں (${bad} غلط)`, 'warn');
    if (!confirm(`${ok.length} مراکز درآمد/اپ ڈیٹ ہوں گے، ${bad} قطاریں چھوڑی جائیں گی۔ جاری رکھیں؟`)) return;
    const withId = ok.filter((r) => r.id), noId = ok.filter((r) => !r.id);
    const e1 = withId.length ? (await supabase!.from('centres').upsert(withId)).error : null;
    const e2 = noId.length ? (await supabase!.from('centres').insert(noId)).error : null;
    if (e1 || e2) return toast((e1 || e2)!.message, 'warn');
    clearCentreCache(); toast('درآمد مکمل', 'ok'); void load();
  };

  if (!rows) return <Spinner />;
  const pendingN = rows.filter((c) => c.status === 'pending').length;
  return (
    <div className="space-y-3">
      <PageTitle
        sub={`کل ${rows.length} · دکھائے ${list.length} · تصدیق کی قطار ${pendingN}`}
        action={<div className="flex flex-wrap gap-2">
          <Link to="/admin/centres/new" className="inline-flex min-h-11 items-center gap-1 rounded-2xl bg-brand-700 px-3 text-white"><Plus className="size-4" /> نیا</Link>
          <Button size="sm" variant="secondary" onClick={exportCsv} icon={<Download className="size-4" />}>CSV</Button>
          <Button size="sm" variant="secondary" onClick={() => file.current?.click()} icon={<Upload className="size-4" />}>درآمد</Button>
          <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importCsv(f); e.target.value = ''; }} />
        </div>}
      >🏫 مراکز</PageTitle>

      <Card className="grid gap-2 md:grid-cols-4">
        <input className={inputCls} placeholder="تلاش: نام، ضلع، فون" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputCls} value={status} onChange={(e) => setF('status', e.target.value)}>
          <option value="">ہر حالت</option><option value="active">فعال</option><option value="pending">زیر غور</option><option value="hidden">چھپا</option>
        </select>
        <select className={inputCls} value={type} onChange={(e) => setF('type', e.target.value)}>
          <option value="">ہر قسم</option>{Object.entries(CENTRE_TYPE_UR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={inputCls} value={fresh} onChange={(e) => setF('fresh', e.target.value)}>
          <option value="">ہر تصدیق</option><option value="fresh">تازہ</option><option value="stale">پرانی (90+ دن)</option><option value="expired">ختم (180+)</option><option value="unverified">غیر تصدیق شدہ</option>
        </select>
      </Card>

      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-right">
            <tr><th className="p-2">نام</th><th className="p-2">قسم</th><th className="p-2">ضلع</th><th className="p-2">فون</th><th className="p-2">تصدیق</th><th className="p-2">حالت</th><th className="p-2">عمل</th></tr>
          </thead>
          <tbody>
            {list.slice(0, 300).map((c) => (
              <tr key={c.id} className="border-t border-black/5">
                <td className="p-2"><Link className="text-brand-800 underline" to={`/admin/centres/${encodeURIComponent(c.id)}`}>{c.name_ur}</Link>{c.source === 'facilitator' && <> <Badge tone="warn">فیسلیٹیٹر</Badge></>}</td>
                <td className="p-2">{CENTRE_TYPE_UR[c.type]}</td>
                <td className="p-2">{districtByKey(c.district)?.ur ?? c.district}</td>
                <td className="p-2"><span className="ltr">{c.contact_phone ?? '—'}</span></td>
                <td className="p-2"><FreshBadge f={freshness(c)} source={c.source} /></td>
                <td className="p-2"><Badge tone={c.status === 'active' ? 'ok' : c.status === 'pending' ? 'warn' : 'grey'}>{c.status === 'active' ? 'فعال' : c.status === 'pending' ? 'زیر غور' : 'چھپا'}</Badge></td>
                <td className="whitespace-nowrap p-2">
                  <button className="min-h-10 rounded-xl px-2 text-emerald-800 hover:bg-emerald-50" onClick={() => verify(c)} title="فون پر تصدیق کے بعد">✅ آج تصدیق</button>
                  {c.status === 'hidden'
                    ? <button className="min-h-10 rounded-xl px-2 hover:bg-gray-100" onClick={() => patch(c.id, { status: 'active' })}>👁 دکھائیں</button>
                    : <button className="min-h-10 rounded-xl px-2 hover:bg-gray-100" onClick={() => patch(c.id, { status: 'hidden' })}>🙈 چھپائیں</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length > 300 && <p className="p-2 text-center text-sm text-ink/60">پہلے 300 دکھائے — فلٹر استعمال کریں</p>}
      </div>
      <p className="text-xs text-ink/50">CSV کالم: <span className="ltr">{COLS.join(', ')}</span> — id خالی ہو تو نیا مرکز بنے گا (زیر غور)۔</p>
    </div>
  );
}
