import { createHmac } from 'node:crypto';
import { HttpError } from './http.js';

function pepper(): string {
  const p = process.env.PIN_PEPPER;
  if (!p || p.length < 16) throw new HttpError(503, 'PIN_PEPPER not configured', { code: 'not_configured' });
  return p;
}

const hmac = (s: string) => createHmac('sha256', pepper()).update(s).digest('base64url');

/** 03xx-xxxxxxx / 3xxxxxxxxx / +92 3xx... -> 923xxxxxxxxx (Pakistani mobile only) */
export function normalizePhone(input: string): string | null {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(2);
  if (/^03\d{9}$/.test(d)) return `92${d.slice(1)}`;
  if (/^923\d{9}$/.test(d)) return d;
  if (/^3\d{9}$/.test(d)) return `92${d}`;
  return null;
}

export const phoneHash = (phone: string) => hmac(`phone:${phone}`);
/** synthetic login email — contains no phone digits */
export const learnerEmail = (hash: string) => `l${hash.slice(0, 22).toLowerCase().replace(/[^a-z0-9]/g, 'x')}@learners.taleembridge.app`;
/** password derived from the stored phone hash + PIN, so staff can reset a PIN without knowing the phone */
export const learnerPassword = (hash: string, pin: string) => `${hmac(`pin:${hash}:${pin}`)}Aa1!`;

export function validPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin) && !['0000', '1111', '1234', '4321', '2222', '9999'].includes(pin);
}
