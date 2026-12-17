/* Staff management + assigning learners to facilitators. */
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Field, fmtDate, inputCls, PageTitle, Sheet, Spinner } from '../../components/ui';
import { DISTRICTS, districtByKey } from '../../data/areas';
import { api } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { useAuth } from '../../store/auth';

interface Staff { id: string; role: 'facilitator' | 'admin'; display_name: string | null; email: string | null; is_active: boolean; created_at: string; learners: number }
interface Learner { id: string; display_name: string | null; phone_last4: string | null; district: string | null; assigned_facilitator: string | null; created_at: string }

export default function Users() {
  const me = useAuth((s) => s.userId);
  const [staff, setStaff] = useState<Staff[] | null>(null);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: '', password: '', display_name: '', role: 'facilitator', district: '' });
  const [busy, setBusy] = useState(false);
  const [lq, setLq] = useState('');
  const [onlyUnassigned, setOnlyUnassigned] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await api<{ staff: Staff[] }>('admin', 'users');
      setStaff(r.staff);
    } catch (e) { toast(`فہرست نہیں ملی: ${(e as Error).message}`, 'warn'); setStaff([]); }
    const { data } = await supabase!.from('profiles').select('id,display_name,phone_last4,district,assigned_facilitator,created_at').eq('role', 'learner').order('created_at', { ascending: false }).limit(1000);
    setLearners((data ?? []) as Learner[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const create = async () => {
    setBusy(true);
    try {
      await api('admin', 'create-staff', f);
      toast('اکاؤنٹ بن گیا۔ ای میل اور پاس ورڈ محفوظ طریقے سے دیں۔', 'ok');
      setOpen(false); setF({ email: '', password: '', display_name: '', role: 'facilitator', district: '' }); void load();
    } catch (e) { toast(`نہیں بن سکا: ${(e as Error).message}`, 'warn'); }
    setBusy(false);
  };

  const update = async (user_id: string, p: { role?: string; is_active?: boolean }) => {
    try { await api('admin', 'update-user', { user_id, ...p }); void load(); }
    catch (e) { toast((e as Error).message, 'warn'); }
  };

  const assign = async (learner_id: string, facilitator_id: string) => {
    try {
      await api('admin', 'assign', { learner_id, facilitator_id });
      setLearners((l) => l.map((x) => (x.id === learner_id ? { ...x, assigned_facilitator: facilitator_id || null } : x)));
    } catch (e) { toast((e as Error).message, 'warn'); }
  };

  if (!staff) return <Spinner />;
  const facs = staff.filter((s) => s.is_active);
  const shown = learners.filter((l) => (!onlyUnassigned || !l.assigned_facilitator) && (!lq || `${l.display_name ?? ''} ${l.phone_last4 ?? ''} ${districtByKey(l.district ?? '')?.ur ?? ''}`.includes(lq)));
  return (
    <div className="space-y-4">
      <PageTitle action={<Button size="sm" onClick={() => setOpen(true)}>➕ نیا عملہ</Button>}>👥 عملہ اور طالبات</PageTitle>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-right"><tr><th className="p-2">نام</th><th className="p-2">ای میل</th><th className="p-2">کردار</th><th className="p-2">طالبات</th><th className="p-2">حالت</th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-t border-black/5">
                <td className="p-2">{s.display_name ?? '—'} {s.id === me && <Badge>آپ</Badge>}</td>
                <td className="p-2"><span className="ltr">{s.email}</span></td>
                <td className="p-2">
                  <select disabled={s.id === me} className="rounded-xl border px-2 py-1" value={s.role} onChange={(e) => update(s.id, { role: e.target.value })}>
                    <option value="facilitator">فیسلیٹیٹر</option><option value="admin">ایڈمن</option><option value="learner">طالبہ (عملے سے ہٹائیں)</option>
                  </select>
                </td>
                <td className="p-2">{s.learners}</td>
                <td className="p-2">
                  <button disabled={s.id === me} className="min-h-10 rounded-xl px-2 hover:bg-gray-100 disabled:opacity-40" onClick={() => update(s.id, { is_active: !s.is_active })}>
                    {s.is_active ? '🟢 فعال — بند کریں' : '⚪ بند — فعال کریں'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg text-brand-900">طالبات کو فیسلیٹیٹر سے جوڑیں</h2>
        <div className="flex flex-wrap items-center gap-2">
          <input className={`${inputCls} max-w-xs`} placeholder="نام، آخری 4 ہندسے، ضلع" value={lq} onChange={(e) => setLq(e.target.value)} />
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={onlyUnassigned} onChange={(e) => setOnlyUnassigned(e.target.checked)} /> صرف بغیر فیسلیٹیٹر</label>
        </div>
        {shown.slice(0, 100).map((l) => (
          <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 py-1 text-sm last:border-0">
            <span>{l.display_name || 'بغیر نام'} {l.phone_last4 && <span className="ltr">…{l.phone_last4}</span>} · {districtByKey(l.district ?? '')?.ur ?? '—'} · {fmtDate(l.created_at)}</span>
            <select className="rounded-xl border px-2 py-1" value={l.assigned_facilitator ?? ''} onChange={(e) => assign(l.id, e.target.value)}>
              <option value="">— کوئی نہیں —</option>
              {facs.map((s) => <option key={s.id} value={s.id}>{s.display_name ?? s.email}</option>)}
            </select>
          </div>
        ))}
        {shown.length === 0 && <p className="text-ink/60">کوئی طالبہ نہیں</p>}
      </Card>

      <Sheet open={open} onClose={() => setOpen(false)} title="نیا عملہ">
        <div className="space-y-2">
          <Field label="نام"><input className={inputCls} value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} /></Field>
          <Field label="ای میل"><input className={`${inputCls} ltr`} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="عارضی پاس ورڈ" hint="کم از کم 10 حروف"><input className={`${inputCls} ltr`} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <Field label="کردار">
            <select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="facilitator">فیسلیٹیٹر</option><option value="admin">ایڈمن</option></select>
          </Field>
          <Field label="ضلع">
            <select className={inputCls} value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>
              <option value="">—</option>{DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.ur}</option>)}
            </select>
          </Field>
          <Button className="w-full" size="md" loading={busy} disabled={!f.email || f.password.length < 10} onClick={create}>بنائیں</Button>
        </div>
      </Sheet>
    </div>
  );
}
