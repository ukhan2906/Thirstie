import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  MEMBER_THEMES,
  type Member,
  type MemberRole,
  type MemberThemeKey,
  type VolumeUnit,
} from '../types/hydration';
import { mlToOz, ozToMl } from '../utils/hydrationLogic';

interface MemberFormModalProps {
  open: boolean;
  editingMember: Member | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    role: MemberRole;
    theme: MemberThemeKey;
    unit: VolumeUnit;
    dailyGoalMl: number;
  }) => void;
}

const ROLE_DEFAULT_ML: Record<MemberRole, number> = {
  adult: 2200,
  kid: 1300,
  senior: 1800,
};

export function MemberFormModal({
  open,
  editingMember,
  onClose,
  onSave,
}: MemberFormModalProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<MemberRole>('adult');
  const [theme, setTheme] = useState<MemberThemeKey>('sky');
  const [unit, setUnit] = useState<VolumeUnit>('ml');
  const [goalInput, setGoalInput] = useState('2200');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingMember) {
      setName(editingMember.name);
      setRole(editingMember.role);
      setTheme(editingMember.theme);
      setUnit(editingMember.unit);
      setGoalInput(
        editingMember.unit === 'oz'
          ? String(Math.round(mlToOz(editingMember.dailyGoalMl)))
          : String(editingMember.dailyGoalMl)
      );
    } else {
      setName('');
      setRole('adult');
      setTheme('coral');
      setUnit('ml');
      setGoalInput('2200');
    }
    setError('');
  }, [open, editingMember]);

  if (!open) return null;

  const handleRoleChange = (nextRole: MemberRole) => {
    setRole(nextRole);
    if (!editingMember) {
      const defMl = ROLE_DEFAULT_ML[nextRole];
      setGoalInput(unit === 'oz' ? String(Math.round(mlToOz(defMl))) : String(defMl));
    }
  };

  const handleUnitChange = (nextUnit: VolumeUnit) => {
    if (nextUnit === unit) return;
    const current = parseFloat(goalInput);
    if (Number.isFinite(current) && current > 0) {
      const converted =
        nextUnit === 'oz' ? Math.round(mlToOz(current)) : ozToMl(current);
      setGoalInput(String(converted));
    }
    setUnit(nextUnit);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a name for this household member.');
      return;
    }
    const rawGoal = parseFloat(goalInput);
    const goalMl = unit === 'oz' ? ozToMl(rawGoal) : Math.round(rawGoal);
    if (!Number.isFinite(goalMl) || goalMl < 400 || goalMl > 6000) {
      setError(
        `Daily goal should be between ${unit === 'oz' ? '14 oz and 200 oz' : '400 ml and 6000 ml'}.`
      );
      return;
    }
    onSave({
      name: trimmed,
      role,
      theme,
      unit,
      dailyGoalMl: goalMl,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <h2
            id="member-modal-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingMember ? `Edit ${editingMember.name}` : 'Add Household Member'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close member form"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="member-name-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Name
            </label>
            <input
              id="member-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Elena"
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="member-role-select"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Profile type
              </label>
              <select
                id="member-role-select"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as MemberRole)}
                className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white"
              >
                <option value="adult">Adult</option>
                <option value="kid">Child</option>
                <option value="senior">Senior</option>
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Preferred unit
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
                {(['ml', 'oz'] as VolumeUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitChange(u)}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold uppercase cursor-pointer ${
                      unit === u
                        ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="member-goal-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Daily hydration goal ({unit})
            </label>
            <input
              id="member-goal-input"
              type="number"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3.5 text-sm tabular-nums text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Color theme
            </span>
            <div className="flex items-center gap-2.5">
              {(Object.keys(MEMBER_THEMES) as MemberThemeKey[]).map((key) => {
                const pal = MEMBER_THEMES[key];
                const selected = theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTheme(key)}
                    aria-label={pal.name}
                    aria-pressed={selected}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                      selected ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#101B28]' : ''
                    }`}
                    style={{ backgroundColor: pal.accentHex }}
                  />
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
            >
              {editingMember ? 'Save changes' : 'Add member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
