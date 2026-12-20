/* Microphone permission. Once someone taps "Block", no website can make the browser ask again:
 * so we ask on every tap while the browser still allows it, and otherwise show how to switch it back on. */

export type MicPermission = 'granted' | 'denied' | 'prompt' | 'unknown';
export type MicPlace = 'inapp' | 'ios' | 'installed' | 'android' | 'desktop';
/** ask = the popup was closed, we may ask again · blocked = off for this site · phone = off for the whole browser · missing / busy = the device */
export type MicProblem = 'ask' | 'blocked' | 'phone' | 'missing' | 'busy';

const status = async (): Promise<PermissionStatus | null> => {
  try { return await navigator.permissions.query({ name: 'microphone' as PermissionName }); } catch { return null; }
};

export const micPermission = async (): Promise<MicPermission> => (await status())?.state ?? 'unknown';

/** Tells us the moment she switches the microphone on in the browser's settings. Returns an unsubscribe function. */
export function watchMic(onGranted: () => void): () => void {
  let off = false;
  let st: PermissionStatus | null = null;
  const check = async () => { if ((await micPermission()) === 'granted' && !off) onGranted(); };
  const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
  void status().then((s) => { if (s && !off) { st = s; s.addEventListener('change', check); } });
  document.addEventListener('visibilitychange', onVisible);
  return () => { off = true; st?.removeEventListener('change', check); document.removeEventListener('visibilitychange', onVisible); };
}

/** Which of our cases is this getUserMedia error? null = not a microphone problem. */
export function micProblem(err: { name?: string; message?: string }, perm: MicPermission): MicProblem | null {
  switch (err.name) {
    case 'NotFoundError': case 'OverconstrainedError': return 'missing';
    case 'NotReadableError': case 'AbortError': return 'busy';
    case 'SecurityError': return 'blocked';
    case 'NotAllowedError':
      // the site is allowed, but Android / Windows does not let the browser itself use the microphone
      if (perm === 'granted' || /system/i.test(err.message ?? '')) return 'phone';
      return perm === 'prompt' || (perm === 'unknown' && /dismiss/i.test(err.message ?? '')) ? 'ask' : 'blocked';
    default: return null;
  }
}

export function micPlace(ua: string, installed: boolean, touchPoints = 0): MicPlace {
  if (/FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(ua)) return 'inapp';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return installed ? 'installed' : 'android';
  return 'desktop';
}

export const currentPlace = (): MicPlace =>
  micPlace(navigator.userAgent, window.matchMedia?.('(display-mode: standalone)').matches ?? false, navigator.maxTouchPoints);

export interface MicStep { emoji: string; text: string; en?: string }

export function micSteps(place: MicPlace, problem: MicProblem): MicStep[] {
  if (problem === 'ask') return [{ emoji: '👇', text: 'نیچے سبز بٹن دبائیں' }, { emoji: '✅', text: 'پھر اجازت دیں', en: 'Allow' }];
  if (problem === 'missing') return [{ emoji: '🎧', text: 'اس فون یا کمپیوٹر میں مائیک نہیں ملا۔ مائیک والا ہیڈفون لگائیں۔' }];
  if (problem === 'busy') return [{ emoji: '📞', text: 'مائیک کسی اور کام میں ہے۔ کال یا دوسری ایپ بند کریں۔' }];
  if (place === 'inapp') return [{ emoji: '⋮', text: 'اوپر تین نقطے دبائیں' }, { emoji: '🌐', text: 'کروم میں کھولیں', en: 'Open in Chrome' }, { emoji: '🎤', text: 'وہاں مائیک کا بٹن دبائیں' }];
  if (place === 'ios') return [{ emoji: '⚙️', text: 'فون کی سیٹنگ کھولیں', en: 'Settings' }, { emoji: '🌐', text: 'اپنا براؤزر چنیں', en: 'Safari / Chrome' }, { emoji: '🎤', text: 'مائیک کی اجازت دیں', en: 'Microphone → Allow' }];
  if (problem === 'phone' && place === 'desktop') return [{ emoji: '⚙️', text: 'کمپیوٹر کی سیٹنگ کھولیں', en: 'Settings → Privacy' }, { emoji: '🎤', text: 'مائیک چلا دیں', en: 'Microphone → On' }];
  if (problem === 'phone') return [{ emoji: '⚙️', text: 'فون کی سیٹنگ کھولیں', en: 'Settings → Apps → Chrome' }, { emoji: '🔑', text: 'اجازتیں دبائیں', en: 'Permissions' }, { emoji: '🎤', text: 'مائیک کی اجازت دیں', en: 'Microphone → Allow' }];
  if (place === 'installed') return [{ emoji: '📲', text: 'تعلیم برج کے آئیکن کو دبا کر رکھیں' }, { emoji: 'ℹ️', text: 'ایپ کی معلومات کھولیں', en: 'App info → Permissions' }, { emoji: '🎤', text: 'مائیک کی اجازت دیں', en: 'Microphone → Allow' }];
  return [{ emoji: '🔒', text: 'سب سے اوپر، ویب پتے کے ساتھ والا نشان دبائیں' }, ...(place === 'android' ? [{ emoji: '🔑', text: 'اجازتیں دبائیں', en: 'Permissions' }] : []), { emoji: '🎤', text: 'مائیک چلا دیں', en: 'Microphone → Allow' }];
}
