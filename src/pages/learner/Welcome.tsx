import { HeartHandshake, Play, RotateCcw } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { openHelp } from '../../components/HelpSheet';
import { Logo } from '../../components/Logo';
import { SpeakButton } from '../../components/SpeakButton';
import { Button } from '../../components/ui';
import { isDemo } from '../../lib/supabase';
import { useApp } from '../../store/app';

const INTRO =
  'السلام علیکم! تعلیم برج میں خوش آمدید۔ یہاں آپ اپنی پڑھائی کا آسان اور سچا راستہ جان سکتی ہیں، اپنے قریب تعلیمی مراکز دیکھ سکتی ہیں، اور ایک سال کا پلان بنا سکتی ہیں۔ یہ بالکل مفت ہے۔ آپ بول کر بھی بتا سکتی ہیں، اور کسی بھی وقت مدد لے سکتی ہیں۔ مہمان کے طور پر آپ کی معلومات صرف اسی فون میں رہتی ہیں۔';

export default function Welcome() {
  const { mode, pathway, resetLearner, consent } = useApp();
  const nav = useNavigate();
  if (mode === 'learner' || mode === 'assisted') return <Navigate to="/home" replace />;

  const startGuest = () => {
    resetLearner('guest');
    nav('/consent');
  };
  const resume = !!(pathway && consent);

  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-5 pt-4 text-center">
      <div className="max-w-full rounded-[2rem] bg-white px-5 py-4 shadow-sm">
        <Logo size="lg" tagline />
      </div>
      <h1 className="text-[2rem] leading-[2.2] text-brand-900">تعلیم دوبارہ شروع کریں</h1>
      <SpeakButton text={INTRO} audioKey="welcome" pill />

      <div className="grid w-full gap-3">
        {resume ? (
          <>
            <Button className="w-full text-xl" onClick={() => nav('/home')} icon={<Play className="size-6" />}>جاری رکھیں</Button>
            <Button variant="secondary" className="w-full" onClick={startGuest} icon={<RotateCcw className="size-5" />}>نئے سرے سے</Button>
          </>
        ) : (
          <Button className="w-full text-xl" onClick={startGuest} icon={<Play className="size-6" />}>شروع کریں</Button>
        )}
        <Button variant="secondary" className="w-full" onClick={openHelp} icon={<HeartHandshake className="size-5" />}>مدد چاہیے</Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-5 text-sm text-ink/60">
        {!isDemo && <Link to="/login" className="min-h-11 content-center underline">فون نمبر سے داخل ہوں</Link>}
        <Link to="/staff/login" className="min-h-11 content-center underline">عملہ</Link>
        <Link to="/privacy" className="min-h-11 content-center underline">رازداری</Link>
      </div>
    </div>
  );
}
