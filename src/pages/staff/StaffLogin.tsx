import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Field, inputCls, PageTitle } from '../../components/ui';
import { isDemo, supabase } from '../../lib/supabase';
import { isStaffRole, useAuth } from '../../store/auth';

export default function StaffLogin() {
  const nav = useNavigate();
  const { ready, role } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && isStaffRole(role)) nav(role === 'admin' ? '/admin' : '/f', { replace: true });
  }, [ready, role, nav]);

  const go = async () => {
    if (!supabase) return;
    setErr('');
    setBusy(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) {
      setBusy(false);
      return setErr('ای میل یا پاس ورڈ غلط ہے۔');
    }
    useAuth.setState({ userId: data.user.id, email: data.user.email ?? null });
    await useAuth.getState().refreshProfile();
    setBusy(false);
    const r = useAuth.getState().role;
    if (!isStaffRole(r)) {
      await useAuth.getState().signOut();
      return setErr('یہ اکاؤنٹ عملے (فیسلیٹیٹر/ایڈمن) کا نہیں۔ طالبات "فون نمبر سے داخل ہوں" استعمال کریں۔');
    }
    nav(r === 'admin' ? '/admin' : '/f');
  };

  return (
    <div className="staff mx-auto max-w-md space-y-4 p-4 pt-10">
      <PageTitle sub="صرف فیسلیٹیٹر اور ایڈمن کے لیے">🧑‍🏫 عملے کا لاگ اِن</PageTitle>
      {isDemo ? (
        <Card tone="sun">ڈیمو موڈ: Supabase ابھی منسلک نہیں۔ <span className="ltr">.env</span> میں <span className="ltr">VITE_SUPABASE_URL</span> اور <span className="ltr">VITE_SUPABASE_ANON_KEY</span> شامل کریں (docs/DEPLOY.md دیکھیں)۔</Card>
      ) : (
        <Card className="space-y-3">
          <Field label="ای میل">
            <input className={`${inputCls} ltr w-full text-left`} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="پاس ورڈ">
            <input className={`${inputCls} ltr w-full text-left`} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
          </Field>
          {err && <p className="rounded-xl bg-rose-50 p-2 text-rose-800" role="alert">{err}</p>}
          <Button className="w-full" size="md" loading={busy} onClick={go}>داخل ہوں</Button>
        </Card>
      )}
      <Link to="/" className="block text-center underline">واپس طالبات کی ایپ پر</Link>
    </div>
  );
}
