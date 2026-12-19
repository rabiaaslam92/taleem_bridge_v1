import { MapPin, Search, Sparkles, Video } from 'lucide-react';
import { More, Screen } from '../../components/Screen';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AreaPicker } from '../../components/AreaPicker';
import { CentreCard } from '../../components/CentreCard';
import { MicButton } from '../../components/MicButton';
import { Button, cx, Empty, inputCls, Spinner } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { api } from '../../lib/api';
import { useCentres } from '../../lib/centres';
import { logEvent } from '../../lib/learner';
import { rankCentres } from '../../lib/rules/directory';
import type { Centre, CentreType } from '../../lib/rules/types';
import { canRecord } from '../../lib/recorder';
import { useApp } from '../../store/app';


export default function Centres() {
  const { answers, pathway, setAnswers, consent } = useApp();
  const { items, source, loading } = useCentres();
  const [type, setType] = useState<CentreType | null>(null);
  const [free, setFree] = useState(false);
  const [women, setWomen] = useState(false);
  const [query, setQuery] = useState('');
  const [ai, setAi] = useState<{ id: string; why_ur: string }[] | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [limit, setLimit] = useState(5);
  const [params] = useSearchParams();
  // ?d=lahore (from search) shows that district without changing the learner's own answers
  const [override, setOverride] = useState<string | null>(params.get('d'));
  useEffect(() => { setOverride(params.get('d')); }, [params]);
  const firstDistrict = useRef(answers.district);
  useEffect(() => { if (answers.district !== firstDistrict.current) setOverride(null); }, [answers.district]);
  const district = override || answers.district;
  const province = override ? districtByKey(district)?.province : (answers.province ?? districtByKey(district)?.province);

  useEffect(() => { logEvent('directory_viewed', { district: district ?? null }); }, [district]);

  const ranked = useMemo(
    () => rankCentres(items, {
      district, province, area_text: answers.area_text, types: pathway?.output.centre_types_priority,
      barriers: answers.barriers, travel: answers.travel, query: ai ? undefined : query, typeFilter: type, freeOnly: free, womenOnly: women,
    }),
    [items, district, province, answers.area_text, answers.barriers, answers.travel, pathway, query, type, free, women, ai],
  );

  const byId = useMemo(() => new Map(items.map((c) => [c.id, c])), [items]);
  const hasLocal = ranked.some((r) => r.centre.district === district && r.centre.type !== 'nchd_office');
  const fallbackOffice: Centre | undefined =
    byId.get(`nchd-${district}`) ?? byId.get(`nchd-${districtByKey(district)?.office}`) ?? byId.get('nchd-hq');

  const smartSearch = async (q = query) => {
    if (!q.trim()) return;
    setQuery(q);
    if (consent?.ai_processing === false) return;
    setAiBusy(true);
    try {
      const r = await api<{ results: { id: string; why_ur: string }[] }>('ai', 'search', { query: q, district, province });
      setAi(r.results.filter((x) => byId.has(x.id)));
    } catch {
      setAi(null);
    } finally {
      setAiBusy(false);
    }
  };

  const chips: { key: CentreType | null; ur: string }[] = [
    { key: null, ur: 'تمام' }, { key: 'literacy', ur: 'خواندگی' }, { key: 'nfe', ur: 'غیر رسمی' },
    { key: 'open_school', ur: 'میٹرک' }, { key: 'vocational', ur: 'ہنر' }, { key: 'nchd_office', ur: 'NCHD دفتر' },
  ];
  const chip = (on: boolean) => cx('min-h-11 shrink-0 rounded-full border px-4', on ? 'border-brand-700 bg-brand-700 text-white' : 'border-brand-200 bg-white');
  const dName = districtByKey(district)?.ur;

  return (
    <Screen icon={MapPin} title="قریبی مراکز" say={`آپ کے قریب تعلیمی مراکز۔ ${dName ? `ضلع ${dName}۔` : 'پہلے اپنا ضلع چنیں۔'} کسی مرکز کو دبا کر پوری معلومات دیکھیں، یا فون والا بٹن دبا کر بات کریں۔`}>
      <div className="flex flex-wrap justify-center gap-2">
        {chips.map((c) => <button key={c.ur} onClick={() => setType(c.key)} className={chip(type === c.key)}>{c.ur}</button>)}
      </div>

      <More title={<span className="flex items-center gap-2"><Search className="size-5" /> {dName ? `علاقہ: ${dName}` : 'علاقہ چنیں یا تلاش کریں'}</span>} open={!district}>
        <AreaPicker compact province={province} district={district} area={answers.area_text} onChange={(v) => { setAnswers(v); setAi(null); }} />
        <div className="flex gap-2">
          <input className={inputCls} value={query} onChange={(e) => { setQuery(e.target.value); setAi(null); }} onKeyDown={(e) => e.key === 'Enter' && smartSearch()} placeholder="مثلاً: سلائی، مفت…" maxLength={200} />
          <Button size="md" onClick={() => smartSearch()} loading={aiBusy} aria-label="تلاش" icon={<Search className="size-5" />} />
        </div>
        {consent?.ai_processing !== false && canRecord() && <MicButton subtle onText={(t) => smartSearch(t)} label="بول کر تلاش کریں" />}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFree(!free)} className={chip(free)}>💰 مفت</button>
          <button onClick={() => setWomen(!women)} className={chip(women)}>👩 صرف خواتین</button>
        </div>
      </More>

      {source === 'seed' && <p className="text-center text-sm text-amber-800">محفوظ شدہ NCHD فہرست</p>}
      {source === 'cache' && !navigator.onLine && <p className="text-center text-sm text-amber-800">آف لائن: آخری محفوظ فہرست</p>}
      {loading && <Spinner label="فہرست آ رہی ہے…" />}

      {ai && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-brand-800"><Sparkles className="size-4" /> تلاش کے مطابق ({ai.length})</span>
            <button className="min-h-11 text-sm underline" onClick={() => setAi(null)}>سب دکھائیں</button>
          </div>
          {ai.length === 0 && <Empty emoji="🔍">کوئی تصدیق شدہ مرکز نہیں ملا۔ ہم اندازے سے مرکز نہیں بتاتے۔</Empty>}
          {ai.map((x) => <CentreCard key={x.id} c={byId.get(x.id)!} why={[x.why_ur]} />)}
        </div>
      )}

      {!ai && !loading && (
        <div className="space-y-2">
          {answers.travel === 'home' && hasLocal && (
            <Link to="/learn" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-brand-50 text-brand-900"><Video className="size-5" /> گھر سے سیکھیں</Link>
          )}
          {district && !hasLocal && fallbackOffice && (
            <div className="space-y-2 rounded-3xl bg-amber-50 p-3">
              <p className="text-center">ابھی یہاں مرکز درج نہیں۔ یہ دفتر قریبی مرکز بتائے گا:</p>
              <CentreCard c={fallbackOffice} />
              <Link to="/learn" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white"><Video className="size-5" /> گھر سے سیکھیں</Link>
            </div>
          )}
          {(() => {
            const list = ranked.filter((r) => r.centre.id !== (district && !hasLocal ? fallbackOffice?.id : ''));
            const cards = list.slice(0, limit).map((r) => <CentreCard key={r.centre.id} c={r.centre} far={r.far} />);
            const more = list.length > limit && <Button variant="soft" className="w-full" onClick={() => setLimit(limit + 10)}>مزید دکھائیں</Button>;
            // nothing local: keep other districts out of the way
            if (district && !hasLocal && fallbackOffice) return <More title="دوسرے اضلاع">{cards}{more}</More>;
            return <>{cards}{more}</>;
          })()}
          {ranked.length === 0 && <Empty>کوئی مرکز نہیں ملا۔ "تمام" دبائیں۔</Empty>}
        </div>
      )}
    </Screen>
  );
}
