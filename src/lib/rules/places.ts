/* Town and neighbourhood names -> district. Rules, not AI: "میں ٹیکسلا میں رہتی ہوں" must always mean Rawalpindi district.
 * Only names that clearly belong to one district are listed. Names found in many cities (صدر، کینٹ، سٹی) need the district to be named too. */
import { DISTRICTS, districtByKey } from '../../data/areas.js';
import { hasRoman, light, romanToUrdu } from './roman.js';
import type { IntakeAnswers } from './types.js';

/** ur | roman spellings | tehsil it lies in (as written in our centre list) | anyCity = also a name elsewhere */
interface Town { district: string; ur: string; roman: string[]; sub?: string; anyCity?: boolean }
const T: Record<string, string[]> = {
  rawalpindi: ['ٹیکسلا|taxila,texila,taxilla,tiksla', 'ٹیکسیلا||ٹیکسلا', 'واہ کینٹ|wah cantt,wah cant,wah kent|ٹیکسلا', 'واہ|wah|ٹیکسلا|any',
    'گوجر خان|gujar khan,gujjar khan,gojar khan,gujarkhan,gujrkhan', 'گجر خان||گوجر خان', 'گوجرخان||گوجر خان', 'مندرہ|mandra,mandrah|گوجر خان', 'دولتالہ|daultala,dultala|گوجر خان',
    'کہوٹہ|kahuta,kahota,kahutta', 'کلر سیداں|kallar syedan,kalar syedan,kallar sayedan,kalar sayedan,kallar saidan', 'چکری|chakri||any', 'روات|rawat,rawaat',
    'ڈھوک سیداں|dhok syedan,dhoke syedan,dhok sayedan,dhok saidan|راولپنڈی کینٹ', 'کرتارپورہ|kartarpura|راولپنڈی شہر', 'شمس آباد|shamsabad|راولپنڈی شہر|any', 'اڈیالہ|adyala,adiala',
    'سیٹلائٹ ٹاؤن|satellite town,setlite town|راولپنڈی شہر|any', 'صدر|saddar,sadar|راولپنڈی کینٹ|any', 'مری روڈ|murree road,muree road|راولپنڈی شہر', 'ملکوکا|malkoka'],
  murree: ['کوٹلی ستیاں|kotli sattian,kotli satian,kotli satiyan,kotli sattiyan', 'علیوٹ|alyot,aliot', 'مری|murree,murri,muree', 'پھگواڑی|phagwari'],
  islamabad: ['بہارہ کہو|bhara kahu,bara kahu,barakahu,bharakahu', 'ترنول|tarnol', 'ترلائی|tarlai', 'گولڑہ|golra', 'سہالہ|sihala'],
  attock: ['حسن ابدال|hasan abdal,hassan abdal', 'فتح جنگ|fateh jang', 'پنڈی گھیب|pindi gheb', 'حضرو|hazro'],
  chakwal: ['کلر کہار|kallar kahar,kalar kahar', 'چوآ سیدن شاہ|choa saidan shah'],
  jhelum: ['دینہ|dina||any', 'سوہاوہ|sohawa', 'پنڈ دادن خان|pind dadan khan'],
  gujrat: ['کھاریاں|kharian', 'سرائے عالمگیر|sarai alamgir', 'لالہ موسیٰ|lala musa'],
  sialkot: ['ڈسکہ|daska', 'پسرور|pasrur', 'سمبڑیال|sambrial'],
  gujranwala: ['کامونکی|kamoke,kamoki', 'نوشہرہ ورکاں|nowshera virkan'],
  lahore: ['رائیونڈ|raiwind'], kasur: ['پتوکی|pattoki', 'چونیاں|chunian'],
  sheikhupura: ['مریدکے|muridke', 'فیروزوالہ|ferozewala'], okara: ['دیپالپور|depalpur,dipalpur', 'رینالہ خورد|renala khurd'], sahiwal: ['چیچہ وطنی|chichawatni'],
  faisalabad: ['جڑانوالہ|jaranwala', 'سمندری|samundri||any', 'تاندلیانوالہ|tandlianwala'], tobateksingh: ['گوجرہ|gojra', 'کمالیہ|kamalia'],
  khanewal: ['میاں چنوں|mian channu', 'کبیروالا|kabirwala'], multan: ['شجاع آباد|shujabad'], vehari: ['بورے والا|burewala', 'میلسی|mailsi'],
  bahawalpur: ['احمد پور شرقیہ|ahmedpur sharqia', 'حاصل پور|hasilpur', 'یزمان|yazman'], bahawalnagar: ['چشتیاں|chishtian', 'ہارون آباد|haroonabad', 'فورٹ عباس|fort abbas'],
  rahimyarkhan: ['صادق آباد|sadiqabad||any', 'لیاقت پور|liaquatpur'], sargodha: ['بھلوال|bhalwal', 'سلانوالی|sillanwali'], mandibahauddin: ['پھالیہ|phalia', 'ملکوال|malakwal'],
  narowal: ['شکر گڑھ|shakargarh'], hafizabad: ['پنڈی بھٹیاں|pindi bhattian'], jhang: ['شورکوٹ|shorkot'],
  karachi: ['لیاری|lyari', 'کورنگی|korangi', 'ملیر|malir', 'اورنگی|orangi', 'گلشن اقبال|gulshan iqbal||any'], hyderabad: ['لطیف آباد|latifabad', 'قاسم آباد|qasimabad'],
  sukkur: ['روہڑی|rohri'], nawabshah: ['نواب شاہ|nawab shah,nawabshah'], swat: ['مینگورہ|mingora'], abbottabad: ['حویلیاں|havelian'], mardan: ['تخت بھائی|takht bhai'],
  kech: ['تربت|turbat'], rawalakot: ['راولاکوٹ|rawalakot,rawlakot'],
};
const TOWNS: Town[] = Object.entries(T).flatMap(([district, list]) => list.map((row) => {
  const [ur, roman = '', sub, any] = row.split('|');
  return { district, ur, roman: roman.split(',').filter(Boolean).map((r) => r.split(' ').map(light).join(' ')), sub: sub || undefined, anyCity: any === 'any' };
})).sort((a, b) => b.ur.length - a.ur.length); // longest first: "مری روڈ" before "مری"

const pad = (s: string) => ` ${s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
/** different spellings of one town are stored under one name */
const canonical = (t: Town) => (t.sub && !t.roman.length ? t.sub : t.ur);

/** The tehsil a neighbourhood lies in, e.g. مندرہ -> گوجر خان. */
export const tehsilOf = (area?: string) => TOWNS.find((t) => t.ur === area)?.sub;

/** Where does she live? Reads Urdu or Roman Urdu; returns nothing rather than guessing. */
export function findPlace(raw: string): Pick<IntakeAnswers, 'province' | 'district' | 'area_text'> {
  const found: Town[] = [];
  // Roman towns first, and taken out of the sentence, so "kotli sattian" is not read as the district Kotli
  let words = raw.toLowerCase().replace(/['’`]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  if (hasRoman(raw)) {
    const key = words.map((w) => (/^[a-z]+$/.test(w) ? light(w) : w));
    for (const t of TOWNS) for (const r of t.roman) {
      const want = r.split(' ');
      const at = key.findIndex((_, k) => want.every((w, n) => key[k + n] === w));
      if (at >= 0) { found.push(t); key.fill('', at, at + want.length); words.fill('', at, at + want.length); break; }
    }
    words = words.filter(Boolean);
  }
  let ur = pad(romanToUrdu(words.join(' ')));
  for (const t of TOWNS) if (ur.includes(` ${t.ur} `)) { found.push(t); ur = ur.replaceAll(` ${t.ur} `, '  '); }
  // whole words only: "دیر سے" is not the district Dir
  const named = DISTRICTS.find((x) => ur.includes(` ${x.ur} `))
    ?? DISTRICTS.find((x) => { const first = x.ur.split(' ')[0]; return first.length >= 6 ? ur.includes(first) : first.length >= 4 && ur.includes(` ${first} `); });
  const sure = found.filter((t) => (named ? t.district === named.key : !t.anyCity));
  // two different places named and no district to settle it: leave it to the question screen
  const town = new Set(sure.map((t) => t.district)).size === 1 ? sure[0] : undefined;
  const d = named ?? districtByKey(town?.district);
  return d ? { province: d.province, district: d.key, ...(town ? { area_text: canonical(town) } : {}) } : {};
}

/** Joins the AI's reading with ours: the town decides the district, and known towns keep one spelling. */
export function settlePlace(fields: IntakeAnswers, story: string): IntakeAnswers {
  const ours = findPlace(story);
  const fromArea = fields.area_text ? findPlace(fields.area_text) : {};
  const district = (ours.area_text && ours.district) || fields.district || ours.district || fromArea.district;
  if (!district) return fields;
  const area = [fromArea, ours].find((p) => p.district === district && p.area_text)?.area_text ?? fields.area_text;
  return { ...fields, province: districtByKey(district)!.province, district, ...(area ? { area_text: area } : {}) };
}
