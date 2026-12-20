import { describe, expect, it } from 'vitest';
import { rankCentres } from '../src/lib/rules/directory';
import { extractLocal } from '../src/lib/rules/localNlp';
import { findPlace, settlePlace } from '../src/lib/rules/places';
import type { Centre } from '../src/lib/rules/types';

describe('"I live in …" -> district', () => {
  it.each([
    ['میں ٹیکسلا میں رہتی ہوں', 'rawalpindi', 'ٹیکسلا'],
    ['main gujar khan mein rehti hun', 'rawalpindi', 'گوجر خان'],
    ['mein gujjar khan rehti hon', 'rawalpindi', 'گوجر خان'],
    ['میں مندرہ میں رہتی ہوں', 'rawalpindi', 'مندرہ'],
    ['main kotli sattian se hun', 'murree', 'کوٹلی ستیاں'],
    ['میں کوٹلی ستیاں سے ہوں', 'murree', 'کوٹلی ستیاں'],
    ['میں مری میں رہتی ہوں', 'murree', 'مری'],
    ['main murree mein rehti hun', 'murree', 'مری'],
    ['راولپنڈی میں مری روڈ پر رہتی ہوں', 'rawalpindi', 'مری روڈ'],
    ['میں راولپنڈی میں ڈھوک سیداں میں رہتی ہوں', 'rawalpindi', 'ڈھوک سیداں'],
    ['pindi mein saddar mein rehti hun', 'rawalpindi', 'صدر'],
    ['main bara kahu mein rehti hun', 'islamabad', 'بہارہ کہو'],
    ['میں نوشہرہ ورکاں میں رہتی ہوں', 'gujranwala', 'نوشہرہ ورکاں'],
  ])('%s', (text, district, area) => expect(findPlace(text)).toMatchObject({ district, area_text: area }));

  it('district only, and no guessing', () => {
    expect(findPlace('میں ملتان میں رہتی ہوں')).toEqual({ province: 'punjab', district: 'multan' });
    expect(findPlace('میں کوٹلی میں رہتی ہوں').district).toBe('kotli');
    for (const t of ['میں صدر میں رہتی ہوں', 'میں دیر سے آتی ہوں', 'mari shadi ho gai', 'میں ٹیکسلا سے ہوں اور اب کھاریاں میں رہتی ہوں', 'main parhna chahti hun', 'wah kya baat hai']) expect(findPlace(t)).toEqual({});
  });
  it('works without AI, and corrects the AI when it knows the town but not the district', () => {
    expect(extractLocal('main taxila mein rehti hun, silai seekhni hai')).toMatchObject({ district: 'rawalpindi', area_text: 'ٹیکسلا', goal: 'skill' });
    expect(settlePlace({ area_text: 'ٹیکسیلا', goal: 'skill' }, 'یہاں قریب')).toMatchObject({ province: 'punjab', district: 'rawalpindi', area_text: 'ٹیکسلا' });
    expect(settlePlace({ district: 'kotli' }, 'میں کوٹلی ستیاں سے ہوں').district).toBe('murree');
    expect(settlePlace({ goal: 'skill' }, 'سلائی سیکھنی ہے')).toEqual({ goal: 'skill' });
  });
});

describe('nearest centres first', () => {
  const c = (id: string, district: string, area_ur: string): Centre => ({ id, name_ur: id, type: 'vocational', province: 'punjab', district, area_ur, contact_phone: '051-1234567', is_free: null, women_only: true, status: 'active', source_checked: '2026-12-01' }) as unknown as Centre;
  const all = [c('city', 'rawalpindi', 'راولپنڈی شہر، کرتارپورہ'), c('cantt', 'rawalpindi', 'راولپنڈی کینٹ، ڈھوک سیداں'), c('taxila', 'rawalpindi', 'ٹیکسلا'), c('gujar', 'rawalpindi', 'گوجر خان'), c('mandra', 'rawalpindi', 'گوجر خان، مندرہ'), c('kotli', 'murree', 'کوٹلی ستیاں'), c('murree', 'murree', 'مری، سنی بینک')];
  it.each([['میں ٹیکسلا میں رہتی ہوں', ['taxila']], ['main gujar khan mein rehti hun', ['gujar', 'mandra']], ['مندرہ', ['mandra', 'gujar']], ['میں مری میں رہتی ہوں', ['murree', 'kotli']], ['راولپنڈی ڈھوک سیداں', ['cantt']]])('%s', (text, first) => {
    for (const travel of [undefined, 'walk', 'bus'] as const) {
      const ids = rankCentres(all, { ...findPlace(text), travel, types: ['vocational'] }, new Date('2026-12-20')).map((r) => r.centre.id);
      expect(ids.slice(0, first.length)).toEqual(first);
    }
  });
});
