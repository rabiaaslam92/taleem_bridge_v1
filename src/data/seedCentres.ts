/* Converts NCHD district offices into directory listings (fallback layer of the directory). */
import { NCHD_HQ, NCHD_OFFICES, SOURCE_CHECKED, SOURCE_URL } from './nchdOffices.js';
import { DISTRICTS } from './areas.js';
import type { Centre } from '../lib/rules/types.js';

const districtUr = (k: string) => DISTRICTS.find((d) => d.key === k)?.ur ?? k;

export const NCHD_HQ_CENTRE: Centre = {
  id: 'nchd-hq',
  name_ur: 'NCHD ہیڈ آفس، اسلام آباد',
  name_en: 'NCHD Head Office, Islamabad',
  type: 'nchd_office',
  province: 'ict',
  district: 'islamabad',
  area_ur: 'اسلام آباد',
  address: null,
  contact_phone: NCHD_HQ.phone,
  contact_person: null,
  eligibility_ur: 'بالغ خواندگی اور غیر رسمی تعلیم کے بارے میں معلومات اور رہنمائی',
  cost_ur: null,
  is_free: null,
  timing_ur: NCHD_HQ.hours_ur,
  women_only: false,
  women_friendly_ur: 'خواتین کو ترجیح دینے والا سرکاری خواندگی پروگرام',
  seats_status: 'unknown',
  source: 'nchd_website',
  source_url: SOURCE_URL,
  source_checked: SOURCE_CHECKED,
  last_verified: null,
  status: 'active',
};

export const NCHD_CENTRES: Centre[] = [
  NCHD_HQ_CENTRE,
  ...NCHD_OFFICES.map<Centre>((o) => ({
    id: o.id,
    name_ur: o.is_provincial ? `NCHD صوبائی دفتر — ${districtUr(o.district)}` : `NCHD ضلعی دفتر — ${districtUr(o.district)}`,
    name_en: `NCHD ${o.label_en}`,
    type: 'nchd_office',
    province: o.province,
    district: o.district,
    area_ur: districtUr(o.district),
    address: o.address_en || null,
    contact_phone: o.phones[0] ?? null,
    contact_whatsapp: null,
    contact_person: [o.head, o.designation].filter(Boolean).join(' — ') || null,
    eligibility_ur: 'اپنے علاقے کے بالغ خواندگی مراکز، غیر رسمی تعلیم اور EOTO کے بارے میں یہاں سے پوچھیں',
    cost_ur: null,
    is_free: null,
    timing_ur: 'دفتری اوقات (فون کر کے تصدیق کریں)',
    women_only: false,
    women_friendly_ur: 'NCHD خواندگی پروگرام خواتین کو ترجیح دیتا ہے',
    seats_status: 'unknown',
    source: 'nchd_website',
    source_url: SOURCE_URL,
    source_checked: SOURCE_CHECKED,
    last_verified: null,
    status: 'active',
  })),
];

/** Extra phone numbers published for an office (shown on the detail screen). */
export const extraPhones = (id: string) => NCHD_OFFICES.find((o) => o.id === id)?.phones.slice(1) ?? [];
