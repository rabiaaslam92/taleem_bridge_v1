/* Learner login / register: phone number + 4-digit PIN (free, no SMS). */
import { KeyRound, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { openHelp } from '../../components/HelpSheet';
import { SpeakButton } from '../../components/SpeakButton';
import { Button, Card, Field, inputCls, PageTitle, Toggle } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { hydrateLearner, migrateGuestTo } from '../../lib/learner';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../store/app';
import { useAuth } from '../../store/auth';

const phoneOk = (p: string) => /^(\+?92|0)?3\d{2}-?\d{7}$/.test(p.replace(/\s/g, ''));

function PinInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Field label={label}>
      <input
        className={`${inputCls} ltr w-full text-center text-3xl tracking-[0.6em]`}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
        placeholder="••••"
      />
    </Field>
  );
}

async function applySession(s: { access_token: string; refresh_token: string }) {
  await supabase!.auth.setSession(s);
  const a = useAuth.getState();
  const { data } = await supabase!.auth.getUser();
  useAuth.setState({ userId: data.user?.id ?? null });
  await a.refreshProfile();
  return data.user?.id ?? null;
}

function errText(e: unknown): string {
  if (!(e instanceof ApiError)) return 'کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔';
  switch (e.code) {
    case 'bad_phone': return 'فون نمبر درست نہیں۔ 03 سے شروع ہونے والا 11 ہندسوں کا نمبر لکھیں۔';
    case 'bad_pin': return `فون نمبر یا PIN غلط ہے۔${e.body.remaining !== undefined ? ` (${e.body.remaining} کوششیں باقی)` : ''}`;
    case 'locked': return `بہت زیادہ غلط کوششیں۔ ${e.body.minutes ?? 15} منٹ بعد دوبارہ کوشش کریں، یا فیسلیٹیٹر سے PIN بدلوائیں۔`;
    case 'exists': return 'یہ نمبر پہلے سے رجسٹرڈ ہے۔ "داخل ہوں" سے کھولیں۔';
    case 'bad_pin_format': return 'PIN چار ہندسوں کا ہو، اور آسان نہ ہو (جیسے 1234 یا 0000 نہیں)۔';
    case 'not_configured': return 'یہ سہولت ابھی دستیاب نہیں۔ مہمان کے طور پر جاری رکھیں۔';
    case 'network': return 'انٹرنیٹ نہیں ہے۔ مہمان کے طور پر جاری رکھیں، بعد میں محفوظ کر لیں۔';
    default: return 'کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔';
  }
}

export function Login() {
  const nav = useNavigate();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setErr('');
    setBusy(true);
    try {
      const r = await api<{ session: { access_token: string; refresh_token: string } }>('auth', 'login', { phone, pin });
      const id = await applySession(r.session);
      if (!id) throw new Error('no user');
      const hasPathway = await hydrateLearner(id, 'learner');
      nav(hasPathway ? '/home' : useApp.getState().consent ? '/start' : '/consent');
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle sub="اپنا محفوظ پلان کسی بھی فون پر کھولیں">📱 داخل ہوں</PageTitle>
      <SpeakButton text="اپنا فون نمبر اور چار ہندسوں والا خفیہ PIN لکھیں۔" />
      <Card className="space-y-3">
        <Field label="فون نمبر">
          <input className={`${inputCls} ltr w-full text-left text-xl`} inputMode="tel" autoComplete="tel" placeholder="03XX-XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={16} />
        </Field>
        <PinInput label="PIN (4 ہندسے)" value={pin} onChange={setPin} />
        {err && <p className="rounded-2xl bg-rose-50 p-2 text-rose-800" role="alert">{err}</p>}
        <Button className="w-full" loading={busy} disabled={!phoneOk(phone) || pin.length !== 4} onClick={go} icon={<KeyRound className="size-5" />}>داخل ہوں</Button>
      </Card>
      <div className="grid gap-2 text-center">
        <Link to="/register" className="min-h-11 underline">نیا اکاؤنٹ بنائیں</Link>
        <button onClick={openHelp} className="min-h-11 underline">PIN بھول گئی؟ فیسلیٹیٹر سے بدلوائیں</button>
      </div>
    </div>
  );
}

export function Register() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const save = sp.get('save') === '1';
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [name, setName] = useState('');
  const [keepPhone, setKeepPhone] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setErr('');
    if (pin !== pin2) return setErr('دونوں PIN ایک جیسے نہیں ہیں۔');
    setBusy(true);
    try {
      const { answers } = useApp.getState();
      const r = await api<{ session: { access_token: string; refresh_token: string }; learner_id: string }>('auth', 'register', {
        phone, pin, display_name: name.trim(), consent_contact_phone: keepPhone, province: answers.province, district: answers.district,
      });
      const keep = save || !!useApp.getState().consent;
      // Claim this phone's guest data for the new account BEFORE the session starts, otherwise the
      // "signed-in learner → load from server" effect in App.tsx runs first and wipes the guest plan.
      if (keep) useApp.getState().set({ mode: 'learner', learnerId: r.learner_id, learnerName: name.trim() || null });
      await applySession(r.session);
      if (keep) {
        // keep everything the guest already did on this phone
        migrateGuestTo(r.learner_id, name.trim() || null);
        nav(useApp.getState().pathway ? '/home' : '/start');
      } else {
        useApp.getState().resetLearner('learner', r.learner_id, name.trim() || null);
        nav('/consent');
      }
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle sub={save ? 'آپ کا پلان آن لائن محفوظ ہو جائے گا' : 'فون نمبر اور PIN سے اکاؤنٹ بنائیں — SMS کی ضرورت نہیں'}>🔐 اکاؤنٹ بنائیں</PageTitle>
      <Card className="space-y-3">
        <Field label="فون نمبر" hint="آپ کا نمبر چھپا کر محفوظ ہوتا ہے، کسی کو نظر نہیں آتا۔">
          <input className={`${inputCls} ltr w-full text-left text-xl`} inputMode="tel" placeholder="03XX-XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={16} />
        </Field>
        <PinInput label="اپنا PIN چنیں (4 ہندسے)" value={pin} onChange={setPin} />
        <PinInput label="PIN دوبارہ لکھیں" value={pin2} onChange={setPin2} />
        <p className="text-sm text-ink/60">🔒 PIN یاد رکھیں اور کسی کو نہ بتائیں۔ بھول جائیں تو فیسلیٹیٹر بدل سکتی ہیں۔</p>
        <Field label="آپ کا نام (اختیاری — صرف پہلا نام یا کوئی بھی نام)">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
        </Field>
        <Toggle checked={keepPhone} onChange={setKeepPhone} label="فیسلیٹیٹر اسی نمبر پر مجھ سے رابطہ کر سکتی ہیں" sub="اختیاری۔ بند رکھیں تو نمبر صرف چھپا ہوا رہے گا۔" />
        {err && <p className="rounded-2xl bg-rose-50 p-2 text-rose-800" role="alert">{err}</p>}
        <Button className="w-full" loading={busy} disabled={!phoneOk(phone) || pin.length !== 4 || pin2.length !== 4} onClick={go} icon={<Phone className="size-5" />}>اکاؤنٹ بنائیں</Button>
      </Card>
      <Link to="/login" className="block text-center underline">پہلے سے اکاؤنٹ ہے؟ داخل ہوں</Link>
    </div>
  );
}
