import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaPicker } from '../../components/AreaPicker';
import { SpeakButton } from '../../components/SpeakButton';
import { Button, Card, Field, inputCls, PageTitle, Toggle } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { saveConsent, startIntake } from '../../lib/learner';
import { toast } from '../../lib/toast';
import { useApp } from '../../store/app';

const CONSENT_SPEECH =
  'ہم آپ کی معلومات صرف آپ کا تعلیمی راستہ بنانے اور مرکز سے جوڑنے کے لیے رکھیں گے۔ آپ کا فون نمبر کسی کو نظر نہیں آئے گا۔ کمپیوٹر آسان اردو میں وضاحت لکھنے میں مدد کرتا ہے، اور میں اسے دیکھ کر بدل سکتی ہوں۔ آپ جب چاہیں اپنا ڈیٹا ختم کروا سکتی ہیں۔ کیا آپ راضی ہیں؟';

/** Facilitator-assisted registration + assisted intake on a shared device (PRD §5.1, §5.8). */
export default function FacNewLearner() {
  const nav = useNavigate();
  const [hasPhone, setHasPhone] = useState(true);
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [area, setArea] = useState<{ province?: string; district?: string; area_text?: string }>({});
  const [c, setC] = useState({ data_use: false, ai_processing: true, referral: true, adult: false, keepPhone: false });
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    try {
      const r = await api<{ learner_id: string }>('auth', 'register', {
        no_phone: !hasPhone, phone, pin, display_name: name.trim(), province: area.province, district: area.district, consent_contact_phone: c.keepPhone,
      });
      const st = useApp.getState();
      st.resetLearner('assisted', r.learner_id, name.trim() || null);
      st.set({ adult: true });
      st.setAnswers(area);
      saveConsent({ data_use: true, ai_processing: c.ai_processing, referral: c.referral, followup: c.referral });
      startIntake('tap');
      toast('طالبہ رجسٹر ہو گئی۔ اب انٹیک شروع کریں۔', 'ok');
      nav('/start');
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      toast(code === 'exists' ? 'یہ نمبر پہلے سے رجسٹرڈ ہے — "موجودہ طالبہ کو جوڑیں" استعمال کریں' : code === 'bad_pin_format' ? 'PIN چار ہندسوں کا اور مشکل ہو' : code === 'bad_phone' ? 'فون نمبر درست نہیں' : 'رجسٹریشن نہیں ہو سکی', 'warn', 6000);
    } finally {
      setBusy(false);
    }
  };

  const ok = c.data_use && c.adult && (!hasPhone || (/^\d{4}$/.test(pin) && phone.replace(/\D/g, '').length >= 10));

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <PageTitle sub="طالبہ کے ساتھ بیٹھ کر — ہر سوال اختیاری ہے">➕ نئی طالبہ (مدد کے ساتھ)</PageTitle>
      <Card className="space-y-3">
        <Toggle checked={hasPhone} onChange={setHasPhone} label="طالبہ کا اپنا فون نمبر ہے" sub="نہ ہو تو آپ اس کا پلان سنبھالیں گی" />
        {hasPhone && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="فون نمبر"><input className={`${inputCls} ltr text-left`} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="03XX-XXXXXXX" /></Field>
            <Field label="PIN (طالبہ خود چنے)"><input className={`${inputCls} ltr text-center`} type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} /></Field>
          </div>
        )}
        <Field label="نام (اختیاری)"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></Field>
        <AreaPicker compact province={area.province} district={area.district} onChange={setArea} />
      </Card>
      <Card tone="brand" className="space-y-2">
        <div className="flex items-center justify-between"><span>اجازت — طالبہ کو پڑھ کر سنائیں</span><SpeakButton compact text={CONSENT_SPEECH} /></div>
        <p className="text-sm">{CONSENT_SPEECH}</p>
        <Toggle checked={c.adult} onChange={(v) => setC({ ...c, adult: v })} label="طالبہ کی عمر 18 سال یا زیادہ ہے" />
        <Toggle checked={c.data_use} onChange={(v) => setC({ ...c, data_use: v })} label="معلومات رکھنے کی اجازت (ضروری)" />
        <Toggle checked={c.ai_processing} onChange={(v) => setC({ ...c, ai_processing: v })} label="AI کی مدد (آواز / وضاحت)" />
        <Toggle checked={c.referral} onChange={(v) => setC({ ...c, referral: v })} label="مرکز سے جوڑنا اور بعد میں حال پوچھنا" />
        {hasPhone && <Toggle checked={c.keepPhone} onChange={(v) => setC({ ...c, keepPhone: v })} label="اسی نمبر پر فالو اپ کی اجازت" />}
      </Card>
      {!c.adult && <p className="text-sm text-rose-800">18 سال سے کم عمر طالبات رجسٹر نہیں ہوتیں — انہیں ویڈیو اسباق دکھائیں، اور اسکول / NCHD پروگرام کی رہنمائی دیں۔</p>}
      <Button className="w-full" size="md" disabled={!ok} loading={busy} onClick={go}>رجسٹر کریں اور انٹیک شروع کریں</Button>
    </div>
  );
}
