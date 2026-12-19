/* Rawalpindi + Murree institutes for women, copied from official websites on 2026-12-19.
 *   npx tsx scripts/add-rawalpindi-institutes.ts          -> add missing ones as "pending" (never overwrites)
 *   npx tsx scripts/add-rawalpindi-institutes.ts --clear  -> remove the ones still pending
 * An admin phones each centre, then approves it in /admin/centres. Fees are not published, so is_free stays empty. */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const db = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const TEVTA = 'https://portal.tevta.gop.pk/rpt_zonedistrictcitygenderwiseInst_V11.aspx?s=300';
const PVTC = 'https://pvtc.gop.pk/VTIsNetwork.aspx';
const ASK_FEE = 'فیس مرکز سے پوچھیں';
const NOTE = 'WEB-2026-12-19: سرکاری ویب سائٹ سے لیا گیا۔ منظوری سے پہلے فون کر کے فیس، داخلہ، اوقات اور کورس کی تصدیق کریں۔';

type Row = [id: string, name_ur: string, name_en: string, district: string, area_ur: string, address: string, phone: string, courses?: string];
// Women's institutes, marked (W) in TEVTA's list
const tevta: Row[] = [
  ['kartarpura', 'گورنمنٹ ووکیشنل انسٹی ٹیوٹ (خواتین)، کرتارپورہ', 'Govt. Vocational Training Institute (W), Kartarpura', 'rawalpindi', 'راولپنڈی شہر، کرتارپورہ', 'House No. O/635, Kartarpura, Rawalpindi City', '051-5761281'],
  ['dhoke-syedan', 'گورنمنٹ ٹیکنیکل انسٹی ٹیوٹ (خواتین)، ڈھوک سیداں', 'Govt. Technical Training Institute (W), Dhoke Syedan', 'rawalpindi', 'راولپنڈی کینٹ، ڈھوک سیداں', 'Dhoke Syedan, Girja Road, Rawalpindi', '051-5681763'],
  ['taxila', 'گورنمنٹ ووکیشنل انسٹی ٹیوٹ (خواتین)، ٹیکسلا', 'Govt. Vocational Training Institute (W), Taxila', 'rawalpindi', 'ٹیکسلا', 'Muhallah Geela Khurd, near NADRA office, HMC Road, Taxila', '051-4941077'],
  ['gujar-khan', 'گورنمنٹ ووکیشنل انسٹی ٹیوٹ (خواتین)، گوجر خان', 'Govt. Vocational Training Institute (W), Gujar Khan', 'rawalpindi', 'گوجر خان', 'D-128, Housing Scheme-1, near Hamid Hospital, Gujar Khan', '051-3512566'],
  ['gujar-khan-abad', 'گورنمنٹ ووکیشنل انسٹی ٹیوٹ (خواتین) ABAD، گوجر خان', 'Govt. Vocational Training Institute (W) (ABAD), Gujar Khan', 'rawalpindi', 'گوجر خان، جی ٹی روڈ', 'Ward No. 15, near Masjid Raja Karam Khan, G.T. Road, Gujar Khan', '051-3512566'],
  ['mandra', 'گورنمنٹ ووکیشنل انسٹی ٹیوٹ (خواتین)، مندرہ', 'Govt. Vocational Training Institute (W) (ABAD), Mandra', 'rawalpindi', 'گوجر خان، مندرہ', 'G.T. Road, Mandra, District Rawalpindi', '051-3592598'],
  ['kahuta', 'گورنمنٹ ووکیشنل انسٹی ٹیوٹ (خواتین)، کہوٹہ', 'Govt. Vocational Training Institute (W) (ABAD), Kahuta', 'rawalpindi', 'کہوٹہ', 'Arshad Plaza (NBP), Pindi Road, Kahuta', '051-3312307'],
  ['kallar-syedan', 'گورنمنٹ ٹیکنیکل سینٹر (خواتین)، کلر سیداں', 'Govt. Technical Training Centre (W), Kallar Syedan', 'rawalpindi', 'کلر سیداں', 'Qasim Market, Rawalpindi Road, Kallar Syedan', '051-3570605'],
  ['kotli-sattian', 'گورنمنٹ ٹیکنیکل سینٹر (خواتین)، کوٹلی ستیاں', 'Govt. Technical Training Centre (W), Kotli Sattian', 'murree', 'کوٹلی ستیاں', 'Police Station Road, near D-Market, Kotli Sattian', '051-3356114'],
  ['murree', 'گورنمنٹ ٹیکنیکل انسٹی ٹیوٹ (خواتین)، مری', 'Govt. Technical Training Institute (W) (ABAD), Murree', 'murree', 'مری، کشمیر پوائنٹ', 'Hudson Lodge, Kashmir Point, Murree', '051-3413071'],
];
// Mixed institutes; only the trades most relevant here are named
const pvtc: Row[] = [
  ['rawalpindi', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، مری روڈ', 'PVTC VTI Rawalpindi', 'rawalpindi', 'راولپنڈی شہر، مری روڈ', 'VTI Building, near Mareer Bridge, behind Jang Building, Murree Road, Rawalpindi', '051-9330314', 'بیوٹیشن، سلائی مشین، فیشن ڈیزائننگ، کمپیوٹر'],
  ['malkoka', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، ملکوکا', 'PVTC VTI Rawalpindi (Malkoka Campus)', 'rawalpindi', 'ملکوکا', 'Village Malkoka, P.O. Jaber Dervish, Rawalpindi', '051-9330314', 'کپڑوں کی سلائی'],
  ['adyala', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، اڈیالہ', 'PVTC VTI Adyala', 'rawalpindi', 'اڈیالہ روڈ', 'Ch. Abdul Hameed Market, Jabar Road, Gorakhpur Stop, Adyala Road, Rawalpindi', '051-5133348', 'بیوٹیشن، سلائی مشین، ہیلتھ کیئر، کمپیوٹر'],
  ['taxila', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، ٹیکسلا', 'PVTC VTI Taxila', 'rawalpindi', 'ٹیکسلا', 'Fatima Jinnah Avenue, opp. Wapda Grid Station, Jameelabad, Taxila', '051-4548294', 'بیوٹیشن، سلائی مشین، کمپیوٹر'],
  ['daultala', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، دولتالہ', 'PVTC VTI Daultala', 'rawalpindi', 'گوجر خان، دولتالہ', 'Alfalah Building, Morah Sarandaz, Tehsil Gujar Khan', '051-3599086', 'بیوٹیشن، کلینیکل اسسٹنٹ'],
  ['kallar-syedan', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، کلر سیداں', 'PVTC VTI Kallar Syedan', 'rawalpindi', 'کلر سیداں', 'Near Muhammadi Masjid, Raja Market, Shahbagh, Kallar Syedan', '051-4627235', 'سلائی مشین، کمپیوٹر'],
  ['kahuta', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، کہوٹہ', 'PVTC VTI Kallar Syedan (Kahuta Campus)', 'rawalpindi', 'کہوٹہ', 'House A-067/C, Mohallah Chahat, Pindi Kallar Bypass Road, Kahuta', '051-3312035', 'کپڑوں کی سلائی، کمپیوٹر'],
  ['murree', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، مری', 'PVTC VTI Murree', 'murree', 'مری، سنی بینک', 'Near BISP Office, opp. Abbasi Hospital, Sunny Bank Chowk, Murree', '051-3414673', 'کپڑوں کی سلائی، بیوٹیشن، ہیلتھ کیئر، کمپیوٹر'],
  ['alyot', 'پنجاب ووکیشنل انسٹی ٹیوٹ (PVTC)، علیوٹ', 'PVTC VTI Murree (Alyot Campus)', 'murree', 'علیوٹ', 'Dani Mor, near Main Bazar, Alyot', '051-3414673', 'کپڑوں کی سلائی، بیوٹیشن، کمپیوٹر'],
];
const build = (p: string, url: string, women: boolean) => ([id, name_ur, name_en, district, area_ur, address, contact_phone, courses]: Row) => ({
  id: `${p}-${id}`, name_ur, name_en, type: 'vocational', province: 'punjab', district, area_ur, address, contact_phone,
  eligibility_ur: courses ? `کورس: ${courses}۔ عمر 15 سے 40 سال؛ باقی شرائط مرکز سے پوچھیں۔` : 'کورس اور داخلے کی شرائط مرکز سے پوچھیں۔',
  cost_ur: ASK_FEE, is_free: null as boolean | null, women_only: women, source_url: url,
});
const rows = [
  ...tevta.map(build('tevta', TEVTA, true)),
  ...pvtc.map(build('pvtc', PVTC, false)),
  { id: 'aiou-main', name_ur: 'علامہ اقبال اوپن یونیورسٹی (گھر سے میٹرک)', name_en: 'Allama Iqbal Open University', type: 'open_school', province: 'ict', district: 'islamabad', area_ur: 'سیکٹر H-8', address: 'Sector H-8, Islamabad', contact_phone: '051-111112468', eligibility_ur: 'میٹرک اور ایف اے کے اوپن کورس۔ داخلے کی شرائط ہیلپ لائن سے پوچھیں۔', cost_ur: ASK_FEE, is_free: null, women_only: false, source_url: 'https://aiou.edu.pk/' },
  { id: 'behbud-rawalpindi', name_ur: 'بہبود ایسوسی ایشن، راولپنڈی', name_en: 'Behbud Association of Pakistan', type: 'vocational', province: 'punjab', district: 'rawalpindi', area_ur: 'راولپنڈی شہر، ٹیپو روڈ', address: 'NE-2D/1, Tipu Road, Rawalpindi (head office)', contact_phone: '051-5706627', eligibility_ur: 'خواتین کے لیے ہاتھ کی کڑھائی اور سلائی کی تربیت۔ قریبی سینٹر ہیڈ آفس سے پوچھیں۔', cost_ur: ASK_FEE, is_free: null, women_only: false, source_url: 'https://behbud.org/contact-us/' },
  { id: 'hashoo-hunar-rwp', name_ur: 'ہاشو ہنر، راولپنڈی', name_en: 'Hashoo Hunar Association', type: 'vocational', province: 'punjab', district: 'rawalpindi', area_ur: 'راولپنڈی شہر، سیٹلائٹ ٹاؤن', address: '53-A, Near Arshi Masjid, Iran Road, Satellite Town, Rawalpindi', contact_phone: '0303-9587134', eligibility_ur: 'کمپیوٹر، ہوٹل کا کام اور کاروبار کی تربیت۔ خواتین اور مرد دونوں۔ شرائط مرکز سے پوچھیں۔', cost_ur: ASK_FEE, is_free: null, women_only: false, source_url: 'https://www.hashoohunar.org/' },
  { id: 'sanatzar-rwp', name_ur: 'صنعت زار، راولپنڈی', name_en: 'District Industrial Home (Sanatzar)', type: 'vocational', province: 'punjab', district: 'rawalpindi', area_ur: 'راولپنڈی شہر، شمس آباد', address: 'Social Welfare Complex, Ghousia Chowk, Shamsabad, Rawalpindi', contact_phone: null, eligibility_ur: 'خواتین کے لیے سرکاری ہنر مرکز۔ کورس اور شرائط مرکز سے پوچھیں۔', cost_ur: ASK_FEE, is_free: null, women_only: true, source_url: 'https://skillingpakistan.gov.pk/institutes', admin_notes: NOTE + ' فون نمبر سرکاری ویب سائٹ پر نہیں ملا؛ 051-4840968 غیر تصدیق شدہ ہے، پہلے چیک کریں۔' },
  { id: 'idc-rozgar-rwp', name_ur: 'روزگار کالج (IDC)، راولپنڈی', name_en: 'IDC Rozgar College', type: 'vocational', province: 'punjab', district: 'rawalpindi', area_ur: 'پتا فون پر پوچھیں', address: null, contact_phone: '0300-9111244', eligibility_ur: 'خواتین کے لیے سلائی، بیوٹیشن، گرافک ڈیزائن اور کمپیوٹر۔', cost_ur: ASK_FEE, is_free: null, women_only: false, source_url: 'https://www.idcfoundation.pk/programs/rozgar-colleges', admin_notes: NOTE + ' یہ نمبر اسلام آباد ہیڈ آفس کا ہے؛ راولپنڈی کالج کا پتا پوچھیں۔' },
].map((r) => ({ admin_notes: NOTE, ...r, seats_status: 'unknown', source: 'manual', source_checked: '2026-12-19', status: 'pending' }));

const ids = rows.map((r) => r.id);
if (process.argv.includes('--clear')) {
  const { data, error } = await db.from('centres').delete().in('id', ids).eq('status', 'pending').select('id');
  if (error) throw error;
  console.log('removed', data.length);
} else {
  const { data, error } = await db.from('centres').upsert(rows, { onConflict: 'id', ignoreDuplicates: true }).select('id');
  if (error) throw error;
  console.log(`added ${data.length} of ${rows.length}`);
  const { data: chk } = await db.from('centres').select('district,type,status').in('id', ids);
  const n: Record<string, number> = {};
  for (const c of chk ?? []) { const k = `${c.district} ${c.type} ${c.status}`; n[k] = (n[k] ?? 0) + 1; }
  console.log(n);
  const anon = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: pub } = await anon.from('centres').select('id').in('id', ids);
  console.log('visible to learners:', pub?.length);
}
