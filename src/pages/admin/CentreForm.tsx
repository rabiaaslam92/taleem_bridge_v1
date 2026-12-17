import { AreaPicker } from '../../components/AreaPicker';
import { Field, inputCls, Toggle } from '../../components/ui';
import { CENTRE_TYPE_UR } from '../../lib/rules/directory';
import type { Centre, CentreType } from '../../lib/rules/types';

export type CentreDraft = Partial<Centre> & { admin_notes?: string | null };

export function CentreForm({ value, onChange, admin }: { value: CentreDraft; onChange: (v: CentreDraft) => void; admin?: boolean }) {
  const set = (p: CentreDraft) => onChange({ ...value, ...p });
  const txt = (k: keyof CentreDraft, label: string, hint?: string, ltr?: boolean) => (
    <Field label={label} hint={hint}>
      <input className={`${inputCls} ${ltr ? 'ltr text-left' : ''}`} value={(value[k] as string) ?? ''} onChange={(e) => set({ [k]: e.target.value || null } as CentreDraft)} />
    </Field>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {txt('name_ur', 'نام (اردو) *')}
      {txt('name_en', 'نام (انگریزی)', undefined, true)}
      <Field label="قسم *">
        <select className={inputCls} value={value.type ?? ''} onChange={(e) => set({ type: e.target.value as CentreType })}>
          <option value="">— چنیں —</option>
          {(Object.keys(CENTRE_TYPE_UR) as CentreType[]).map((t) => <option key={t} value={t}>{CENTRE_TYPE_UR[t]}</option>)}
        </select>
      </Field>
      <AreaPicker compact province={value.province} district={value.district} onChange={(v) => set({ province: v.province, district: v.district })} />
      {txt('area_ur', 'علاقہ / محلہ (اردو)')}
      {txt('address', 'پتہ')}
      {txt('contact_phone', 'فون نمبر', 'مرکز کا عوامی نمبر — کسی طالبہ کا نہیں', true)}
      {txt('contact_whatsapp', 'واٹس ایپ نمبر', undefined, true)}
      {txt('contact_person', 'رابطہ شخص')}
      {txt('timing_ur', 'اوقات', 'مثلاً: پیر تا جمعرات، صبح 9 سے 11')}
      {txt('cost_ur', 'فیس', 'مثلاً: 500 روپے ماہانہ — صرف تصدیق شدہ')}
      {txt('eligibility_ur', 'داخلے کی شرائط')}
      {txt('women_friendly_ur', 'خواتین کے لیے سہولت', 'مثلاً: خاتون استاد، بچوں کے لیے جگہ')}
      <Field label="نشستیں">
        <select className={inputCls} value={value.seats_status ?? 'unknown'} onChange={(e) => set({ seats_status: e.target.value as Centre['seats_status'] })}>
          <option value="unknown">معلوم نہیں</option><option value="available">دستیاب</option><option value="limited">کم</option><option value="full">پوری</option>
        </select>
      </Field>
      <Toggle checked={!!value.is_free} onChange={(v) => set({ is_free: v })} label="مفت ہے" />
      <Toggle checked={!!value.women_only} onChange={(v) => set({ women_only: v })} label="صرف خواتین کے لیے" />
      {admin && (
        <>
          <Field label="حالت">
            <select className={inputCls} value={value.status ?? 'pending'} onChange={(e) => set({ status: e.target.value as Centre['status'] })}>
              <option value="pending">زیر غور (طالبات کو نظر نہیں آتا)</option><option value="active">فعال</option><option value="hidden">چھپا ہوا</option>
            </select>
          </Field>
          {txt('source_url', 'ماخذ لنک', undefined, true)}
          <div className="md:col-span-2">
            <Field label="ایڈمن نوٹس (صرف عملہ)">
              <textarea className={`${inputCls} min-h-16`} value={value.admin_notes ?? ''} onChange={(e) => set({ admin_notes: e.target.value })} />
            </Field>
          </div>
        </>
      )}
    </div>
  );
}

export const centreValid = (c: CentreDraft) => !!(c.name_ur && c.type && c.province && c.district);
