import { Loader2, Mic, Square } from 'lucide-react';
import { ApiError } from '../lib/api';
import { canRecord, useRecorder } from '../lib/recorder';
import { toast } from '../lib/toast';
import { cx } from './ui';

/** Tap to speak, tap again to stop. Calls onText with the Urdu transcript. */
export function MicButton({
  onText, maxSeconds = 45, big, subtle, label = 'بول کر بتائیں', disabled,
}: { onText: (t: string) => void; maxSeconds?: number; big?: boolean; subtle?: boolean; label?: string; disabled?: boolean }) {
  const { state, seconds, start, stop } = useRecorder(maxSeconds);

  if (!canRecord()) return null;

  const onClick = async () => {
    if (state === 'recording') return stop();
    if (state !== 'idle') return;
    try {
      const text = await start();
      if (!text.trim()) toast('آواز صاف نہیں آئی۔ دوبارہ کوشش کریں یا لکھ کر بتائیں۔', 'warn');
      else onText(text);
    } catch (e) {
      const err = e as Error;
      if (err.name === 'NotAllowedError' || err.name === 'SecurityError') toast('مائیک کی اجازت نہیں ملی۔ آپ تصویریں چن سکتی ہیں یا لکھ سکتی ہیں۔', 'warn', 6000);
      else if (err.message === 'empty') toast('کچھ ریکارڈ نہیں ہوا۔ بٹن دبا کر بولیں، پھر دوبارہ دبائیں۔', 'warn');
      else if (e instanceof ApiError && e.status === 429) toast('آج کی حد پوری ہو گئی۔ تصویریں چن کر جواب دیں۔', 'warn');
      else toast('ابھی آواز سمجھنے کی سہولت دستیاب نہیں۔ تصویریں چنیں یا لکھ کر بتائیں۔', 'warn', 6000);
    }
  };

  const mm = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || state === 'processing'}
      aria-label={state === 'recording' ? 'روکیں' : label}
      className={cx(
        'no-print inline-flex items-center justify-center gap-2 rounded-full transition disabled:opacity-60',
        big ? 'size-40 flex-col text-xl shadow-lg' : subtle ? 'min-h-11 px-3 text-base' : 'min-h-14 px-5 text-lg',
        state === 'recording' ? 'recording bg-rose-600 text-white' : subtle ? 'text-brand-900 hover:bg-brand-50' : 'bg-brand-700 text-white hover:bg-brand-800',
      )}
    >
      {state === 'processing' ? <Loader2 className={big ? 'size-12 animate-spin' : 'size-6 animate-spin'} /> : state === 'recording' ? <Square className={big ? 'size-12' : 'size-6'} /> : <Mic className={big ? 'size-14' : subtle ? 'size-5' : 'size-6'} />}
      <span>
        {state === 'recording' ? <>روکیں <span className="ltr">{mm}</span></> : state === 'processing' ? 'سمجھ رہے ہیں…' : label}
      </span>
    </button>
  );
}
