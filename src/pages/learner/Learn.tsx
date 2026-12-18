import { Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, PageTitle } from '../../components/ui';
import { NCHD_VIDEOS } from '../../data/resources';
import { logEvent } from '../../lib/learner';

const LAST_KEY = 'tb-last-lesson';

/** NCHD's free adult-literacy video lessons. Videos load only when tapped (saves mobile data). */
export default function Learn() {
  const [open, setOpenRaw] = useState<string | null>(null);
  const setOpen = (id: string) => { setOpenRaw(id); localStorage.setItem(LAST_KEY, id); };
  const [params, setParams] = useSearchParams();
  // /learn?play=next (from search: "آج کا سبق") opens the lesson after the last one watched
  useEffect(() => {
    if (params.get('play') !== 'next') return;
    const last = NCHD_VIDEOS.findIndex((v) => v.id === localStorage.getItem(LAST_KEY));
    const next = NCHD_VIDEOS[(last + 1) % NCHD_VIDEOS.length];
    setOpen(next.id);
    logEvent('video_played', { id: next.id, via: 'search' });
    setParams({}, { replace: true });
    setTimeout(() => document.getElementById(`lesson-${next.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-3">
      <PageTitle sub="NCHD کے مفت اسباق — گھر بیٹھے شروع کریں">📺 ابھی سیکھیں</PageTitle>
      <Card tone="sand" className="text-base">📶 ویڈیو چلانے سے موبائل ڈیٹا خرچ ہوتا ہے۔ ہو سکے تو وائی فائی پر دیکھیں۔</Card>
      {(['urdu', 'math'] as const).map((subj) => (
        <section key={subj} className="space-y-2">
          <h2 className="text-xl text-brand-900">{subj === 'urdu' ? '✍️ اردو پڑھنا لکھنا' : '🔢 حساب'}</h2>
          <div className="grid grid-cols-2 gap-3">
            {NCHD_VIDEOS.filter((v) => v.subject === subj).map((v) => (
              <div key={v.id} id={`lesson-${v.id}`} className={open === v.id ? 'col-span-2' : ''}>
                {open === v.id ? (
                  <div className="aspect-video overflow-hidden rounded-2xl bg-black">
                    <iframe
                      className="size-full"
                      src={`https://www.youtube-nocookie.com/embed/${v.youtube}?autoplay=1&rel=0`}
                      title={v.title_ur}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => { setOpen(v.id); logEvent('video_played', { id: v.id }); }}
                    className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl bg-white p-3 shadow-sm"
                  >
                    <span className="grid size-12 place-items-center rounded-full bg-rose-600 text-white"><Play className="size-6" /></span>
                    {v.title_ur}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="text-sm text-ink/60">ماخذ: NCHD — Adult Literacy Video Lessons (nchd.org.pk)</p>
    </div>
  );
}
