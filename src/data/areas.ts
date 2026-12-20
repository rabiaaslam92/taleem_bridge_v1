/** Provinces & districts (Urdu names) used for area selection. No GPS is ever used.
 *  `office` = key of the NCHD office that serves this district when it has none of its own. */
import type { ProvinceKey } from './nchdOffices.js';

export interface Province { key: ProvinceKey; ur: string }
export interface District { key: string; province: ProvinceKey; ur: string; office?: string; subAreas?: string[] }

export const PROVINCES: Province[] = [
  { key: 'punjab', ur: 'پنجاب' },
  { key: 'sindh', ur: 'سندھ' },
  { key: 'kp', ur: 'خیبر پختونخوا' },
  { key: 'balochistan', ur: 'بلوچستان' },
  { key: 'ict', ur: 'اسلام آباد' },
  { key: 'gb', ur: 'گلگت بلتستان' },
  { key: 'ajk', ur: 'آزاد کشمیر' },
];

type D = [string, string, string?]; // key, urdu, fallback office key

const P: Record<ProvinceKey, D[]> = {
  punjab: [
    ['rawalpindi', 'راولپنڈی'], ['murree', 'مری', 'rawalpindi'], ['attock', 'اٹک'], ['chakwal', 'چکوال', 'rawalpindi'],
    ['talagang', 'تلہ گنگ', 'attock'], ['jhelum', 'جہلم'], ['lahore', 'لاہور'], ['kasur', 'قصور'], ['sheikhupura', 'شیخوپورہ'],
    ['nankanasahib', 'ننکانہ صاحب'], ['gujranwala', 'گوجرانوالہ'], ['wazirabad', 'وزیر آباد', 'gujranwala'], ['hafizabad', 'حافظ آباد'],
    ['sialkot', 'سیالکوٹ'], ['narowal', 'نارووال'], ['gujrat', 'گجرات'], ['mandibahauddin', 'منڈی بہاؤالدین'],
    ['faisalabad', 'فیصل آباد'], ['chiniot', 'چنیوٹ'], ['jhang', 'جھنگ'], ['tobateksingh', 'ٹوبہ ٹیک سنگھ'],
    ['sargodha', 'سرگودھا'], ['khushab', 'خوشاب'], ['mianwali', 'میانوالی'], ['bhakkar', 'بھکر'],
    ['okara', 'اوکاڑہ'], ['sahiwal', 'ساہیوال'], ['pakpattan', 'پاکپتن'], ['multan', 'ملتان'], ['khanewal', 'خانیوال'],
    ['lodhran', 'لودھراں'], ['vehari', 'وہاڑی'], ['bahawalpur', 'بہاولپور'], ['bahawalnagar', 'بہاولنگر'],
    ['rahimyarkhan', 'رحیم یار خان'], ['dgkhan', 'ڈیرہ غازی خان'], ['taunsa', 'تونسہ', 'dgkhan'], ['rajanpur', 'راجن پور'],
    ['muzaffargarh', 'مظفر گڑھ'], ['kotaddu', 'کوٹ ادو', 'muzaffargarh'], ['layyah', 'لیہ'],
  ],
  sindh: [
    ['karachi', 'کراچی'], ['hyderabad', 'حیدرآباد'], ['sukkur', 'سکھر'], ['larkana', 'لاڑکانہ'], ['dadu', 'دادو'],
    ['ghotki', 'گھوٹکی'], ['jacobabad', 'جیکب آباد'], ['jamshoro', 'جامشورو'], ['kamber', 'قمبر شہداد کوٹ'], ['kashmor', 'کشمور'],
    ['khairpur', 'خیرپور'], ['matiari', 'مٹیاری'], ['mirpurkhas', 'میرپور خاص'], ['naushahroferoze', 'نوشہرو فیروز'],
    ['sanghar', 'سانگھڑ'], ['nawabshah', 'شہید بینظیر آباد (نواب شاہ)'], ['shikarpur', 'شکارپور'], ['tandoallahyar', 'ٹنڈو الہ یار'],
    ['tmkhan', 'ٹنڈو محمد خان'], ['tharparkar', 'تھرپارکر'], ['thatta', 'ٹھٹہ'], ['sujawal', 'سجاول'], ['umerkot', 'عمرکوٹ'],
    ['badin', 'بدین', 'hyderabad'],
  ],
  kp: [
    ['peshawar', 'پشاور'], ['nowshera', 'نوشہرہ'], ['mardan', 'مردان'], ['charsadda', 'چارسدہ'], ['swabi', 'صوابی'],
    ['buner', 'بونیر'], ['chitral', 'چترال'], ['upperdir', 'اپر دیر'], ['lowerdir', 'لوئر دیر'], ['swat', 'سوات'],
    ['malakand', 'ملاکنڈ'], ['shangla', 'شانگلہ'], ['kohat', 'کوہاٹ'], ['hangu', 'ہنگو'], ['karak', 'کرک'],
    ['lakkimarwat', 'لکی مروت'], ['bannu', 'بنوں'], ['dikhan', 'ڈیرہ اسماعیل خان'], ['tank', 'ٹانک'], ['kohistan', 'کوہستان'],
    ['battagram', 'بٹگرام'], ['torghar', 'تورغر'], ['mansehra', 'مانسہرہ'], ['abbottabad', 'ایبٹ آباد'], ['haripur', 'ہری پور'],
    ['mohmand', 'مہمند'], ['khyber', 'خیبر'], ['bajaur', 'باجوڑ', 'peshawar'], ['kurram', 'کرم', 'kohat'],
    ['orakzai', 'اورکزئی', 'kohat'], ['northwaziristan', 'شمالی وزیرستان', 'bannu'], ['southwaziristan', 'جنوبی وزیرستان', 'tank'],
  ],
  balochistan: [
    ['quetta', 'کوئٹہ'], ['barkhan', 'بارکھان'], ['bolan', 'کچھی (بولان)'], ['chagai', 'چاغی'], ['gwadar', 'گوادر'],
    ['jaffarabad', 'جعفر آباد'], ['jhalmagsi', 'جھل مگسی'], ['kalat', 'قلات'], ['kech', 'کیچ (تربت)'], ['khuzdar', 'خضدار'],
    ['qilaabdullah', 'قلعہ عبداللہ'], ['qilasaifullah', 'قلعہ سیف اللہ'], ['loralai', 'لورالائی'], ['mastung', 'مستونگ'],
    ['nasirabad', 'نصیر آباد'], ['pishin', 'پشین'], ['panjgur', 'پنجگور'], ['sibi', 'سبی'], ['zhob', 'ژوب'], ['ziarat', 'زیارت'],
    ['lasbela', 'لسبیلہ'], ['kharan', 'خاران'], ['musakhel', 'موسیٰ خیل'], ['noshki', 'نوشکی'], ['awaran', 'آواران'],
    ['kohlu', 'کوہلو', 'barkhan'], ['sherani', 'شیرانی', 'zhob'], ['washuk', 'واشک', 'kharan'], ['harnai', 'ہرنائی', 'ziarat'],
  ],
  ict: [['islamabad', 'اسلام آباد']],
  gb: [
    ['gilgit', 'گلگت'], ['diamer', 'دیامر'], ['astore', 'استور'], ['skardu', 'سکردو'], ['ghanche', 'گانچھے'], ['ghizer', 'غذر'],
    ['hunza', 'ہنزہ', 'gilgit'], ['nagar', 'نگر', 'gilgit'], ['shigar', 'شگر', 'skardu'], ['kharmang', 'کھرمنگ', 'skardu'],
  ],
  ajk: [
    ['muzaffarabad', 'مظفرآباد'], ['rawalakot', 'پونچھ (راولاکوٹ)'], ['kotli', 'کوٹلی'], ['neelum', 'نیلم'],
    ['hattian', 'ہٹیاں بالا'], ['bagh', 'باغ'], ['haveli', 'حویلی'], ['bhimber', 'بھمبر'],
    ['mirpur', 'میرپور', 'kotli'], ['sudhnoti', 'سدھنوتی', 'rawalakot'],
  ],
};

/** Sub-areas for the pilot district so learners can pick something closer than "district". */
const SUB_AREAS: Record<string, string[]> = {
  rawalpindi: ['راولپنڈی شہر', 'راولپنڈی کینٹ', 'ٹیکسلا', 'گوجر خان', 'کہوٹہ', 'کلر سیداں'],
  murree: ['مری', 'کوٹلی ستیاں', 'علیوٹ'],
  islamabad: ['شہری علاقہ', 'دیہی علاقہ'],
};

export const DISTRICTS: District[] = (Object.keys(P) as ProvinceKey[]).flatMap((prov) =>
  P[prov].map(([key, ur, office]) => ({ key, province: prov, ur, office, subAreas: SUB_AREAS[key] })),
);

export const PILOT_DISTRICT = 'rawalpindi';

export const districtByKey = (key?: string) => DISTRICTS.find((d) => d.key === key);
export const provinceByKey = (key?: string) => PROVINCES.find((p) => p.key === key);
export const districtsOf = (prov?: string) => DISTRICTS.filter((d) => d.province === prov);
