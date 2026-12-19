import { LogOut, Menu } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { cx, Sheet } from '../../components/ui';
import { useApp } from '../../store/app';
import { useAuth } from '../../store/auth';

type L = [to: string, label: string];
const FAC_LINKS: L[] = [['/f', 'ہوم'], ['/f/new', 'نئی طالبہ'], ['/f/suggest', 'نیا مرکز']];
// the daily work stays in the bar; everything occasional sits behind "مزید"
const ADMIN_LINKS: L[] = [['/admin', 'ہوم'], ['/admin/centres', 'مراکز'], ['/f', 'طالبات'], ['/admin/unanswered', 'سوال']];
const ADMIN_MORE: L[] = [
  ['/f/new', '➕ نئی طالبہ'],
  ['/admin/users', '👥 عملہ'],
  ['/admin/faq', '❓ سوال جواب'],
  ['/admin/quality', '🧹 ادھوری معلومات'],
  ['/admin/rules', '📐 راستے کے قواعد'],
  ['/admin/audit', '🤖 AI کا ریکارڈ'],
  ['/admin/reports', '📤 رپورٹس'],
];

export default function StaffLayout({ children }: { children: ReactNode }) {
  const { role, displayName, email, signOut } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [more, setMore] = useState(false);
  const admin = role === 'admin';
  const links = admin ? ADMIN_LINKS : FAC_LINKS;
  const inMore = admin && ADMIN_MORE.some(([to]) => pathname.startsWith(to));
  const tab = (on: boolean) => cx('flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-xl px-2 sm:flex-none sm:px-5', on ? 'bg-brand-700 text-white' : 'hover:bg-brand-50');
  const out = async () => {
    await signOut();
    useApp.getState().resetLearner('guest');
    nav('/staff/login');
  };
  return (
    <div className="staff min-h-dvh">
      <header className="no-print sticky top-0 z-30 mb-4 border-t-[6px] border-b-4 border-t-brand-700 border-b-brand-600 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1">
          <div className="flex items-center gap-2">
            <img src="/icons/icon.svg" alt="" className="size-8" />
            <span className="text-brand-800">{admin ? 'ایڈمن' : 'فیسلیٹیٹر'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-ink/60 sm:inline">{displayName || email}</span>
            <button onClick={out} className="flex min-h-10 items-center gap-1 rounded-xl px-2 hover:bg-black/5"><LogOut className="size-4" /> باہر</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 px-2 pb-1 sm:px-4">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin' || (to === '/f' && !admin)}
              className={({ isActive }) => tab(isActive && !inMore)}
            >
              {label}
            </NavLink>
          ))}
          {admin && <button type="button" onClick={() => setMore(true)} className={tab(inMore)}><Menu className="me-1 size-4" /> مزید</button>}
        </nav>
      </header>
      <Sheet open={more} onClose={() => setMore(false)} title="مزید">
        <div className="grid grid-cols-2 gap-2" onClick={() => setMore(false)}>
          {ADMIN_MORE.map(([to, label]) => <Link key={to} to={to} className="flex min-h-16 items-center rounded-2xl bg-white px-4 shadow-sm">{label}</Link>)}
        </div>
      </Sheet>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
