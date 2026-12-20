/* Directory ranking + freshness (PRD §5.5, freshness window decision: 90 days stale / 180 days hidden). */
import { withUrdu } from './roman.js';
import { districtByKey } from '../../data/areas.js';
import { tehsilOf } from './places.js';
import type { Barrier, Centre, CentreType, Travel } from './types.js';

export const STALE_DAYS = 90;
export const EXPIRE_DAYS = 180;

export const CENTRE_TYPE_UR: Record<CentreType, string> = {
  literacy: 'خواندگی مرکز',
  nfe: 'غیر رسمی تعلیم (NFE)',
  open_school: 'اوپن اسکولنگ',
  school: 'اسکول',
  vocational: 'ہنر / ووکیشنل',
  nchd_office: 'NCHD دفتر',
};

export const CENTRE_TYPE_EMOJI: Record<CentreType, string> = {
  literacy: '✍️', nfe: '📘', open_school: '🎓', school: '🏫', vocational: '🧵', nchd_office: '🏛️',
};

export type Freshness = { state: 'fresh' | 'stale' | 'expired' | 'unverified'; days: number | null; date: string | null };

export function freshness(c: Pick<Centre, 'last_verified' | 'source_checked'>, now = new Date()): Freshness {
  const date = c.last_verified ?? c.source_checked ?? null;
  if (!date) return { state: 'unverified', days: null, date: null };
  const days = Math.floor((now.getTime() - new Date(date).getTime()) / 86_400_000);
  const state = days > EXPIRE_DAYS ? 'expired' : days > STALE_DAYS ? 'stale' : c.last_verified ? 'fresh' : 'unverified';
  return { state, days, date };
}

export interface RankContext {
  province?: string;
  district?: string;
  area_text?: string;
  types?: CentreType[];
  barriers?: Barrier[];
  travel?: Travel;
  query?: string;
  typeFilter?: CentreType | null;
  freeOnly?: boolean;
  womenOnly?: boolean;
}

export interface Ranked { centre: Centre; score: number; why_ur: string[]; fresh: Freshness; far: boolean }

const norm = (s: string) => s.toLowerCase().replace(/[ً-ٰٟ]/g, '').trim();

/** near = in her own area; far = certainly elsewhere. Anything we cannot place is 'unknown', never guessed as far. */
export function areaMatch(c: Pick<Centre, 'district' | 'area_ur' | 'type'>, district?: string, area?: string): 'near' | 'far' | 'unknown' {
  if (!district || c.type === 'nchd_office') return 'unknown'; // offices are phone contacts, distance does not matter
  if (c.district && c.district !== district) return 'far';
  if (!area || !c.area_ur) return 'unknown';
  const where = norm(c.area_ur);
  if (where.includes(norm(area))) return 'near';
  const tehsil = tehsilOf(area) ?? area; // Mandra lies in Gujar Khan
  if (tehsil !== area && where.includes(norm(tehsil))) return 'near';
  const known = districtByKey(district)?.subAreas ?? [];
  return known.includes(tehsil) && known.some((a) => a !== tehsil && where.includes(norm(a))) ? 'far' : 'unknown';
}

export function rankCentres(all: Centre[], ctx: RankContext, now = new Date()): Ranked[] {
  const tokens = ctx.query ? norm(withUrdu(ctx.query)).split(/\s+/).filter((t) => t.length > 1) : [];
  const out: Ranked[] = [];

  for (const c of all) {
    if (c.status !== 'active') continue;
    if (ctx.typeFilter && c.type !== ctx.typeFilter) continue;
    if (ctx.freeOnly && !c.is_free) continue;
    if (ctx.womenOnly && !c.women_only) continue;

    const fresh = freshness(c, now);
    const sameDistrict = !!ctx.district && c.district === ctx.district;
    const sameProvince = !!ctx.province && c.province === ctx.province;
    const isHQ = c.id === 'nchd-hq';
    // expired listings are hidden, except the NCHD fallback contacts for the learner's own area
    if (fresh.state === 'expired' && !(c.type === 'nchd_office' && (sameDistrict || isHQ))) continue;

    let score = 0;
    const why: string[] = [];
    if (sameDistrict) { score += 50; why.push('آپ کے ضلع میں'); }
    else if (sameProvince) { score += 12; why.push('آپ کے صوبے میں'); }
    else if (isHQ) score += 4;
    else if (ctx.district || ctx.province) score -= 30;

    // how far she can go: on foot / home only -> her own area must lead; rickshaw -> strong preference; bus -> mild
    const place = areaMatch(c, ctx.district, ctx.area_text);
    const onFoot = ctx.travel === 'walk' || ctx.travel === 'home';
    if (place === 'near') { score += onFoot ? 75 : ctx.travel === 'rickshaw' ? 30 : 20; why.push('آپ کے علاقے کے قریب'); }
    if (ctx.area_text && c.area_ur && norm(c.area_ur).includes(norm(ctx.area_text))) score += 10; // her own neighbourhood before the rest of the tehsil
    const far = onFoot && place === 'far';
    if (far) score -= 25;

    const ti = ctx.types?.indexOf(c.type) ?? -1;
    if (ti >= 0 && c.type !== 'nchd_office') { score += 30 - ti * 3; why.push('آپ کے راستے کے لیے موزوں'); }
    if (c.type === 'nchd_office') { score -= 8; why.push('یہاں سے قریبی خواندگی مراکز کا پتا کریں'); }

    if (ctx.barriers?.includes('cost') && c.is_free) { score += 10; why.push('مفت'); }
    if ((ctx.barriers?.includes('safety') || ctx.barriers?.includes('permission')) && c.women_only) { score += 10; why.push('صرف خواتین کے لیے'); }
    if (fresh.state === 'fresh') { score += 8; why.push('حال ہی میں تصدیق شدہ'); }
    if (fresh.state === 'stale') score -= 15;
    if (c.seats_status === 'full') score -= 10;
    if (!c.contact_phone) score -= 12; // she cannot phone before going

    if (tokens.length) {
      const hay = norm([c.name_ur, c.name_en, c.area_ur, c.eligibility_ur, c.address, c.women_friendly_ur].filter(Boolean).join(' '));
      const hits = tokens.filter((t) => hay.includes(t)).length;
      if (!hits) continue;
      score += hits * 20;
      why.push('آپ کی تلاش سے ملتا ہے');
    }

    out.push({ centre: c, score, why_ur: why, fresh, far });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Basic data-quality checks for the admin (PRD §5.7). AI adds call scripts on top. */
export interface DQFlag { centre_id: string; kind: 'missing' | 'stale' | 'expired' | 'duplicate' | 'phone'; detail_ur: string }

export const PK_PHONE = /^(0?3\d{2}-?\d{7}|0\d{2,4}-?\d{6,8}|\+?92\d{9,11}|1\d{2,3})$/;

const FIELD_UR: Record<string, string> = { contact_phone: 'فون', district: 'ضلع', timing_ur: 'اوقات', eligibility_ur: 'شرائط', cost_ur: 'فیس' };

export function dataQualityFlags(all: Centre[], now = new Date()): DQFlag[] {
  const flags: DQFlag[] = [];
  const seenPhone = new Map<string, string>();
  const seenName = new Map<string, string>();
  for (const c of all) {
    if (c.status === 'hidden') continue;
    const missing = (['contact_phone', 'district', 'timing_ur', 'eligibility_ur'] as const).filter((k) => !c[k]);
    if (c.type !== 'nchd_office' && c.is_free == null && !c.cost_ur) missing.push('cost_ur' as never);
    if (missing.length) flags.push({ centre_id: c.id, kind: 'missing', detail_ur: `خالی خانے: ${missing.map((k) => FIELD_UR[k] ?? k).join('، ')}` });
    const f = freshness(c, now);
    if (f.state === 'expired') flags.push({ centre_id: c.id, kind: 'expired', detail_ur: `${f.days} دن سے تصدیق نہیں — طالبات سے چھپا ہوا` });
    else if (f.state === 'stale') flags.push({ centre_id: c.id, kind: 'stale', detail_ur: `${f.days} دن پرانی تصدیق` });
    else if (f.state === 'unverified') flags.push({ centre_id: c.id, kind: 'stale', detail_ur: 'فون پر تصدیق ابھی باقی ہے' });
    if (c.contact_phone) {
      const digits = c.contact_phone.replace(/[\s-]/g, '');
      if (!PK_PHONE.test(digits)) flags.push({ centre_id: c.id, kind: 'phone', detail_ur: `فون نمبر مشکوک لگتا ہے: ${c.contact_phone}` });
      const dupKey = `${digits}|${c.district}`;
      if (seenPhone.has(dupKey) && c.type !== 'nchd_office') flags.push({ centre_id: c.id, kind: 'duplicate', detail_ur: `یہی نمبر ایک اور مرکز پر بھی ہے (${seenPhone.get(dupKey)})` });
      seenPhone.set(dupKey, c.name_ur);
    }
    const nk = `${norm(c.name_ur)}|${c.district}`;
    if (seenName.has(nk)) flags.push({ centre_id: c.id, kind: 'duplicate', detail_ur: 'اسی نام کا مرکز اسی ضلع میں پہلے سے موجود ہے' });
    seenName.set(nk, c.id);
  }
  return flags;
}
