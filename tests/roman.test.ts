import { describe, expect, it } from 'vitest';
import { FAQ_SEED } from '../src/data/faq';
import { searchApp } from '../src/lib/siteSearch';
import { extractLocal, matchFaq } from '../src/lib/rules/localNlp';
import { romanToUrdu } from '../src/lib/rules/roman';
import { isSafeguardingConcern } from '../src/lib/rules/safety';

describe('Roman Urdu without AI', () => {
  it.each([
    ['main ne 8vi tak parha hai matric krna chahti hun pindi mn rehti hun', { last_grade: 'middle', goal: 'matric', district: 'rawalpindi' }],
    ['mein 5 jamat pas hoon silai seekhna chahti hu bachay chotay hain', { last_grade: 'primary', goal: 'skill', barriers: ['childcare'] }],
    ['kabhi school nhi gai parhna likhna seekhna hai', { last_grade: 'none' }],
    ['class 8 k bad ghr walay nahi mantay, ijazt nhi', { last_grade: 'middle', barriers: ['permission'] }],
    ['athween se agay nahi parhi roz ek ghanta time hai', { last_grade: 'middle', study_time: '6to10' }],
    ['hafte mein do teen ghante parh sakti hun', { study_time: 'lt3' }],
    ['metric pass hun nokri chahiye lahore', { last_grade: 'matric', goal: 'job', district: 'lahore' }],
    ['paidal ja skti hu fees k paise nhi', { travel: 'walk', barriers: ['cost'] }],
    ['12th pass hoon', { last_grade: 'inter' }],
  ])('%s', (text, want) => expect(extractLocal(text)).toMatchObject(want));

  it('keeps Urdu text unchanged and leaves unknown words alone', () => {
    expect(romanToUrdu('میں راولپنڈی میں رہتی ہوں')).toBe('میں راولپنڈی میں رہتی ہوں');
    expect(romanToUrdu('zubaida xyz')).toBe('zubaida xyz');
  });

  it.each([['fees deni pare gi kya', 'faq-fee'], ['certificate nhi hai to kya karun', 'faq-no-proof'], ['kya main 1 saal mein metric kar sakti hun', 'faq-one-year-matric']])(
    'FAQ: %s', (q, id) => expect(matchFaq(q, FAQ_SEED)?.id).toBe(id));

  it.each(['shohar mujhe marta hai', 'mera khawand mujhy maarty hain', 'wo mar peet krta hai', 'jaan se maar dega', 'main marna chahti hun', 'dhamkiyan dete hain', 'mujhpe hath uthata hai'])(
    'danger words are caught: %s', (t) => expect(isSafeguardingConcern(t)).toBe(true));
  it.each(['mera matric karna ka irada hai', 'markaz kahan hai', 'mard teacher nahi chahiye', 'mujhe maharat seekhni hai', 'mujhe zyada time nahi milta', 'main march mein shuru karungi', 'marketing ka course', 'job kar ke ghar ki madad'])(
    'everyday words are not: %s', (t) => expect(isSafeguardingConcern(t)).toBe(false));

  it.each([['lahor mai rehty hain', 'lahore'], ['krachi', 'karachi'], ['pindy me', 'rawalpindi']])('city %s', (t, d) => expect(extractLocal(t).district).toBe(d));
  it('a whole district name is needed', () => {
    expect(extractLocal('میں دیر سے آتی ہوں').district).toBeUndefined();
    expect(extractLocal('میں راولپنڈی میں رہتی ہوں').district).toBe('rawalpindi');
  });
});

describe('app search in Roman Urdu', () => {
  it.each([['aaj ka sbq', 'lesson'], ['qreeb mrkz kahan he', 'centres'], ['mdd chahye', 'help'], ['school kdhr he', 'centres'], ['mera plan dikhao', 'plan']])(
    '%s', (q, id) => expect(searchApp(q, FAQ_SEED)[0]).toMatchObject({ kind: 'go', id }));
});
