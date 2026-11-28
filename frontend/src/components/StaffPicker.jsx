import { inputCls } from './ui.jsx';

export default function StaffPicker({ staff, value, onChange, includeInactive = true }) {
  const list = includeInactive ? staff : staff.filter((s) => s.isActive);
  return (
    <label className="text-sm font-medium text-slate-700">
      Staff member
      <select className={`${inputCls} mt-1 w-56`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>Choose someone</option>
        {list.map((s) => (
          <option key={s._id} value={s._id}>{s.name}{s.isActive ? '' : ' (inactive)'}</option>
        ))}
      </select>
    </label>
  );
}
