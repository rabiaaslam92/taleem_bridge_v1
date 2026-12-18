/* Graceful fallback screens: crash, page not found, offline, app updated.
 * Deliberately self-contained (no stores, no router hooks, no network) so it still renders when the rest of the app is broken. */
import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { LogoMark } from './Logo';
import { FACILITATOR_PHONE } from './phone';

export type ErrorKind = 'crash' | 'notfound' | 'offline' | 'update';

const COPY: Record<ErrorKind, { emoji: string; title: string; body: string }> = {
  crash: { emoji: '🛠️', title: 'کچھ گڑبڑ ہو گئی', body: 'یہ آپ کی غلطی نہیں۔ دوبارہ کوشش کریں۔' },
  notfound: { emoji: '🧭', title: 'یہ صفحہ نہیں ملا', body: 'ہوم پر جا کر دوبارہ شروع کریں۔' },
  offline: { emoji: '📶', title: 'انٹرنیٹ نہیں ہے', body: 'انٹرنیٹ آنے پر دوبارہ کوشش کریں۔' },
  update: { emoji: '✨', title: 'ایپ نئی ہو گئی ہے', body: 'نیا ورژن کھولنے کے لیے دوبارہ کھولیں دبائیں۔' },
};
const SAFE = 'آپ کا پلان اس فون میں محفوظ ہے۔';
const HELP_PHONE = FACILITATOR_PHONE || '051-9216200'; // NCHD head office if no facilitator number is set

const isStaffPath = () => /^\/(f|admin|staff)(\/|$)/.test(location.pathname);
const homePath = () => (isStaffPath() ? '/staff/login' : '/');

/** Only clears caches and the service worker. The learner's saved plan (localStorage) is kept. */
async function repairAndReload() {
  try {
    sessionStorage.clear();
    if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k);
    if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  } catch { /* still reload */ }
  location.reload();
}

function speak(text: string) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ur-PK';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { /* no voice on this phone */ }
}

export function ErrorScreen({ kind = 'crash', detail }: { kind?: ErrorKind; detail?: string }) {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  const k: ErrorKind = kind === 'crash' && !online ? 'offline' : kind;
  const c = COPY[k];
  const [showMore, setShowMore] = useState(false);

  const btn = 'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-5 text-lg';
  return (
    <main dir="rtl" lang="ur" className="mx-auto flex min-h-dvh max-w-md flex-col items-center px-5 pb-8 pt-0 text-center">
      <div className="h-1.5 w-screen bg-brand-700" />
      <a href={homePath()} className="mt-6 mb-8 flex items-center gap-2" aria-label="ہوم">
        <LogoMark className="h-10 w-11" />
        <span className="brand-word text-[1.25rem]"><span className="text-brand-900">Taleem</span><span className="text-brand-600">Bridge</span></span>
      </a>

      <div className="mb-4 grid size-24 place-items-center rounded-3xl bg-brand-50 text-5xl" aria-hidden>{c.emoji}</div>
      <h1 className="text-3xl text-brand-900">{c.title}</h1>
      <p className="mt-2 text-lg text-ink/75">{c.body}</p>
      {k !== 'notfound' && <p className="mt-1 rounded-full bg-brand-50 px-4 text-base text-brand-800">✅ {SAFE}</p>}
      <button onClick={() => speak(`${c.title}۔ ${c.body} ${k !== 'notfound' ? SAFE : ''}`)} className="mt-3 flex min-h-11 items-center gap-2 rounded-full border border-brand-200 bg-white px-4 text-brand-900">
        🔊 سنیں
      </button>

      <div className="mt-8 w-full space-y-3">
        {k === 'notfound' ? (
          <a href={homePath()} className={`${btn} bg-brand-700 text-white`}>🏠 ہوم پر جائیں</a>
        ) : (
          <button onClick={() => (k === 'update' ? repairAndReload() : location.reload())} className={`${btn} bg-brand-700 text-white`}>
            🔄 {k === 'update' ? 'دوبارہ کھولیں' : 'دوبارہ کوشش کریں'}
          </button>
        )}
        {k !== 'notfound' && <a href={homePath()} className={`${btn} border border-brand-200 bg-white text-brand-900`}>🏠 ہوم پر جائیں</a>}
        <a href={`tel:${HELP_PHONE.replace(/[^\d+]/g, '')}`} className={`${btn} border border-brand-200 bg-brand-50 text-brand-900`}>
          📞 مدد کے لیے فون کریں
        </a>
      </div>

      {k === 'crash' && (
        <div className="mt-8 text-sm text-ink/55">
          <button onClick={() => setShowMore((v) => !v)} className="min-h-11 underline">بار بار یہی صفحہ آئے؟</button>
          {showMore && (
            <div className="mt-2 space-y-2">
              <button onClick={repairAndReload} className="min-h-11 rounded-xl border border-ink/15 bg-white px-4 text-base text-ink/80">
                🧹 ایپ کی عارضی میموری صاف کریں
              </button>
              <p>(آپ کا پلان نہیں مٹے گا)</p>
              {detail && <p dir="ltr" className="break-all font-mono text-xs text-ink/40">{detail.slice(0, 160)}</p>}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

/** A lazy page failed to load: usually a new version was deployed while the app was open. */
const isChunkError = (e: unknown) => /dynamically imported module|Importing a module script failed|Failed to fetch dynamically|error loading dynamically imported|ChunkLoadError/i.test(String((e as Error)?.message ?? e));

function report(error: unknown, where: string) {
  console.error(`[TaleemBridge] ${where}`, error);
}

/** Used as the router's errorElement. */
export function RouteError() {
  const error = useRouteError();
  const chunk = isChunkError(error);
  useEffect(() => {
    report(error, 'route error');
    // reload once automatically to pick up the new version
    if (chunk && !sessionStorage.getItem('tb-chunk-reload')) {
      sessionStorage.setItem('tb-chunk-reload', '1');
      location.reload();
    }
  }, [error, chunk]);
  if (isRouteErrorResponse(error) && error.status === 404) return <ErrorScreen kind="notfound" />;
  return <ErrorScreen kind={chunk ? 'update' : 'crash'} detail={String((error as Error)?.message ?? error)} />;
}

/** Last line of defence around the whole app (toasts, providers, anything outside the router). */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) { return { error }; }
  componentDidCatch(error: unknown, info: ErrorInfo) { report(error, `app crash ${info.componentStack?.slice(0, 200) ?? ''}`); }
  render() {
    if (this.state.error) return <ErrorScreen kind={isChunkError(this.state.error) ? 'update' : 'crash'} detail={String((this.state.error as Error)?.message ?? this.state.error)} />;
    return this.props.children;
  }
}

/** Only for testing the fallback screen: /error-demo */
export function CrashForDemo(): ReactNode {
  throw new Error('demo crash (this is a test page)');
}
