import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { cx } from '../../components/ui';
import { useApp } from '../../store/app';
import { useAuth } from '../../store/auth';

const FAC_LINKS = [
  ['/f', '🏠 ہوم'],
  ['/f/new', '➕ نئی طالبہ'],
  ['/f/suggest', '🏫 نیا مرکز شامل کریں'],
];
const ADMIN_LINKS = [
  ['/admin', '📊 ڈیش بورڈ'],
  ['/admin/centres', '🏫 مراکز'],
  ['/admin/quality', '🧹 ڈیٹا کوالٹی'],
  ['/admin/users', '👥 صارفین'],
  ['/admin/faq', '❓ FAQ'],
  ['/admin/rules', '📐 قواعد'],
  ['/admin/audit', '🤖 AI آڈٹ'],
  ['/admin/unanswered', '💭 جواب طلب سوال'],
  ['/admin/reports', '📤 رپورٹس'],
];

export default function StaffLayout({ children }: { children: ReactNode }) {
  const { role, displayName, email, signOut } = useAuth();
  const nav = useNavigate();
  const links = role === 'admin' ? [...ADMIN_LINKS, ...FAC_LINKS] : FAC_LINKS;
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
            <span className="text-brand-800">تعلیم برِج — {role === 'admin' ? 'ایڈمن' : 'فیسلیٹیٹر'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-ink/60 sm:inline">{displayName || email}</span>
            <button onClick={out} className="flex min-h-10 items-center gap-1 rounded-xl px-2 hover:bg-black/5"><LogOut className="size-4" /> باہر</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-1">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/f' || to === '/admin'}
              className={({ isActive }) => cx('whitespace-nowrap rounded-xl px-3 leading-10', isActive ? 'bg-brand-700 text-white' : 'hover:bg-brand-50')}
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
