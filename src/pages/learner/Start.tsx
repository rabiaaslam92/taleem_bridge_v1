import { Images, Keyboard, MessageCircleQuestion, Mic } from 'lucide-react';
import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Screen, Tile } from '../../components/Screen';
import { startIntake } from '../../lib/learner';
import { canRecord } from '../../lib/recorder';
import { useApp } from '../../store/app';

const TEXT =
  'آپ کس طرح بتانا چاہیں گی؟ بول کر: ایک ہی بار اپنے بارے میں بتائیں، باقی ہم خود بھر دیں گے۔ تصویریں چن کر: ایک ایک آسان سوال، بڑی تصویروں کے ساتھ۔ لکھ کر: اپنی بات لکھ دیں۔';

export default function Start() {
  const nav = useNavigate();
  const { consent, adult, set } = useApp();
  useEffect(() => { set({ storySummary: null }); }, [set]);
  if (!consent?.data_use) return <Navigate to="/consent" replace />;
  if (adult === false) return <Navigate to="/under18" replace />;
  if (adult == null) return <Navigate to="/age" replace />;

  const aiOk = consent.ai_processing;
  const voice = aiOk && canRecord();

  return (
    <Screen icon={MessageCircleQuestion} title="کیسے بتائیں گی؟" say={TEXT} audioKey="start" back="/consent">
      <div className="grid grid-cols-2 gap-3">
        {voice && (
          <Tile wide icon={Mic} tone="green" label="بول کر بتائیں" sub="ایک بار بولیں، باقی ہم بھر دیں گے" onClick={() => { startIntake('voice_free'); nav('/speak'); }} />
        )}
        <Tile icon={Images} tone="blue" label="تصویریں چنیں" onClick={() => { startIntake('tap'); nav('/intake/last_grade'); }} />
        {aiOk && (
          <Tile icon={Keyboard} tone="gold" label="لکھ کر" onClick={() => { startIntake('voice_free'); nav('/speak?type=1'); }} />
        )}
      </div>
    </Screen>
  );
}
