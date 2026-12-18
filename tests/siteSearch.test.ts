import { describe, expect, it } from 'vitest';
import { FAQ_SEED } from '../src/data/faq';
import { clearWinner, searchApp } from '../src/lib/siteSearch';

const top = (q: string, hasPathway = true) => clearWinner(searchApp(q, FAQ_SEED, { hasPathway }))?.to ?? null;

describe('app search (text + voice)', () => {
  const CASES: [string, string][] = [
    ['میرا آج کا سبق کھولیں', '/learn?play=next'],
    ['mera aaj ka sabaq kholen', '/learn?play=next'],
    ['مرکز کیسے ڈھونڈوں', '/centres'],
    ['markaz kaise dhoondhon', '/centres'],
    ['میرا پلان دکھائیں', '/plan'],
    ['mujhe madad chahiye', '#help'],
    ['میرا ڈیٹا ختم کریں', '/privacy'],
    ['PIN بھول گئی لاگ ان', '/login'],
    ['لاہور میں مرکز', '/centres?d=lahore'],
  ];
  for (const [q, to] of CASES) it(`${q} -> ${to}`, () => expect(top(q)).toBe(to));

  it('sends "my path" to start when there is no pathway yet', () => {
    expect(top('میرا راستہ', false)).toBe('/start');
  });

  it('short keys do not match inside other words', () => {
    // "اپنا" and "پنجاب" contain "پن" but must not suggest the PIN login screen
    expect(searchApp('اپنا پنجاب', FAQ_SEED).some((h) => h.id === 'login')).toBe(false);
  });

  it('finds approved FAQ answers', () => {
    const hits = searchApp('کیا فیس دینی پڑے گی', FAQ_SEED);
    expect(hits.some((h) => h.kind === 'faq')).toBe(true);
  });

  it('ignores Arabic letter variants and diacritics', () => {
    expect(top('مركز')).toBe('/centres'); // Arabic kaf
  });

  it('short FAQ tags must be whole words ("kaise" is not "ai")', () => {
    expect(searchApp('markaz kaise dhoondhon', FAQ_SEED).some((h) => h.kind === 'faq' && h.q_ur.includes('AI'))).toBe(false);
  });
});
