/** "0300-1234567" -> "923001234567" for wa.me links (null if not a mobile number) */
export function toIntl(phone?: string | null): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(2);
  if (/^03\d{9}$/.test(d)) return `92${d.slice(1)}`;
  if (/^923\d{9}$/.test(d)) return d;
  return null;
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const waHref = (phone: string | null, text?: string) =>
  `https://wa.me/${phone ?? ''}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const FACILITATOR_PHONE = (import.meta.env.VITE_FACILITATOR_PHONE as string | undefined) || '';
export const FACILITATOR_WHATSAPP = toIntl((import.meta.env.VITE_FACILITATOR_WHATSAPP as string | undefined) || FACILITATOR_PHONE);
