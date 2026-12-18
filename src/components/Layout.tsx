import { AArrowDown, AArrowUp, CalendarDays, Headphones, HeartHandshake, Home, LogIn, LogOut, MapPin, Menu, Route, Search, ShieldCheck, Undo2, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSync } from '../lib/sync';
import { useApp } from '../store/app';
import { useAuth } from '../store/auth';
import { HelpSheet, openHelp } from './HelpSheet';
import { Logo } from './Logo';
import { SearchSheet } from './SearchSheet';
import { cx, Sheet } from './ui';

function useOnline() {
  const [on, set] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => set(true);
    const b = () => set(false);
    window.addEventListener('online', a);
    window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

export function OfflineBanner() {
  const online = useOnline();
  const pending = useSync((s) => s.pending);
  if (online && !pending) return null;
  return (
    <div className="no-print mx-4 mb-2 flex items-center gap-2 rounded-2xl bg-amber-100 px-3 text-sm text-amber-900">
      <WifiOff className="size-4 shrink-0" />
      {online ? 'کچھ معلومات ابھی محفوظ ہو رہی ہیں…' : 'انٹرنیٹ نہیں ہے۔ آپ کا پلان فون میں محفوظ ہے، انٹرنیٹ آنے پر خود بخود محفوظ ہو جائے گا۔'}
    </div>
  );
}

function Header() {
  const { fontStep, set, mode, pathway } = useApp();
  const { role, signOut } = useAuth();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const home = pathway || mode !== 'guest' ? '/home' : '/';

  const logout = async () => {
    setMenu(false);
    await signOut();
    useApp.getState().resetLearner('guest');
    nav('/');
  };

  return (
    <header className="no-print sticky top-0 z-30 mb-6 border-t-[6px] border-b-4 border-t-brand-700 border-b-brand-600 bg-white/95 shadow-sm backdrop-blur">
     <div className="mx-auto flex max-w-5xl items-center justify-between gap-1 px-2 py-2 min-[420px]:gap-2 min-[420px]:px-4">
      <Link to={home} aria-label="ہوم">
        <Logo size="sm" />
      </Link>
      <div className="flex items-center gap-1">
        <button onClick={() => setSearch(true)} aria-label="تلاش کریں" className="flex min-h-11 items-center gap-1 rounded-2xl border border-brand-200 bg-white px-2.5 text-brand-900 min-[420px]:px-3">
          <Search className="size-5" /> <span className="hidden min-[420px]:inline">تلاش</span>
        </button>
        <button onClick={openHelp} className="flex min-h-11 items-center gap-1 rounded-2xl border border-brand-200 bg-brand-50 px-2.5 text-brand-900 min-[420px]:px-3">
          <Headphones className="size-5" /> مدد
        </button>
        <button aria-label="مینو" onClick={() => setMenu(true)} className="grid size-10 place-items-center rounded-full hover:bg-black/5 min-[420px]:size-11">
          <Menu className="size-6" />
        </button>
      </div>
     </div>
      <SearchSheet open={search} onClose={() => setSearch(false)} />
      <Sheet open={menu} onClose={() => setMenu(false)} title="مینو">
        <div className="mb-3 flex items-center justify-between rounded-2xl bg-white px-4 py-1">
          <span>لکھائی کا سائز</span>
          <span className="flex gap-1">
            <button aria-label="لکھائی چھوٹی کریں" onClick={() => set({ fontStep: Math.max(0, fontStep - 1) })} className="grid size-11 place-items-center rounded-full bg-brand-50"><AArrowDown className="size-6" /></button>
            <button aria-label="لکھائی بڑی کریں" onClick={() => set({ fontStep: Math.min(3, fontStep + 1) })} className="grid size-11 place-items-center rounded-full bg-brand-50"><AArrowUp className="size-6" /></button>
          </span>
        </div>
        <nav className="grid gap-2" onClick={() => setMenu(false)}>
          <Link to={home} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4"><Home className="size-5" /> میرا صفحہ</Link>
          <button onClick={openHelp} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4"><HeartHandshake className="size-5" /> مدد لیں</button>
          <Link to="/privacy" className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4"><ShieldCheck className="size-5" /> رازداری اور میرا ڈیٹا</Link>
          {mode === 'learner' || role ? (
            <button onClick={logout} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4"><LogOut className="size-5" /> باہر نکلیں</button>
          ) : (
            <Link to="/login" className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4"><LogIn className="size-5" /> فون نمبر سے داخل ہوں</Link>
          )}
          {(role === 'facilitator' || role === 'admin') && (
            <Link to={role === 'admin' ? '/admin' : '/f'} className="flex min-h-14 items-center gap-3 rounded-2xl bg-brand-50 px-4">🧑‍🏫 عملے کا پینل</Link>
          )}
        </nav>
      </Sheet>
    </header>
  );
}

function AssistedBar() {
  const { mode, learnerId, learnerName } = useApp();
  if (mode !== 'assisted' || !learnerId) return null;
  return (
    <div className="no-print mx-4 mb-2 flex items-center justify-between gap-2 rounded-2xl bg-violet-100 px-3 text-sm text-violet-900">
      <span>🤝 فیسلیٹیٹر کی مدد سے: {learnerName || 'طالبہ'}</span>
      <Link to={`/f/learner/${learnerId}`} className="flex min-h-11 items-center gap-1 underline"><Undo2 className="size-4" /> طالبہ کا صفحہ</Link>
    </div>
  );
}

export function LearnerLayout() {
  return (
    <div className="min-h-dvh pb-28">
      <Header />
      <div className="mx-auto max-w-md md:max-w-xl">
        <AssistedBar />
        <OfflineBanner />
      </div>
      <main className="mx-auto max-w-md px-4 md:max-w-xl">
        <Outlet />
      </main>
      <BottomNav />
      <HelpSheet />
    </div>
  );
}

/* Bottom menu: only once a pathway exists (before that the flow is one straight line). */
const NAV = [
  { to: '/home', icon: Home, ur: 'گھر' },
  { to: '/pathway', icon: Route, ur: 'راستہ' },
  { to: '/centres', icon: MapPin, ur: 'مراکز' },
  { to: '/plan', icon: CalendarDays, ur: 'پلان' },
];
const NAV_PAGES = /^\/(home|pathway|plan|centres|progress|learn|ask|privacy|help|referral)/;

function BottomNav() {
  const pathway = useApp((s) => s.pathway);
  const { pathname } = useLocation();
  if (!pathway || !NAV_PAGES.test(pathname)) return null;
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-3 pb-3 md:max-w-xl">
      <div className="grid grid-cols-4 rounded-3xl border border-black/5 bg-white shadow-lg">
        {NAV.map(({ to, icon: Icon, ur }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cx('flex min-h-16 flex-col items-center justify-center text-sm leading-[1.8]', isActive ? 'text-brand-700' : 'text-ink/60')}
          >
            {({ isActive }) => (
              <>
                <span className={cx('grid h-8 w-12 place-items-center rounded-full', isActive && 'bg-brand-100')}><Icon className="size-5" /></span>
                {ur}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
