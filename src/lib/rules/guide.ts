/* "Where do I go, why, and what do I do" — the plain-words heart of the learner's plan.
 * Deterministic: built only from her answers and approved centres. No AI, nothing invented. */
import { districtByKey } from '../../data/areas.js';
import { areaMatch, rankCentres } from './directory.js';
import { STAGES } from './stages.js';
import type { Centre, Goal, IntakeAnswers, RuleOutput, StageKey } from './types.js';

export type GuideKind = 'centre' | 'office' | 'home' | 'school' | 'none';
export interface Guide {
  kind: GuideKind;
  /** name of the place, in her words */
  where_ur: string;
  area_ur?: string;
  tags_ur: string[];
  centre?: Centre;
  why_ur: string[];
  todo_ur: string;
  say_ur: string;
}

const GOAL_WHY: Record<Goal, string> = {
  literacy: 'آپ پڑھنا لکھنا سیکھنا چاہتی ہیں',
  help_children: 'آپ بچوں کو پڑھانا چاہتی ہیں',
  matric: 'آپ میٹرک کرنا چاہتی ہیں',
  skill: 'آپ ہنر سیکھنا چاہتی ہیں',
  job: 'آپ کمانا چاہتی ہیں',
  further: 'آپ آگے پڑھنا چاہتی ہیں',
};

const STAGE_WHY: Record<StageKey, string> = {
  literacy: 'پڑھنا لکھنا آئے گا تو اگلا قدم آسان ہوگا',
  primary_eq: 'پہلے پرائمری مکمل کرنی ہے',
  middle_eq: 'میٹرک سے پہلے مڈل ضروری ہے',
  middle_cert: 'میٹرک کے داخلے میں آٹھویں کا ثبوت مانگتے ہیں',
  matric: 'اب آپ کا اگلا قدم میٹرک ہے',
  matric_prep: 'آپ آٹھویں تک پڑھ چکی ہیں، اب میٹرک کی تیاری ہو سکتی ہے',
  skill: 'ہنر سے کمائی کا راستہ کھل سکتا ہے',
  inter: 'میٹرک کے بعد اگلا قدم انٹر ہے',
  job_ready: 'اب اپنے ہنر سے کام ڈھونڈنا ہے',
};

const ASK = 'پوچھیں: فیس کتنی ہے؟ وقت کیا ہے؟ کون سے کاغذ چاہییں؟';

/** Works from anywhere in Pakistan, so it is a fair answer even outside her district. */
const NATIONAL_OPEN_SCHOOL = 'aiou-main';

export function buildGuide(out: RuleOutput, a: IntakeAnswers, all: Centre[], now = new Date()): Guide {
  const first = out.recommended.stages.find((s) => !s.optional) ?? out.recommended.stages[0];
  const why = [a.goal && GOAL_WHY[a.goal], first && STAGE_WHY[first.key]].filter(Boolean) as string[];
  const done = (g: Omit<Guide, 'say_ur' | 'why_ur'> & { place_why?: string }): Guide => {
    const { place_why, ...rest } = g;
    const why_ur = place_why ? [...why, place_why] : why;
    const say_ur = [
      `آپ کو کہاں جانا ہے؟ ${[g.where_ur, g.area_ur, ...g.tags_ur].filter(Boolean).join('، ')}۔`,
      why_ur.length ? `کیوں؟ ${why_ur.join('۔ ')}۔` : '',
      `کیا کرنا ہے؟ ${g.todo_ur}`,
    ].filter(Boolean).join(' ');
    return { ...rest, why_ur, say_ur };
  };

  if (first?.key === 'middle_cert') {
    return done({ kind: 'school', where_ur: 'اپنے پرانے اسکول', tags_ur: [], todo_ur: 'آٹھویں کا سرٹیفکیٹ یا رزلٹ کارڈ مانگیں۔' });
  }
  if (a.travel === 'home' && first?.key === 'literacy') {
    return done({ kind: 'home', where_ur: 'کہیں نہیں، گھر سے سیکھیں', tags_ur: [], place_why: 'گھر سے نکلنا آپ کے لیے مشکل ہے', todo_ur: 'پہلا ویڈیو سبق دیکھیں۔' });
  }

  const types = first ? STAGES[first.key].centre_types : [];
  const best = !a.district ? undefined : rankCentres(all, {
    province: a.province ?? districtByKey(a.district)?.province, district: a.district, area_text: a.area_text,
    types, barriers: a.barriers, travel: a.travel,
  }, now).find((r) => r.centre.type !== 'nchd_office' && types.includes(r.centre.type) && r.centre.seats_status !== 'full'
    && ((r.centre.district === a.district && !r.far) || r.centre.id === NATIONAL_OPEN_SCHOOL))?.centre;

  if (best) {
    const national = best.id === NATIONAL_OPEN_SCHOOL;
    const near = areaMatch(best, a.district, a.area_text) === 'near';
    return done({
      kind: 'centre', centre: best, where_ur: best.name_ur, area_ur: best.area_ur ?? undefined,
      tags_ur: [best.women_only && 'صرف خواتین', best.is_free && 'مفت'].filter(Boolean) as string[],
      place_why: national ? 'یہاں گھر بیٹھے پڑھ سکتی ہیں' : near ? 'یہ آپ کے علاقے میں ہے' : 'یہ آپ کے ضلع میں ہے',
      todo_ur: best.contact_phone ? `پہلے فون کریں، پھر جائیں۔ ${ASK}` : `مرکز جا کر ${ASK}`,
    });
  }

  const byId = (id?: string) => (id ? all.find((c) => c.id === `nchd-${id}` && c.status === 'active') : undefined);
  const office = byId(a.district) ?? byId(districtByKey(a.district)?.office) ?? byId('hq');
  if (office) {
    return done({
      kind: 'office', centre: office, where_ur: office.name_ur, area_ur: office.area_ur ?? undefined, tags_ur: [],
      place_why: 'آپ کے قریب کا مرکز ابھی ہماری فہرست میں نہیں، یہ دفتر بتا سکتا ہے',
      todo_ur: 'ابھی جائیں نہیں، صرف فون کریں۔ پوچھیں: میرے قریب مرکز کہاں ہے؟',
    });
  }
  return done({ kind: 'none', where_ur: 'ابھی کوئی مرکز نہیں ملا', tags_ur: [], todo_ur: 'مدد کا بٹن دبائیں۔' });
}
