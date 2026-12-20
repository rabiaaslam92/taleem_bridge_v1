import { Keyboard, Mic } from 'lucide-react';
import { useEffect } from 'react';
import { currentPlace, micSteps, watchMic, type MicProblem } from '../lib/mic';
import { toast } from '../lib/toast';
import { SpeakButton } from './SpeakButton';
import { Button, Ltr, Sheet } from './ui';

const TITLE: Record<MicProblem, string> = { ask: 'مائیک کی اجازت دیں', blocked: 'مائیک بند ہے', phone: 'مائیک بند ہے', missing: 'مائیک نہیں ملا', busy: 'مائیک مصروف ہے' };

/** Shown when the microphone could not start: what to press, then one button to ask again. */
export function MicHelp({ problem, onClose, onRetry, onType }: { problem: MicProblem | null; onClose: () => void; onRetry: () => void; onType?: () => void }) {
  // she switched it on in the settings: close by ourselves
  useEffect(() => {
    if (problem !== 'blocked' && problem !== 'phone') return;
    return watchMic(() => { toast('مائیک چل گیا۔ اب بٹن دبا کر بولیں۔', 'ok'); onClose(); });
  }, [problem, onClose]);

  if (!problem) return null;
  const steps = micSteps(currentPlace(), problem);
  const say = `${TITLE[problem]}۔ ${steps.map((s) => s.text).join('۔ ')}۔ پھر دوبارہ بولنے کا بٹن دبائیں۔`;
  return (
    <Sheet open onClose={onClose} title={TITLE[problem]}>
      <div className="space-y-4">
        <div className="flex justify-center"><SpeakButton pill text={say} /></div>
        <ol className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.text} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
              {steps.length > 1 && <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-base text-brand-900">{i + 1}</span>}
              <span className="text-3xl" aria-hidden>{s.emoji}</span>
              <span className="text-lg">{s.text}{s.en && <span className="block text-sm text-ink/60"><Ltr>{s.en}</Ltr></span>}</span>
            </li>
          ))}
        </ol>
        <Button className="w-full" icon={<Mic className="size-6" />} onClick={onRetry}>دوبارہ بولیں</Button>
        {onType && <Button variant="secondary" className="w-full" icon={<Keyboard className="size-5" />} onClick={onType}>لکھ کر بتائیں</Button>}
      </div>
    </Sheet>
  );
}
