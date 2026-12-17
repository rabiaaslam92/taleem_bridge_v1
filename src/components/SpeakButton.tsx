import { Square, Volume2 } from 'lucide-react';
import { useId } from 'react';
import { speak, stopSpeaking, useSpeech } from '../lib/tts';
import { toast } from '../lib/toast';
import { cx } from './ui';

/** "سنیں" — reads Urdu text aloud (see lib/tts.ts for the fallback chain). */
export function SpeakButton({ text, audioKey, label = 'سنیں', compact, pill, className }: { text: string; audioKey?: string; label?: string; compact?: boolean; /** outlined pill under screen titles */ pill?: boolean; className?: string }) {
  const id = useId();
  const active = useSpeech((s) => s.speakingId === id);
  const onClick = async () => {
    if (active) return stopSpeaking();
    const r = await speak(id, text, audioKey);
    if (r === 'none') toast('اس فون میں اردو آواز موجود نہیں۔ فیسلیٹیٹر سے پڑھوا لیں، یا فون کی سیٹنگ میں اردو آواز (Google TTS) شامل کریں۔', 'warn', 7000);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? 'روکیں' : label}
      className={cx(
        'no-print inline-flex min-h-11 items-center gap-1 rounded-full transition',
        pill ? 'border-2 px-5' : 'px-3',
        active
          ? 'border-brand-700 bg-brand-700 text-white'
          : pill ? 'border-brand-200 bg-white text-brand-800 hover:bg-brand-50' : 'bg-brand-50 text-brand-800 hover:bg-brand-100',
        className,
      )}
    >
      {active ? <Square className="size-5" /> : <Volume2 className="size-5" />}
      {!compact && <span className="text-base">{active ? 'روکیں' : label}</span>}
    </button>
  );
}
