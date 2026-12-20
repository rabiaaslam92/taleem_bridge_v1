import { describe, expect, it } from 'vitest';
import { micPlace, micProblem, micSteps } from '../src/lib/mic';

const deny = { name: 'NotAllowedError', message: 'Permission denied' };
const android = 'Mozilla/5.0 (Linux; Android 13; Infinix) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36';

describe('microphone permission', () => {
  it('asks again when the popup was only closed, shows steps when it was blocked', () => {
    expect(micProblem({ name: 'NotAllowedError', message: 'Permission dismissed' }, 'prompt')).toBe('ask');
    expect(micProblem(deny, 'denied')).toBe('blocked');
    expect(micProblem(deny, 'unknown')).toBe('blocked');
    expect(micProblem({ name: 'NotAllowedError', message: 'Permission denied by system' }, 'prompt')).toBe('phone');
    expect(micProblem(deny, 'granted')).toBe('phone');
  });
  it('tells device problems apart from other errors', () => {
    expect(micProblem({ name: 'NotFoundError' }, 'prompt')).toBe('missing');
    expect(micProblem({ name: 'NotReadableError' }, 'granted')).toBe('busy');
    expect(micProblem({ name: 'Error', message: 'empty' }, 'granted')).toBeNull();
  });
  it('recognises where the app is open', () => {
    expect(micPlace(android, false)).toBe('android');
    expect(micPlace(android, true)).toBe('installed');
    expect(micPlace(`${android} [FBAN/FB4A]`, false)).toBe('inapp');
    expect(micPlace('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari', false)).toBe('ios');
    expect(micPlace('Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari', false, 5)).toBe('ios');
    expect(micPlace('Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/140', false)).toBe('desktop');
  });
  it('always has one to three steps', () => {
    for (const place of ['inapp', 'ios', 'installed', 'android', 'desktop'] as const)
      for (const p of ['ask', 'blocked', 'phone', 'missing', 'busy'] as const) {
        const n = micSteps(place, p).length;
        expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(3);
      }
  });
});
