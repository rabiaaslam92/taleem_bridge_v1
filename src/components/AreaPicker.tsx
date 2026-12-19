import { PROVINCES, districtByKey, districtsOf } from '../data/areas';
import { Field, inputCls } from './ui';

/** Province -> district -> (optional) area. No GPS ever (PRD §8.1). */
export function AreaPicker({
  province, district, area, onChange, compact,
}: {
  province?: string;
  district?: string;
  area?: string;
  onChange: (v: { province?: string; district?: string; area_text?: string }) => void;
  compact?: boolean;
}) {
  const d = districtByKey(district);
  const prov = province ?? d?.province;
  return (
    <div className={compact ? 'grid grid-cols-2 gap-2' : 'space-y-3'}>
      <Field label="صوبہ / علاقہ">
        <select className={inputCls} value={prov ?? ''} onChange={(e) => onChange({ province: e.target.value || undefined, district: undefined, area_text: undefined })}>
          <option value="">— چنیں —</option>
          {PROVINCES.map((p) => <option key={p.key} value={p.key}>{p.ur}</option>)}
        </select>
      </Field>
      <Field label="ضلع">
        <select className={inputCls} value={district ?? ''} disabled={!prov} onChange={(e) => onChange({ province: prov, district: e.target.value || undefined, area_text: undefined })}>
          <option value="">— چنیں —</option>
          {districtsOf(prov).map((x) => <option key={x.key} value={x.key}>{x.ur}</option>)}
        </select>
      </Field>
      {d?.subAreas && (
        <div className={compact ? 'col-span-2' : undefined}>
          <div className="mb-1 text-brand-900">تحصیل / علاقہ (اختیاری)</div>
          <div className="flex flex-wrap gap-2">
            {d.subAreas.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChange({ province: prov, district, area_text: area === s ? undefined : s })}
                className={`min-h-11 rounded-full px-4 ${area === s ? 'bg-brand-700 text-white' : 'bg-white shadow-sm'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      {!compact && d && !d.subAreas && (
        <Field label="محلہ / قصبہ (اختیاری)">
          <input className={inputCls} value={area ?? ''} maxLength={50} onChange={(e) => onChange({ province: prov, district, area_text: e.target.value || undefined })} />
        </Field>
      )}
    </div>
  );
}
