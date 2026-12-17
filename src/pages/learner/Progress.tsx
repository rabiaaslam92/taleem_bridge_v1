import { Link } from 'react-router-dom';
import { StatusStepper } from '../../components/StatusStepper';
import { Card, Empty, fmtDate, LinkButton, Ltr, PageTitle } from '../../components/ui';
import { updateReferral } from '../../lib/learner';
import { useApp } from '../../store/app';

export default function Progress() {
  const { referrals, plan } = useApp();
  const all = plan?.quarters.flatMap((q) => q.milestones) ?? [];
  const done = all.filter((m) => plan?.progress[m.id]).length;

  return (
    <div className="space-y-3">
      <PageTitle>📈 میری پیش رفت</PageTitle>
      {plan && (
        <Link to="/plan" className="block">
          <Card tone="brand" className="flex items-center justify-between">
            <span>📅 پلان کے قدم مکمل</span>
            <span className="text-2xl"><Ltr>{done}/{all.length}</Ltr></span>
          </Card>
        </Link>
      )}
      <h2 className="text-xl text-brand-900">مراکز سے رابطے</h2>
      {referrals.length === 0 && (
        <Empty emoji="🏫">
          ابھی آپ نے کسی مرکز سے رابطہ نہیں کیا۔
          <LinkButton to="/centres" className="mt-2 w-full">قریبی مراکز دیکھیں</LinkButton>
        </Empty>
      )}
      {referrals.map((r) => (
        <Card key={r.id} className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <Link to={`/referral/${r.id}`} className="text-lg text-brand-900 underline">{r.centre_name}</Link>
            <span className="text-sm text-ink/60"><Ltr>{r.code}</Ltr></span>
          </div>
          <div className="text-sm text-ink/60">{fmtDate(r.created_at)}</div>
          <StatusStepper status={r.status} onChange={(s) => updateReferral(r.id, { status: s })} />
        </Card>
      ))}
    </div>
  );
}
