import { describe, expect, it } from 'vitest';
import { areaMatch, rankCentres } from '../src/lib/rules/directory';
import { decide } from '../src/lib/rules/engine';
import { buildGuide } from '../src/lib/rules/guide';
import type { Centre, IntakeAnswers } from '../src/lib/rules/types';

const now = new Date('2026-12-19');
const c = (id: string, area_ur: string | null, x: Partial<Centre> = {}): Centre => ({
  id, name_ur: id, type: 'vocational', province: 'punjab', district: 'rawalpindi', area_ur, contact_phone: '051-1234567',
  source: 'manual', last_verified: '2026-12-01', status: 'active', ...x,
});
const office = c('nchd-rawalpindi', null, { type: 'nchd_office' });
const city = c('city', 'راولپنڈی شہر، مری روڈ', { women_only: true, is_free: true });
const gujar = c('gujar', 'گوجر خان، مندرہ');
const nowhere = c('unknown', null);
const me: IntakeAnswers = { last_grade: 'middle', evidence: 'yes', reading: 'good', goal: 'skill', province: 'punjab', district: 'rawalpindi', area_text: 'گوجر خان', travel: 'walk' };

describe('travel decides the order', () => {
  const rank = (travel: IntakeAnswers['travel']) => rankCentres([city, gujar, nowhere, office], { district: 'rawalpindi', province: 'punjab', area_text: 'گوجر خان', travel, types: ['vocational'], barriers: ['cost', 'safety'] }, now);
  it('on foot: her area leads, even over a free women-only centre elsewhere', () => {
    for (const t of ['walk', 'home'] as const) {
      const r = rank(t);
      expect(r[0].centre.id).toBe('gujar');
      expect(r.filter((x) => x.far).map((x) => x.centre.id)).toEqual(['city']);
    }
  });
  it('by bus nothing is marked far', () => expect(rank('bus').some((x) => x.far)).toBe(false));
  it('never guesses "far"', () => {
    expect(areaMatch(nowhere, 'rawalpindi', 'گوجر خان')).toBe('unknown');
    expect(areaMatch(city, 'rawalpindi', undefined)).toBe('unknown');
    expect(areaMatch(city, 'rawalpindi', 'میرا محلہ')).toBe('unknown');
    expect(areaMatch(office, 'rawalpindi', 'گوجر خان')).toBe('unknown');
  });
});

describe('where / why / what to do', () => {
  const go = (a: IntakeAnswers, all = [city, gujar, office]) => buildGuide(decide(a), a, all, now);
  it('names the centre in her own area and says why', () => {
    const g = go(me);
    expect(g.centre?.id).toBe('gujar');
    expect(g.why_ur).toContain('یہ آپ کے علاقے میں ہے');
    expect(g.say_ur).toContain('کیوں؟');
  });
  it('on foot with only far centres: office by phone, not a far centre', () => expect(go(me, [city, office]).kind).toBe('office'));
  it('by bus the city centre is fine', () => expect(go({ ...me, travel: 'bus' }, [city, office]).centre?.id).toBe('city'));
  it('never sends her to pending, full or wrong-type places', () => {
    const bad = [{ ...gujar, status: 'pending' as const }, { ...gujar, id: 'full', seats_status: 'full' as const }, { ...gujar, id: 'lit', type: 'literacy' as const }];
    expect(go(me, [...bad, office]).kind).toBe('office');
  });
  it('home learner starts from home; no eighth-grade proof goes to the old school', () => {
    expect(go({ last_grade: 'none', goal: 'literacy', travel: 'home', district: 'rawalpindi' }).kind).toBe('home');
    expect(go({ ...me, evidence: 'no', goal: 'matric' }).kind).toBe('school');
  });
  it('still answers with no data at all', () => expect(go({}, []).kind).toBe('none'));
});
