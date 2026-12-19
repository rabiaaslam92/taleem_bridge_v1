import { CircleCheck, Phone, PlayCircle, Sprout, UserCheck } from 'lucide-react';
import { Screen, Tile } from '../../components/Screen';
import { useNavigate } from 'react-router-dom';
import { telHref } from '../../components/phone';
import { Button, Card, Ltr } from '../../components/ui';
import { NCHD_HQ } from '../../data/nchdOffices';
import { useApp } from '../../store/app';

export function Age() {
  const nav = useNavigate();
  const set = useApp((s) => s.set);
  return (
    <Screen icon={UserCheck} title="آپ کی عمر 18 سال یا زیادہ ہے؟" say="کیا آپ کی عمر اٹھارہ سال یا اس سے زیادہ ہے؟ اگر نہیں، تب بھی آپ مفت ویڈیو سبق دیکھ سکتی ہیں۔" back="/consent">
      <div className="grid grid-cols-2 gap-3">
        <Tile icon={CircleCheck} tone="green" label="ہاں" onClick={() => { set({ adult: true }); nav('/start'); }} />
        <Tile icon={Sprout} tone="gold" label="نہیں / پتا نہیں" onClick={() => { set({ adult: false }); nav('/under18'); }} />
      </div>
    </Screen>
  );
}

/** Under 18: free videos stay open as a guest; no plan, no account, nothing recorded (PRD §9). */
export function Under18() {
  const resetLearner = useApp((s) => s.resetLearner);
  const nav = useNavigate();
  return (
    <Screen
      icon={PlayCircle}
      title="آپ بھی سیکھ سکتی ہیں"
      say="آپ ابھی مفت ویڈیو سبق دیکھ سکتی ہیں۔ اردو پڑھنا لکھنا اور حساب۔ اسکول میں داخلے کے لیے اپنی امی، استانی یا کسی بڑے سے بات کریں، یا ان کے ساتھ مل کر NCHD کو فون کریں۔"
    >
      <Tile wide icon={PlayCircle} tone="green" label="ویڈیو سبق دیکھیں" sub="مفت: اردو اور حساب" to="/learn" />
      <Card className="space-y-2 text-center">
        <p>🏫 اسکول جانا ہے؟ کسی بڑے کے ساتھ مل کر پوچھیں</p>
        <a href={telHref(NCHD_HQ.phone)} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-brand-200 text-brand-900">
          <Phone className="size-5" /> <Ltr>{NCHD_HQ.phone}</Ltr>
        </a>
      </Card>
      <Button variant="ghost" className="w-full" onClick={() => { resetLearner('guest'); nav('/'); }}>واپس شروع پر</Button>
    </Screen>
  );
}
