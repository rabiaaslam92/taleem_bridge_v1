/* Admin centres CMS: filter, verify today, hide/show, CSV import/export. */
import { Download, Phone, Plus, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { telHref } from '../../components/phone';
import { More } from '../../components/Screen';
import { Badge, Button, cx, Empty, fmtDate, inputCls, PageTitle, Spinner } from '../../components/ui';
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
  const fresh = sp.get('fresh') ?? '';
  const type = sp.get('type') ?? '';
  const pendingN = (rows ?? []).filter((c) => c.status === 'pending').length;
  // open on the work that is waiting
  const status = sp.get('status') ?? (fresh || type ? 'all' : pendingN ? 'pending' : 'active');
  const [limit, setLimit] = useState(10);
  useEffect(() => { setLimit(10); }, [status, fresh, type, q]);

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('centres').select('*').order('updated_at', { ascending: false }).limit(5000);
    if (error) toast(error.message, 'warn');
    setRows((data ?? []) as Centre[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const list = useMemo(() => (rows ?? []).filter((c) =>
    (status === 'all' || c.status === status) && (!type || c.type === type) && (!fresh || freshness(c).state === fresh) &&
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
  return (
    <div className="space-y-3">
      <PageTitle action={<Link to="/admin/centres/new" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-2xl bg-brand-700 px-4 text-white"><Plus className="size-4" /> نیا</Link>}>مراکز</PageTitle>

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-sm">
        {([['pending', 'فون کرنا ہے'], ['active', 'فعال'], ['hidden', 'چھپے']] as const).map(([v, l]) => (
          <button key={v} onClick={() => setF('status', v)} className={cx('min-h-11 rounded-xl', status === v && 'bg-brand-700 text-white')}>
            {l} <span className="ltr text-sm opacity-75">{rows.filter((c) => c.status === v).length}</span>
          </button>
        ))}
      </div>
      <input className={inputCls} placeholder="نام، ضلع یا فون" aria-label="تلاش" value={q} onChange={(e) => setQ(e.target.value)} />
      {status === 'pending' && list.length > 0 && <p className="text-center text-sm text-ink/60">فون کریں، معلومات پوچھیں، پھر «درست ہے» دبائیں۔</p>}

      {list.length === 0 && <Empty emoji="✅">یہاں کچھ نہیں</Empty>}
      <div className="grid gap-2 md:grid-cols-2">
        {list.slice(0, limit).map((c) => {
          const f = freshness(c);
          return (
            <div key={c.id} className="rounded-2xl bg-white p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <Link className="min-w-0 flex-1" to={`/admin/centres/${encodeURIComponent(c.id)}`}>
                  <span className="block text-base text-brand-900">{c.name_ur}</span>
                  <span className="block text-sm text-ink/60">{districtByKey(c.district)?.ur ?? c.district} · {CENTRE_TYPE_UR[c.type]}</span>
                  <span className={cx('block text-sm', f.state === 'fresh' ? 'text-emerald-800' : 'text-amber-800')}>{c.last_verified ? `تصدیق: ${fmtDate(c.last_verified)}` : 'فون پر تصدیق نہیں ہوئی'}</span>
                  {c.source === 'facilitator' && <Badge tone="warn">فیسلیٹیٹر نے بھیجا</Badge>}
                </Link>
                {c.contact_phone && <a href={telHref(c.contact_phone)} aria-label={`فون کریں ${c.contact_phone}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-700 text-white"><Phone className="size-5" /></a>}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button size="sm" variant="soft" onClick={() => verify(c)}>✅ درست ہے</Button>
                {c.status === 'hidden'
                  ? <Button size="sm" variant="ghost" onClick={() => patch(c.id, { status: 'active' })}>دکھائیں</Button>
                  : <Button size="sm" variant="ghost" onClick={() => patch(c.id, { status: 'hidden' })}>چھپائیں</Button>}
              </div>
            </div>
          );
        })}
      </div>
      {list.length > limit && <Button size="md" variant="secondary" className="w-full" onClick={() => setLimit(limit + 20)}>مزید دکھائیں (<span className="ltr">{list.length - limit}</span>)</Button>}

      <More title="فلٹر اور فائل">
        <div className="grid gap-2 md:grid-cols-2">
          <select aria-label="قسم" className={inputCls} value={type} onChange={(e) => setF('type', e.target.value)}>
            <option value="">ہر قسم</option>{Object.entries(CENTRE_TYPE_UR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="تصدیق" className={inputCls} value={fresh} onChange={(e) => setF('fresh', e.target.value)}>
            <option value="">ہر تصدیق</option><option value="fresh">تازہ</option><option value="stale">پرانی (90+ دن)</option><option value="expired">ختم (180+)</option><option value="unverified">غیر تصدیق شدہ</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={exportCsv} icon={<Download className="size-4" />}>فہرست اتاریں (CSV)</Button>
          <Button size="sm" variant="secondary" onClick={() => file.current?.click()} icon={<Upload className="size-4" />}>فائل سے شامل کریں</Button>
          <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importCsv(f); e.target.value = ''; }} />
        </div>
        <p className="break-words text-xs text-ink/50">CSV کالم: <span className="ltr">{COLS.join(', ')}</span> — id خالی ہو تو نیا مرکز بنے گا۔</p>
      </More>
    </div>
  );
}
