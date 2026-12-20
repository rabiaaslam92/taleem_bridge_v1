/* Roman Urdu -> Urdu keywords. Runs on the phone and on the server, no AI.
 * People spell Roman Urdu any way they like ("nahi / nhi / nai", "parhna / padhna / prhna"), so each word is looked up
 *  1) exactly, 2) after evening out spelling (aa=a, ee=i, oo=u, w=v, q=k, doubled letters), 3) by its consonants only.
 * Only words the rules care about are listed; anything else is left as typed (the AI reads the original text). */
import { DISTRICTS } from '../../data/areas.js';

const WORDS: Record<string, string> = {
  // schooling
  'جماعت': 'jamat jamaat jmat jamait jammat',
  'کلاس': 'class klas clas kilas claas',
  'اسکول': 'school skool iskool iskul skul schol sakool',
  'پرائمری': 'primary praimri primry paraimri primery',
  'مڈل': 'middle midle midel mdl',
  'میٹرک': 'matric metric metrik matrik mtric metrick matriculation',
  'انٹر': 'inter intermediate',
  'ایف اے': 'fa',
  'ایف ایس سی': 'fsc',
  'بی اے': 'ba graduation graduate bsc',
  'کالج': 'college kalij collage colege',
  'یونیورسٹی': 'university uni universty',
  'پہلی': 'pehli pehlee phli', 'دوسری': 'dusri doosri dosri', 'تیسری': 'teesri tisri', 'چوتھی': 'chothi chauthi chouthi',
  'پانچویں': 'panchvi panchvin panchwi panchween paanchvi panchveen panjvi panjwin paanchween panchwin',
  'چھٹی': 'chhati chati chatti chhatti', 'ساتویں': 'satvi satvin saatvi satween saatween satwin satveen',
  'آٹھویں': 'athvi athvin aathvi aathvin athween aathween athwin aathwin athveen athwi aatvi atvi athvee',
  'نویں': 'navi nvi naveen nauvi nawin nowi', 'دسویں': 'dasvi dasvin daswi dasween daswin dsvi daswein',
  'بارہویں': 'barhvi barhvin barwi barhween',
  'پاس': 'pas pass', 'تک': 'tak tk', 'سال': 'saal sal',
  'سرٹیفکیٹ': 'certificate certificat sertificate certifcate sartifiket sertifikate', 'سند': 'sanad',
  'ان پڑھ': 'anparh unparh anpadh',
  'پڑھنا': 'parhna padhna prhna perhna parna padna', 'لکھنا': 'likhna lkhna likna', 'سیکھنا': 'seekhna sikhna sekhna seekna sikna',
  'پڑھی': 'parhi padhi prhi perhi', 'پڑھا': 'parha padha prha perha', 'پڑھائی': 'parhai padhai parhayi prhai perhai parhae',
  'پڑھ': 'parh padh prh perh', 'لکھ': 'likh lkh', 'سبق': 'sabaq sabak sabq',
  'پڑھوں': 'parhun parhoon parhon', 'پڑھانا': 'parhana padhana',
  // grammar that the rules look at
  'میں': 'main mein mai mn me mei men', 'نے': 'ne', 'نہیں': 'nahi nahin nhi nai nahe naheen nh nhe nhin', 'نہ': 'na',
  'ہے': 'hai hay he hy hei h', 'ہیں': 'hain hen hein', 'ہوں': 'hoon hun hon hu hoo', 'ہوتی': 'hoti',
  'کرنا': 'karna krna kerna karni krni', 'کرنی': 'karnee', 'کر': 'kar kr ker', 'کی': 'ki', 'کا': 'ka', 'کے': 'ke kay', 'کو': 'ko', 'سے': 'se sy say',
  'کیا': 'kiya kia kya', 'کبھی': 'kabhi kbhi kabi', 'گئی': 'gayi gai gyi gaee gae', 'آتا': 'ata aata',
  'سکتی': 'sakti skti sakty sakte', 'سکتا': 'sakta skta', 'چاہتی': 'chahti chahati chahty chahtee chati chahte', 'چاہیے': 'chahiye chahye chahie chaiye chahiay',
  'اور': 'aur or our', 'آگے': 'aage agay agey aagay age', 'باہر': 'bahar bahir baher', 'گھر': 'ghar gher ghr', 'پر': 'par pr pe', 'ہی': 'hi hee',
  'تھوڑا': 'thora thoda thori thori', 'بہت': 'bohat bohot bahut buhat', 'زیادہ': 'zyada ziada zyda', 'آسانی': 'asani aasani', 'مشکل': 'mushkil mushkl muskil',
  'اچھا': 'acha achha accha', 'کم': 'kam', 'کہاں': 'kahan kahaan kidhar', 'قریب': 'qareeb qarib kareeb', 'قریبی': 'qareebi',
  // wishes
  'نوکری': 'nokri naukri nukri nokari job', 'کمانا': 'kamana kamane kmana', 'کمائی': 'kamai kamayi', 'روزگار': 'rozgar rozgaar',
  'سلائی': 'silai silayi silae slai silaai stitching sewing', 'کڑھائی': 'karhai kadhai embroidery', 'بیوٹی': 'beauty', 'پارلر': 'parlor parlour parler',
  'کمپیوٹر': 'computer kampyutar komputer', 'ہنر': 'hunar hunr skill', 'کورس': 'course kors cors', 'امتحان': 'imtihan imtehan exam',
  // life
  'بچے': 'bachay bache bachey bachche bacche bachy bchy bche', 'بچوں': 'bachon bachoon bacho bachchon', 'چھوٹے': 'chotay chote chhote chotey chhotay choty',
  'فیس': 'fees fee fis fees', 'پیسے': 'paise paisay pese pesay paisey paisy', 'غریب': 'ghareeb gharib garib', 'مہنگا': 'mehnga mehanga', 'خرچ': 'kharch kharcha khrcha',
  'کرایہ': 'kiraya kraya karaya', 'دور': 'door dur', 'سواری': 'sawari swari', 'ڈر': 'dar', 'اجازت': 'ijazat ejazat ijazt ijaazat', 'محفوظ': 'mehfooz mahfooz mehfuz',
  'شوہر': 'shohar shohr shauhar husband khawand', 'مان': 'maan mante manta', 'گھر والے': 'gharwale gharwalay', 'والے': 'wale walay waly', 'سسرال': 'susral susraal sasural',
  'وقت': 'waqt wakt vaqt time', 'مصروف': 'masroof masruf busy',
  'پیدل': 'paidal pedal paidl', 'رکشہ': 'riksha rickshaw rikshaw raksha riksa', 'چنگچی': 'chingchi qingqi', 'بس': 'bus', 'ویگن': 'wagon vegan waggon',
  'روزانہ': 'rozana rozaana daily rozana', 'روز': 'roz', 'ہفتے': 'hafte haftay haftey hafty week weekly hafta', 'گھنٹے': 'ghanta ghnta hour ganta ghante ghantay ghantey ghnte ghnty hours gante',
  'آدھا': 'adha aadha',
  'ایک': 'ek aik aek', 'دو': 'do', 'تین': 'teen tin', 'چار': 'char chaar', 'پانچ': 'panch paanch', 'چھ': 'chay chhe', 'سات': 'sat saat', 'آٹھ': 'aath ath aat', 'نو': 'nau', 'دس': 'das dus',
  // places and help
  'مرکز': 'markaz mrkz markz center centre senter', 'مدد': 'madad maddad mdd mdad help', 'داخلہ': 'dakhla dakhila daakhla admission', 'کاغذات': 'kaghzat kagzat kaghazat documents',
  'خواندگی': 'khwandgi khawandgi', 'عمر': 'umar umer umr', 'مفت': 'muft free', 'خواتین': 'khawateen khwateen', 
  'راولپنڈی': 'pindi rwp pindhi rawlpindi ralpindi rwalpindi rawalpndi pindy', 'لاہور': 'lhr lahor lahur lhore', 'اسلام آباد': 'isb islmabad islamabd',
  'کراچی': 'krachi karachy khi', 'ملتان': 'mltan multaan', 'پشاور': 'peshawer pishawar pshawar', 'فیصل آباد': 'faislabad fsd feslabad',
  // danger words
  'مارتا': 'marta maarta marte maarte marty marti maarti mrta', 'پیٹتا': 'peetta peetta pitta', 'دھمکی': 'dhamki dhamkiyan dhamkian damki', 'تشدد': 'tashaddud tashadud',
  'زبردستی': 'zabardasti zbrdsti zabrdasti', 'خودکشی': 'khudkushi khudkashi', 'تیزاب': 'tezab tezaab', 'زیادتی': 'ziyadti zyadti', 'ہراس': 'harasan haraasan',
};

/** Even out spelling. */
export const light = (w: string) => w
  .replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/q/g, 'k').replace(/w/g, 'v')
  .replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/oo+/g, 'u')
  .replace(/(?!^)y/g, 'i').replace(/(.)\1+/g, '$1');
const bones = (w: string) => light(w).replace(/(?!^)[aeiou]/g, '');

const exact = new Map<string, string>();
const even = new Map<string, string | null>(); // null = two different words share this key, so it is not used
const bone = new Map<string, string | null>();
const bare = new Map<string, string | null>(); // 3-consonant skeletons, only for words typed without vowels ("sbq", "mrkz")
const put = (m: Map<string, string | null>, k: string, ur: string) => m.set(k, m.has(k) && m.get(k) !== ur ? null : ur);

// district names that are also everyday words are left out
const NOT_PLACES = new Set(['bagh', 'tank', 'haveli', 'nagar', 'kech']);
for (const d of DISTRICTS) if (!NOT_PLACES.has(d.key)) { exact.set(d.key, d.ur); put(even, light(d.key), d.ur); }
for (const [ur, list] of Object.entries(WORDS)) {
  for (const w of list.split(' ')) {
    exact.set(w, ur);
    put(even, light(w), ur);
    if (bones(w).length >= 4) put(bone, bones(w), ur);
    if (bones(w).length === 3) put(bare, bones(w), ur);
  }
}

const lookup = (w: string): string | undefined =>
  exact.get(w) ?? even.get(light(w)) ?? (bones(w).length >= 4 ? bone.get(bones(w)) : /[aeiou]/.test(w) ? undefined : bare.get(bones(w))) ?? undefined;

export const hasRoman = (s: string) => /[a-z]{2}/i.test(s);

/** "8th pas hu, matric krna chahti hun" -> "8 جماعت پاس ہوں میٹرک کرنا چاہتی ہوں". Urdu text comes back unchanged. */
export function romanToUrdu(text: string): string {
  if (!hasRoman(text)) return text;
  return text
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/\b(?:class|jamat|jamaat|grade)\s*(\d{1,2})\b/g, '$1 jamat') // class 8
    .replace(/\b(\d{1,2})\s*(?:th|st|nd|rd|v[a-z]{1,4}|w[ie][a-z]{0,3})\b(?:\s*(?:class|clas|klas|jamat|jamaat)\b)?/g, '$1 jamat') // 8th, 8vi, 8vin class
    .replace(/\b(\d{1,2})\s+(?=(?:pas|pass|tak)\b)/g, '$1 jamat ') // 8 pass, 5 tak
    .replace(/[a-z]+/g, (w) => lookup(w) ?? w);
}

/** The text as typed plus its Urdu reading, for keyword search. */
export const withUrdu = (text: string) => (hasRoman(text) ? `${text} ${romanToUrdu(text)}` : text);
