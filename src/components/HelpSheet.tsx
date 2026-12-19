import { HeartHandshake, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { NCHD_HQ } from '../data/nchdOffices';
import { HELPLINES } from '../data/resources';
import { logEvent } from '../lib/learner';
import { supabase } from '../lib/supabase';
import { toast } from '../lib/toast';
import { useApp } from '../store/app';
import { FACILITATOR_PHONE, FACILITATOR_WHATSAPP, telHref, waHref } from './phone';
import { SpeakButton } from './SpeakButton';
import { Button, Card, Field, inputCls, Ltr, Sheet } from './ui';

const REASONS = ['داخلے میں مدد', 'پلان سمجھنا ہے', 'گھر والوں سے بات', 'فون / ایپ چلانے میں مشکل', 'کچھ اور'];

export function HelpContent({ onDone }: { onDone?: () => void }) {
  const { answers, mode, learnerId, learnerName } = useApp();
  const [form, setForm] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [name, setName] = useState(learnerName ?? '');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!supabase) return toast('ڈیمو موڈ: درخواست محفوظ نہیں ہو سکتی۔ نیچے دیے گئے نمبر پر فون کریں۔', 'warn');
    setBusy(true);
    const { error } = await supabase.from('help_requests').insert({
      learner_id: mode === 'learner' ? learnerId : null,
      display_name: name.trim() || null,
      contact_phone: phone.trim() || null,
      district: answers.district ?? null,
      reason,
    });
    setBusy(false);
    if (error) return toast('درخواست نہیں بھیجی جا سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔', 'warn');
    logEvent('help_requested', { reason });
    toast('آپ کی درخواست بھیج دی گئی۔ فیسلیٹیٹر جلد رابطہ کریں گی۔', 'ok');
    setForm(false);
    onDone?.();
  };

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2">
        آپ اکیلی نہیں ہیں۔ ہماری فیسلیٹیٹر آپ کی مدد کر سکتی ہیں۔
        <SpeakButton compact text="آپ اکیلی نہیں ہیں۔ ہماری فیسلیٹیٹر آپ کی مدد کر سکتی ہیں۔ آپ فون کر سکتی ہیں، واٹس ایپ کر سکتی ہیں، یا درخواست بھیج سکتی ہیں۔" />
      </p>
      {FACILITATOR_PHONE && (
        <div className="grid grid-cols-2 gap-2">
          <a href={telHref(FACILITATOR_PHONE)} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-brand-700 text-white">
            <Phone className="size-5" /> فون کریں
          </a>
          {FACILITATOR_WHATSAPP && (
            <a href={waHref(FACILITATOR_WHATSAPP, 'السلام علیکم، مجھے تعلیم برِج میں مدد چاہیے۔')} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-white">
              <MessageCircle className="size-5" /> واٹس ایپ
            </a>
          )}
        </div>
      )}

      {!form ? (
        <Button variant="secondary" className="w-full" icon={<HeartHandshake className="size-5" />} onClick={() => setForm(true)}>
          فیسلیٹیٹر مجھ سے رابطہ کرے
        </Button>
      ) : (
        <Card tone="brand" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} onClick={() => setReason(r)} className={`min-h-11 rounded-full px-3 ${reason === r ? 'bg-brand-700 text-white' : 'bg-white'}`}>{r}</button>
            ))}
          </div>
          <Field label="نام (اختیاری)">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </Field>
          <Field label="فون نمبر (اختیاری)" hint="صرف اس لیے کہ فیسلیٹیٹر آپ کو واپس فون کر سکیں۔ یہ کسی اور کو نہیں دکھایا جاتا۔">
            <input className={`${inputCls} ltr w-full text-left`} inputMode="tel" placeholder="03XX-XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={16} />
          </Field>
          <Button className="w-full" loading={busy} onClick={send}>درخواست بھیجیں</Button>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div>NCHD ہیڈ آفس (خواندگی پروگرام)</div>
            <div className="text-sm text-ink/60">{NCHD_HQ.hours_ur}</div>
          </div>
          <a href={telHref(NCHD_HQ.phone)} className="flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl bg-brand-50 px-3 text-brand-900">
            <Phone className="size-4" /> <Ltr>{NCHD_HQ.phone}</Ltr>
          </a>
        </div>
      </Card>

      <Card tone="rose">
        <div className="mb-2 flex items-center gap-2 text-rose-900"><ShieldCheck className="size-5" /> فوری خطرے یا تشدد کی صورت میں</div>
        <ul className="space-y-1">
          {HELPLINES.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-2">
              <span>{h.ur} <span className="text-sm text-ink/60">— {h.note_ur}</span></span>
              <a href={telHref(h.number)} className="min-h-11 shrink-0 rounded-xl bg-white px-3 leading-[2.75rem] text-rose-800"><Ltr>{h.number}</Ltr></a>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function HelpSheet() {
  const open = useApp((s) => s.helpOpen);
  const set = useApp((s) => s.set);
  return (
    <Sheet open={open} onClose={() => set({ helpOpen: false })} title="🤝 مدد لیں">
      <HelpContent onDone={() => set({ helpOpen: false })} />
    </Sheet>
  );
}

export const openHelp = () => useApp.getState().set({ helpOpen: true });
