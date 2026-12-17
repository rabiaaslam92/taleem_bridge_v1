import { Home as HomeIcon, Lock, MessageCircleQuestion, PlayCircle, RotateCcw, Save, TrendingUp, type LucideIcon } from 'lucide-react';
import { Screen, Tile, type Tone } from '../../components/Screen';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, LinkButton } from '../../components/ui';
import { startIntake } from '../../lib/learner';
import { isDemo } from '../../lib/supabase';
import { useApp } from '../../store/app';

const TILES: { to: string; icon: LucideIcon; ur: string; tone: Tone }[] = [
  { to: '/progress', icon: TrendingUp, ur: 'پیش رفت', tone: 'green' },
  { to: '/learn', icon: PlayCircle, ur: 'ابھی سیکھیں', tone: 'blue' },
  { to: '/ask', icon: MessageCircleQuestion, ur: 'سوال پوچھیں', tone: 'gold' },
  { to: '/privacy', icon: Lock, ur: 'میری معلومات', tone: 'violet' },
];

export default function Home() {
  const { pathway, plan, learnerName, mode, consent, set } = useApp();
  const nav = useNavigate();
  if (!consent) return <Navigate to="/consent" replace />;
  if (!pathway) {
    return (
      <div className="space-y-4 pt-4 text-center">
        <h1 className="text-2xl text-brand-900">خوش آمدید{learnerName ? `، ${learnerName}` : ''} 🌸</h1>
        <p>آئیے آپ کا تعلیمی راستہ بنائیں۔ اس میں صرف چند منٹ لگیں گے۔</p>
        <LinkButton to="/start" className="w-full">شروع کریں</LinkButton>
      </div>
    );
  }

  const restart = () => {
    set({ intakeId: null, answers: {}, pathway: null, plan: null, storySummary: null });
    startIntake('tap');
    nav('/start');
  };

  const step = (plan?.weekly_step_ur ?? pathway.output.next_step_ur).replace(/^اس ہفتے:\s*/, '');
  return (
    <Screen icon={HomeIcon} title={`السلام علیکم${learnerName ? `، ${learnerName}` : ''}`} say={`اس ہفتے آپ کا قدم: ${step}`}>
      <div className="rounded-3xl border-2 border-brand-700 bg-white p-4 text-center">
        <div className="text-sm text-brand-800">اس ہفتے</div>
        <p className="text-lg">{step}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {TILES.map((t) => <Tile key={t.to} to={t.to} icon={t.icon} tone={t.tone} label={t.ur} />)}
      </div>
      {mode === 'guest' && !isDemo && (
        <LinkButton to="/register?save=1" variant="secondary" className="w-full" icon={<Save className="size-5" />}>پلان محفوظ کریں</LinkButton>
      )}
      <Button variant="ghost" className="w-full" onClick={restart} icon={<RotateCcw className="size-5" />}>نیا راستہ بنائیں</Button>
    </Screen>
  );
}
