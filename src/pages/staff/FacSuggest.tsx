import { useState } from 'react';
import { Button, Card, PageTitle } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { useAuth } from '../../store/auth';
import { CentreForm, centreValid, type CentreDraft } from '../admin/CentreForm';

/** Facilitator proposes a centre → admin verification queue (status pending, invisible to learners). */
export default function FacSuggest() {
  const me = useAuth((s) => s.userId);
  const [c, setC] = useState<CentreDraft>({ seats_status: 'unknown' });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const { error } = await supabase!.from('centres').insert({ ...c, status: 'pending', source: 'facilitator', created_by: me });
    setBusy(false);
    if (error) return toast(`محفوظ نہیں ہوا: ${error.message}`, 'warn');
    toast('شکریہ! ایڈمن تصدیق کے بعد یہ مرکز فہرست میں آئے گا۔', 'ok');
    setC({ seats_status: 'unknown' });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="آپ کے علاقے میں کوئی ایسا مرکز جو ابھی فہرست میں نہیں۔ ایڈمن فون پر تصدیق کے بعد اسے فعال کرے گا۔ صرف وہ معلومات لکھیں جو آپ نے خود دیکھی/سنی ہوں۔">🏫 نیا مرکز شامل کریں</PageTitle>
      <Card><CentreForm value={c} onChange={setC} /></Card>
      <Button size="md" disabled={!centreValid(c)} loading={busy} onClick={save}>تصدیق کے لیے بھیجیں</Button>
    </div>
  );
}
