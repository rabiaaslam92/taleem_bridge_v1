/* FAQ editor — the AI's grounded answers come only from this + rules + centres. */
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, Field, inputCls, PageTitle, Sheet, Spinner } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';

interface Row { id?: string; q_ur: string; a_ur: string; tags: string[]; active: boolean }

export default function Faq() {
  const [sp, setSp] = useSearchParams();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [edit, setEdit] = useState<Row | null>(null);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase!.from('faq').select('*').order('updated_at', { ascending: false });
    setRows((data ?? []) as Row[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  // "create FAQ from unanswered question" deep link
  useEffect(() => {
    const nq = sp.get('q');
    if (nq) { setEdit({ q_ur: nq, a_ur: '', tags: [], active: true }); setSp({}, { replace: true }); }
  }, [sp, setSp]);

  const save = async () => {
    if (!edit) return;
    const row = { ...edit, updated_at: new Date().toISOString() };
    const { error } = edit.id ? await supabase!.from('faq').update(row).eq('id', edit.id) : await supabase!.from('faq').insert(row);
    if (error) return toast(error.message, 'warn');
    toast('محفوظ ہو گیا', 'ok'); setEdit(null); void load();
  };
  const del = async (id: string) => {
    if (!confirm('یہ سوال حذف کریں؟')) return;
    await supabase!.from('faq').delete().eq('id', id); void load();
  };

  if (!rows) return <Spinner />;
  const list = rows.filter((r) => !q || `${r.q_ur} ${r.a_ur} ${r.tags.join(' ')}`.includes(q));
  return (
    <div className="space-y-3">
      <PageTitle sub="جواب صرف تصدیق شدہ حقائق پر — AI انہی سے جواب دیتا ہے" action={<Button size="sm" onClick={() => setEdit({ q_ur: '', a_ur: '', tags: [], active: true })}>➕ نیا سوال</Button>}>❓ عام سوالات</PageTitle>
      <input className={inputCls} placeholder="تلاش" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.map((r) => (
        <Card key={r.id} className="space-y-1">
          <div className="flex justify-between gap-2">
            <strong className="text-brand-900">{r.q_ur}</strong>
            <span className="flex shrink-0 gap-1">
              {!r.active && <Badge tone="grey">بند</Badge>}
              <button className="min-h-10 rounded-xl px-2 hover:bg-gray-100" onClick={() => setEdit(r)}>✏️</button>
              <button className="min-h-10 rounded-xl px-2 hover:bg-rose-50" onClick={() => del(r.id!)}>🗑</button>
            </span>
          </div>
          <p className="text-sm">{r.a_ur}</p>
          <div className="flex flex-wrap gap-1">{r.tags.map((t) => <Badge key={t} tone="grey">{t}</Badge>)}</div>
        </Card>
      ))}
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'سوال میں ترمیم' : 'نیا سوال'}>
        {edit && (
          <div className="space-y-2">
            <Field label="سوال"><input className={inputCls} value={edit.q_ur} onChange={(e) => setEdit({ ...edit, q_ur: e.target.value })} /></Field>
            <Field label="جواب" hint="سادہ اردو، چھوٹے جملے۔ کوئی فیس/تاریخ صرف اگر تصدیق شدہ ہو۔"><textarea className={`${inputCls} min-h-32`} value={edit.a_ur} onChange={(e) => setEdit({ ...edit, a_ur: e.target.value })} /></Field>
            <Field label="ٹیگ (کاما سے الگ)"><input className={inputCls} value={edit.tags.join('، ')} onChange={(e) => setEdit({ ...edit, tags: e.target.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean) })} /></Field>
            <label className="flex items-center gap-2"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> فعال</label>
            <Button className="w-full" size="md" disabled={!edit.q_ur.trim() || !edit.a_ur.trim()} onClick={save}>محفوظ کریں</Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
