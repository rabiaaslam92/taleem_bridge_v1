import { Check, Lock, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { More, Row, Screen } from '../../components/Screen';
import { Button, Toggle } from '../../components/ui';
import { saveConsent } from '../../lib/learner';
import { useApp } from '../../store/app';

const TXT = {
  data: 'ہم آپ کی بتائی ہوئی باتیں صرف آپ کا تعلیمی راستہ بنانے اور آپ کو مرکز سے جوڑنے کے لیے استعمال کریں گے۔ مہمان کے طور پر سب کچھ صرف اسی فون میں رہتا ہے۔ آپ کا فون نمبر کبھی کسی کو عوامی طور پر نہیں دکھایا جاتا۔ آپ جب چاہیں اپنا ڈیٹا ختم کر سکتی ہیں۔',
  ai: 'کمپیوٹر (AI) آپ کی آواز سمجھنے اور آسان اردو میں وضاحت لکھنے میں مدد کرتا ہے۔ اس کے لیے آپ کی بات، نام اور فون نمبر کے بغیر، ایک بیرونی سروس کو بھیجی جاتی ہے۔ راستہ طے شدہ قواعد سے بنتا ہے، AI سے نہیں۔ معاون AI کی لکھی بات دیکھ کر بدل سکتی ہیں۔ اگر آپ "نہیں" کہیں تو بھی ایپ چلے گی، بس آواز والی سہولت بند رہے گی۔',
  ref: 'اگر آپ چاہیں تو ہم آپ کو کسی مرکز سے جوڑیں گے، اور صرف آپ کی اجازت سے بعد میں حال پوچھیں گے کہ داخلہ ہوا یا نہیں۔',
};

export default function Consent() {
  const nav = useNavigate();
  const prev = useApp((s) => s.consent);
  const [ai, setAi] = useState(prev?.ai_processing ?? true);
  const [ref, setRef] = useState(prev?.referral ?? true);

  const yes = () => {
    saveConsent({ data_use: true, ai_processing: ai, referral: ref, followup: ref });
    nav(useApp.getState().adult ? '/start' : '/age');
  };

  return (
    <Screen icon={ShieldCheck} title="معلومات کی اجازت؟" say={`${TXT.data} ${TXT.ai} ${TXT.ref}`} audioKey="consent-data" back="/">
      <div className="space-y-2">
        <Row icon={Lock}>معلومات صرف تعلیم کی مدد کے لیے</Row>
        <Row icon={Trash2}>آپ کبھی بھی مٹا سکتی ہیں</Row>
        <Row icon={Sparkles}>کمپیوٹر مدد کرے گا، فیصلہ نہیں</Row>
        <More>
          <p>{TXT.data}</p>
          <p>{TXT.ai}</p>
          <Toggle checked={ai} onChange={setAi} label="کمپیوٹر (AI) کی مدد لیں" sub="اختیاری" />
          <p>{TXT.ref}</p>
          <Toggle checked={ref} onChange={setRef} label="مرکز سے جوڑیں" sub="اختیاری" />
        </More>
      </div>
      <div className="grid gap-3">
        <Button className="w-full text-xl" onClick={yes} icon={<Check className="size-6" />}>ہاں، اجازت ہے</Button>
        <Button variant="secondary" className="w-full" onClick={() => nav('/')} icon={<X className="size-5" />}>نہیں</Button>
      </div>
    </Screen>
  );
}
