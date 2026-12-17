import { CircleCheck, Phone, ShieldAlert, UserCheck } from 'lucide-react';
import { Screen, Tile } from '../../components/Screen';
import { useNavigate } from 'react-router-dom';
import { openHelp } from '../../components/HelpSheet';
import { telHref } from '../../components/phone';
import { SpeakButton } from '../../components/SpeakButton';
import { Button, Card, Ltr, PageTitle } from '../../components/ui';
import { NCHD_HQ } from '../../data/nchdOffices';
import { useApp } from '../../store/app';

export function Age() {
  const nav = useNavigate();
  const set = useApp((s) => s.set);
  return (
    <Screen icon={UserCheck} title="آپ کی عمر 18 سال یا زیادہ ہے؟" say="کیا آپ کی عمر اٹھارہ سال یا اس سے زیادہ ہے؟ یہ ایپ ابھی صرف بالغ خواتین کے لیے ہے۔" back="/consent">
      <div className="grid grid-cols-2 gap-3">
        <Tile icon={CircleCheck} tone="green" label="ہاں" onClick={() => { set({ adult: true }); nav('/start'); }} />
        <Tile icon={ShieldAlert} tone="gold" label="نہیں / پتا نہیں" onClick={() => { set({ adult: false }); nav('/under18'); }} />
      </div>
    </Screen>
  );
}

/** Under-18 safeguarding flow: minimal data, no saving, human contact only (PRD §9). */
export function Under18() {
  const resetLearner = useApp((s) => s.resetLearner);
  const nav = useNavigate();
  const text = 'آپ کا شکریہ۔ آپ کی عمر کے لیے بہترین راستہ اسکول یا قریبی سرکاری تعلیمی پروگرام ہے۔ کسی بڑے، جیسے والدہ، استانی، یا ہماری فیسلیٹیٹر سے بات کریں۔ ہم آپ کی کوئی معلومات محفوظ نہیں کر رہے۔';
  return (
    <div className="space-y-4">
      <PageTitle>آپ کے لیے رہنمائی</PageTitle>
      <Card tone="brand" className="space-y-2">
        <p className="text-lg">{text}</p>
        <SpeakButton text={text} />
      </Card>
      <Card>
        <div className="mb-2">NCHD تعلیمی پروگرام (کمیونٹی اسکول اور تیز رفتار تعلیم) کے بارے میں معلومات:</div>
        <a href={telHref(NCHD_HQ.phone)} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-brand-700 text-white">
          <Phone className="size-5" /> NCHD کو فون کریں <Ltr>{NCHD_HQ.phone}</Ltr>
        </a>
      </Card>
      <Button variant="warm" className="w-full" onClick={openHelp}>فیسلیٹیٹر سے بات کریں</Button>
      <Button variant="ghost" className="w-full" onClick={() => { resetLearner('guest'); nav('/'); }}>واپس شروع پر</Button>
    </div>
  );
}
