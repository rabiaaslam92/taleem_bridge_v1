import { Copy, MessageCircle, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { telHref, toIntl, waHref } from '../../components/phone';
import { SpeakButton } from '../../components/SpeakButton';
import { StatusStepper } from '../../components/StatusStepper';
import { Card, inputCls, Ltr, PageTitle, Spinner, Toggle } from '../../components/ui';
import { draftMessage, updateReferral } from '../../lib/learner';
import { toast } from '../../lib/toast';
import { useApp } from '../../store/app';

export default function Referral() {
  const { id = '' } = useParams();
  const r = useApp((s) => s.referrals.find((x) => x.id === id));
  const [msg, setMsg] = useState(r?.message ?? '');
  const [busy, setBusy] = useState(!r?.message);

  useEffect(() => {
    if (!r || r.message) return;
    let live = true;
    draftMessage(r).then((m) => {
      if (!live) return;
      setMsg(m);
      setBusy(false);
      updateReferral(r.id, { message: m });
    });
    return () => { live = false; };
  }, [r?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return <Navigate to="/progress" replace />;
  const wa = toIntl(r.centre_phone);

  const copy = async () => {
    try { await navigator.clipboard.writeText(msg); toast('پیغام کاپی ہو گیا', 'ok'); } catch { toast('کاپی نہیں ہو سکا', 'warn'); }
  };

  return (
    <div className="space-y-3">
      <PageTitle sub={r.centre_name}>📝 آپ کا ریفرل</PageTitle>
      <Card tone="brand" className="text-center">
        <div className="text-base text-ink/70">حوالہ نمبر (مرکز کو بتائیں)</div>
        <div className="text-3xl tracking-wider text-brand-900"><Ltr>{r.code}</Ltr></div>
      </Card>

      <Card className="space-y-2">
        <div className="text-lg text-brand-900">✉️ مرکز کو بھیجنے کے لیے پیغام</div>
        <p className="text-sm text-ink/60">آپ اسے اپنی مرضی سے بدل سکتی ہیں۔ پیغام آپ خود بھیجیں گی۔</p>
        {busy ? <Spinner label="پیغام تیار ہو رہا ہے…" /> : (
          <textarea className={`${inputCls} min-h-36`} value={msg} onChange={(e) => setMsg(e.target.value)} onBlur={() => updateReferral(r.id, { message: msg })} maxLength={600} />
        )}
        <div className="flex flex-wrap gap-2">
          <SpeakButton compact text={msg} />
          <a href={waHref(wa, msg)} target="_blank" rel="noreferrer" onClick={() => r.status === 'requested' && updateReferral(r.id, { status: 'contacted' })} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-emerald-600 px-4 text-white">
            <MessageCircle className="size-5" /> واٹس ایپ پر بھیجیں
          </a>
          <button onClick={copy} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-brand-50 px-4"><Copy className="size-5" /> کاپی</button>
          {r.centre_phone && (
            <a href={telHref(r.centre_phone)} onClick={() => r.status === 'requested' && updateReferral(r.id, { status: 'contacted' })} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-brand-700 px-4 text-white">
              <Phone className="size-5" /> فون کریں
            </a>
          )}
        </div>
        {!wa && <p className="text-sm text-ink/60">اس مرکز کا واٹس ایپ نمبر معلوم نہیں — واٹس ایپ کھلنے پر رابطہ خود چنیں، یا فون کریں۔</p>}
      </Card>

      <Card className="space-y-2">
        <div className="text-lg text-brand-900">اب تک کیا ہوا؟</div>
        <StatusStepper status={r.status} onChange={(s) => { updateReferral(r.id, { status: s }); if (s === 'enrolled') toast('مبارک ہو! 🎉 یہ بہت بڑا قدم ہے۔', 'ok', 6000); }} />
      </Card>

      <Toggle
        checked={r.consent_followup}
        onChange={(v) => updateReferral(r.id, { consent_followup: v })}
        label="فیسلیٹیٹر بعد میں میرا حال پوچھ سکتی ہیں"
        sub="صرف آپ کی اجازت سے۔ آپ جب چاہیں بند کر سکتی ہیں۔"
      />
      <Link to="/progress" className="block text-center underline">میری پیش رفت</Link>
    </div>
  );
}
