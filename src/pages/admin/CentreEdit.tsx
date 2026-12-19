import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Empty, fmtDate, PageTitle, Spinner } from '../../components/ui';
import { api } from '../../lib/api';
import { clearCentreCache } from '../../lib/centres';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { useAuth } from '../../store/auth';
import { CentreForm, centreValid, type CentreDraft } from './CentreForm';

export default function CentreEdit() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const me = useAuth((s) => s.userId);
  const [c, setC] = useState<CentreDraft | null>(isNew ? { status: 'pending', source: 'manual', seats_status: 'unknown' } : null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [script, setScript] = useState('');

  useEffect(() => {
    if (isNew) return;
    void supabase!.from('centres').select('*').eq('id', id).maybeSingle().then(({ data }) => (data ? setC(data) : setMissing(true)));
  }, [id, isNew]);

  if (missing) return <Empty>مرکز نہیں ملا</Empty>;
  if (!c) return <Spinner />;

  const save = async (verify = false) => {
    setBusy(true);
    const row: Record<string, unknown> = { ...c, updated_at: new Date().toISOString() };
    if (verify) { row.last_verified = new Date().toISOString().slice(0, 10); row.verified_by = me; if (row.status === 'pending') row.status = 'active'; }
    delete row.created_at;
    const { data, error } = isNew
      ? await supabase!.from('centres').insert({ ...row, created_by: me }).select('id').single()
      : await supabase!.from('centres').update(row).eq('id', id).select('id').single();
    setBusy(false);
    if (error) return toast(error.message, 'warn');
    clearCentreCache();
    toast(verify ? 'محفوظ اور آج کی تاریخ سے تصدیق شدہ' : 'محفوظ ہو گیا', 'ok');
    if (isNew) nav(`/admin/centres/${encodeURIComponent(data.id)}`, { replace: true });
    else setC({ ...c, ...(row as CentreDraft) });
  };

  const getScript = async () => {
    try {
      const r = await api<{ scripts: { script_ur: string }[] }>('ai', 'dq', { ids: [id] });
      setScript(r.scripts[0]?.script_ur ?? '');
    } catch { toast('اسکرپٹ نہیں بن سکا', 'warn'); }
  };

  const remove = async () => {
    if (!confirm('مرکز مستقل حذف کریں؟ (بہتر ہے "چھپا" کر دیں تاکہ پرانے ریفرل کا ریکارڈ رہے)')) return;
    const { error } = await supabase!.from('centres').delete().eq('id', id);
    if (error) return toast(error.message, 'warn');
    clearCentreCache(); nav('/admin/centres');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageTitle sub={!isNew && <>آخری تصدیق: {c.last_verified ? fmtDate(c.last_verified) : 'کبھی نہیں'}</>}>
        {isNew ? '➕ نیا مرکز' : c.name_ur}
      </PageTitle>
      {!isNew && c.admin_notes && <p className="rounded-2xl bg-amber-50 p-3 text-sm">📝 {c.admin_notes}</p>}
      <Card><CentreForm value={c} onChange={setC} admin /></Card>
      <div className="flex flex-wrap gap-2">
        <Button size="md" disabled={!centreValid(c)} loading={busy} onClick={() => save(false)}>محفوظ کریں</Button>
        <Button size="md" variant="secondary" disabled={!centreValid(c)} loading={busy} onClick={() => save(true)}>✅ فون پر درست نکلا</Button>
        {!isNew && <Button size="md" variant="soft" onClick={getScript}>📞 فون پر کیا پوچھوں؟</Button>}
        {!isNew && <Button size="md" variant="ghost" onClick={remove}>حذف</Button>}
      </div>
      {script && <Card tone="brand"><p className="whitespace-pre-wrap">{script}</p></Card>}
    </div>
  );
}
