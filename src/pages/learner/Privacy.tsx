import { Download, EyeOff, Lock, ShieldCheck, SlidersHorizontal, Smartphone, Trash2 } from 'lucide-react';
import { More, Row, Screen } from '../../components/Screen';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Sheet } from '../../components/ui';
import { api } from '../../lib/api';
import { clearCentreCache } from '../../lib/centres';
import { clearQueue } from '../../lib/sync';
import { toast } from '../../lib/toast';
import { useApp } from '../../store/app';
import { useAuth } from '../../store/auth';

const ITEMS = [
  ['📚', 'آپ کی تعلیم، مقصد، وقت اور مشکلات', 'تاکہ آپ کا راستہ اور پلان بن سکے'],
  ['📍', 'آپ کا ضلع اور علاقہ (GPS نہیں)', 'تاکہ قریب کے مراکز دکھائے جا سکیں'],
  ['📞', 'فون نمبر (صرف رجسٹرڈ ہونے پر، چھپا کر)', 'تاکہ آپ کسی دوسرے فون سے بھی اپنا پلان کھول سکیں'],
  ['🏫', 'کن مراکز سے رابطہ کیا', 'تاکہ آپ اور فیسلیٹیٹر پیش رفت دیکھ سکیں'],
  ['🤖', 'AI سے پوچھے گئے سوالات (نام اور فون کے بغیر)', 'تاکہ غلط جوابات پکڑے اور درست کیے جا سکیں'],
];

const SPEECH = 'ہم صرف وہی معلومات رکھتے ہیں جو آپ کا تعلیمی راستہ بنانے اور آپ کو مرکز سے جوڑنے کے لیے ضروری ہیں۔ آپ کا فون نمبر کبھی عوامی طور پر نہیں دکھایا جاتا۔ آپ کی معلومات صرف آپ، آپ کی فیسلیٹیٹر اور ہماری منتظم ٹیم دیکھ سکتی ہے۔ آپ جب چاہیں اپنا سارا ڈیٹا ختم کر سکتی ہیں۔';

export default function Privacy() {
  const st = useApp();
  const { signOut } = useAuth();
  const nav = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const download = () => {
    const { answers, pathway, plan, referrals, consent } = useApp.getState();
    const blob = new Blob([JSON.stringify({ consent, answers, pathway, plan, referrals }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-taleembridge-data.json';
    a.click();
  };

  const wipe = async () => {
    setBusy(true);
    try {
      if (st.mode === 'learner') await api('account', 'delete', {});
      await signOut();
      clearQueue();
      clearCentreCache();
      sessionStorage.clear();
      useApp.getState().resetLearner('guest');
      toast('آپ کا سارا ڈیٹا ختم کر دیا گیا۔', 'ok');
      nav('/');
    } catch {
      toast('ابھی ڈیٹا ختم نہیں ہو سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔', 'warn');
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <Screen icon={Lock} title="میری معلومات" say={`${SPEECH} ${ITEMS.map(([, w, y]) => `${w}، ${y}`).join('۔ ')}`} audioKey="privacy" back>
      <div className="space-y-2">
        <Row icon={ShieldCheck}>صرف تعلیم کی مدد کے لیے</Row>
        <Row icon={EyeOff}>فون نمبر کسی کو نظر نہیں آتا</Row>
        <Row icon={Smartphone}>{st.mode === 'guest' ? 'مہمان: سب کچھ صرف اسی فون میں' : 'آپ کا پلان محفوظ سرور پر ہے'}</Row>
        <More title="ہم کیا رکھتے ہیں، اور کیوں؟">
          <p>{SPEECH}</p>
          {ITEMS.map(([e, what, why]) => (
            <div key={what} className="rounded-2xl bg-brand-50 p-3">
              <div>{e} {what}</div>
              <div className="text-base text-ink/60">کیوں؟ {why}</div>
            </div>
          ))}
          <p className="text-base">
            AI کی مدد کے لیے آپ کی بات (نام اور فون کے بغیر) ایک بیرونی AI سروس (Groq یا OpenAI) کو بھیجی جاتی ہے۔ آپ کی اجازت: AI {st.consent?.ai_processing ? '✅' : '❌'}، رابطہ {st.consent?.followup ? '✅' : '❌'}۔
          </p>
        </More>
      </div>
      <div className="grid gap-3">
        <Button variant="secondary" className="w-full" icon={<Download className="size-5" />} onClick={download}>ڈیٹا ڈاؤن لوڈ</Button>
        <Button variant="secondary" className="w-full" icon={<SlidersHorizontal className="size-5" />} onClick={() => nav('/consent')}>اجازتیں بدلیں</Button>
        <Button variant="danger" className="w-full" icon={<Trash2 className="size-5" />} onClick={() => setConfirm(true)}>میرا ڈیٹا ختم کریں</Button>
      </div>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="کیا آپ کو یقین ہے؟">
        <p className="mb-3">آپ کا راستہ، پلان، ریفرل اور اکاؤنٹ ہمیشہ کے لیے ختم ہو جائے گا۔ یہ واپس نہیں آ سکتا۔</p>
        <div className="grid gap-2">
          <Button variant="danger" loading={busy} onClick={wipe}>ہاں، سب ختم کر دیں</Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>نہیں، واپس جائیں</Button>
        </div>
      </Sheet>
    </Screen>
  );
}
