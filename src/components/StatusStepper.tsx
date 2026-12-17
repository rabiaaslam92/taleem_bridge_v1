import { Check } from 'lucide-react';
import type { ReferralStatus } from '../lib/rules/types';
import { cx } from './ui';

export const STATUS_STEPS: { value: ReferralStatus; ur: string; emoji: string }[] = [
  { value: 'contacted', ur: 'رابطہ کیا', emoji: '📞' },
  { value: 'visited', ur: 'مرکز گئی', emoji: '🚶‍♀️' },
  { value: 'applied', ur: 'درخواست دی', emoji: '📝' },
  { value: 'enrolled', ur: 'داخلہ ہو گیا', emoji: '🎉' },
];

export const STATUS_UR: Record<ReferralStatus, string> = {
  requested: 'ریفرل بنا',
  contacted: 'رابطہ کیا',
  visited: 'مرکز گئی',
  applied: 'درخواست دی',
  enrolled: 'داخلہ ہو گیا',
  not_yet: 'ابھی نہیں',
};

export function StatusStepper({ status, onChange }: { status: ReferralStatus; onChange?: (s: ReferralStatus) => void }) {
  const idx = STATUS_STEPS.findIndex((s) => s.value === status);
  return (
    <div>
      <ol className="grid grid-cols-4 gap-1">
        {STATUS_STEPS.map((s, i) => {
          const done = i <= idx;
          return (
            <li key={s.value}>
              <button
                type="button"
                disabled={!onChange}
                onClick={() => onChange?.(s.value)}
                className={cx('flex w-full flex-col items-center rounded-2xl p-2 text-center text-sm leading-7 transition', done ? 'bg-brand-700 text-white' : 'bg-white text-ink/70', onChange && 'hover:ring-2 hover:ring-brand-200')}
                aria-pressed={done}
              >
                <span className="text-2xl leading-normal">{done ? <Check className="mx-auto size-6" /> : s.emoji}</span>
                {s.ur}
              </button>
            </li>
          );
        })}
      </ol>
      {onChange && (
        <button
          type="button"
          onClick={() => onChange('not_yet')}
          className={cx('mt-2 min-h-11 w-full rounded-2xl text-sm', status === 'not_yet' ? 'bg-gray-700 text-white' : 'bg-gray-100')}
        >
          ⏸️ ابھی نہیں — کوئی بات نہیں، بعد میں
        </button>
      )}
    </div>
  );
}
