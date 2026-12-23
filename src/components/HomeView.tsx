import { useMemo, useState } from 'react';
import {
  Bell,
  Coffee,
  CupSoda,
  Droplets,
  Edit3,
  GlassWater,
  Milk,
  Plus,
  Trash2,
  UserPlus,
  Check,
  X,
} from 'lucide-react';
import {
  DRINK_TYPES,
  type ContainerIconKey,
  type ContainerPreset,
  type DrinkType,
  type Member,
  type WaterLog,
} from '../types/hydration';
import {
  computeGentleStreak,
  findPreferredContainer,
  formatVolume,
  getLocalDayKey,
  getMemberDayLogs,
  getMemberProgress,
  mlToOz,
  ozToMl,
} from '../utils/hydrationLogic';
import { evaluateMemberReminder } from '../utils/reminderEngine';
import { LiquidProgressRing } from './LiquidProgressRing';
import { MemberAvatar } from './MemberAvatar';

interface HomeViewProps {
  members: Member[];
  activeMember: Member;
  operatorMemberId: string;
  containers: ContainerPreset[];
  logs: WaterLog[];
  lastRippleAt: number;
  onSelectMember: (memberId: string) => void;
  onSelectOperator: (memberId: string) => void;
  onOpenAddMember: () => void;
  onLogWater: (params: {
    memberId: string;
    amountMl: number;
    drinkType: DrinkType;
    containerLabel: string;
    source?: WaterLog['source'];
  }) => void;
  onUpdateLog: (
    logId: string,
    patch: { amountMl: number; drinkType: DrinkType; containerLabel: string }
  ) => void;
  onDeleteLog: (logId: string) => void;
  onTriggerTestNotification: (memberId: string) => void;
  onOpenVoiceModal: () => void;
}

export function ContainerIcon({ icon, className = 'w-4 h-4' }: { icon: ContainerIconKey; className?: string }) {
  switch (icon) {
    case 'kidcup':
      return <CupSoda className={className} aria-hidden="true" />;
    case 'bottle':
      return <Milk className={className} aria-hidden="true" />;
    case 'flask':
      return <Droplets className={className} aria-hidden="true" />;
    case 'mug':
      return <Coffee className={className} aria-hidden="true" />;
    default:
      return <GlassWater className={className} aria-hidden="true" />;
  }
}

export function HomeView({
  members,
  activeMember,
  operatorMemberId,
  containers,
  logs,
  lastRippleAt,
  onSelectMember,
  onSelectOperator,
  onOpenAddMember,
  onLogWater,
  onUpdateLog,
  onDeleteLog,
  onTriggerTestNotification,
  onOpenVoiceModal,
}: HomeViewProps) {
  const [selectedDrink, setSelectedDrink] = useState<DrinkType>('water');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customAmountInput, setCustomAmountInput] = useState(
    activeMember.unit === 'oz' ? '10' : '300'
  );
  const [customError, setCustomError] = useState('');
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editAmountInput, setEditAmountInput] = useState('');
  const [editDrink, setEditDrink] = useState<DrinkType>('water');

  const todayKey = getLocalDayKey();
  const progress = useMemo(
    () => getMemberProgress(activeMember, logs, todayKey),
    [activeMember, logs, todayKey]
  );
  const streakDays = useMemo(
    () => computeGentleStreak(activeMember, logs),
    [activeMember, logs]
  );
  const todayLogs = useMemo(
    () => getMemberDayLogs(logs, activeMember.id, todayKey),
    [logs, activeMember.id, todayKey]
  );
  const preferredContainer = useMemo(
    () => findPreferredContainer(activeMember, containers),
    [activeMember, containers]
  );
  const reminderEval = useMemo(
    () => evaluateMemberReminder(activeMember, logs),
    [activeMember, logs]
  );

  const memberNameById = useMemo(
    () => new Map(members.map((m) => [m.id, m.name])),
    [members]
  );

  const isCaregiverLogging = operatorMemberId !== activeMember.id;
  const operatorName = memberNameById.get(operatorMemberId) ?? 'Caregiver';

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(customAmountInput);
    if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 3000) {
      setCustomError(
        `Enter a valid amount between 1 and ${activeMember.unit === 'oz' ? '100 oz' : '3000 ml'}.`
      );
      return;
    }
    const ml = activeMember.unit === 'oz' ? ozToMl(numeric) : Math.round(numeric);
    setCustomError('');
    onLogWater({
      memberId: activeMember.id,
      amountMl: ml,
      drinkType: selectedDrink,
      containerLabel: 'Custom',
    });
    setShowCustomForm(false);
  };

  const startEditingLog = (log: WaterLog) => {
    setEditingLogId(log.id);
    setEditAmountInput(
      activeMember.unit === 'oz' ? String(mlToOz(log.amountMl)) : String(log.amountMl)
    );
    setEditDrink(log.drinkType);
  };

  const saveEditLog = (log: WaterLog) => {
    const parsed = parseFloat(editAmountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const amountMl = activeMember.unit === 'oz' ? ozToMl(parsed) : Math.round(parsed);
    onUpdateLog(log.id, {
      amountMl,
      drinkType: editDrink,
      containerLabel: log.containerLabel,
    });
    setEditingLogId(null);
  };

  const timeFmt = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="space-y-6">
      {/* Top: Horizontal Scrollable Household Avatar Switcher */}
      <section aria-label="Household members">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Daily Hydration
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tap a family member to switch profiles instantly, or log in one tap below.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <label htmlFor="caregiver-select" className="whitespace-nowrap">
              Device holder:
            </label>
            <select
              id="caregiver-select"
              value={operatorMemberId}
              onChange={(e) => onSelectOperator(e.target.value)}
              className="min-h-[40px] rounded-xl bg-white dark:bg-[#101B28] border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
          {members.map((member) => {
            const p = getMemberProgress(member, logs, todayKey);
            const isSelected = member.id === activeMember.id;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onSelectMember(member.id)}
                aria-pressed={isSelected}
                aria-label={`Switch to ${member.name}, ${p.percentage}% of daily hydration goal`}
                className={`min-h-[68px] shrink-0 flex items-center gap-3 pl-2.5 pr-4 py-2 rounded-2xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isSelected
                    ? 'bg-white dark:bg-[#132234] border-sky-400 dark:border-sky-500/80 shadow-sm'
                    : 'bg-white/65 dark:bg-[#0E1824]/70 border-slate-200/80 dark:border-slate-800 hover:bg-white dark:hover:bg-[#122030]'
                }`}
              >
                <MemberAvatar
                  member={member}
                  size="md"
                  progressRatio={p.clampedRatio}
                  selected={isSelected}
                />
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {member.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {p.percentage}% · {formatVolume(p.totalMl, member.unit, true)}
                  </div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenAddMember}
            aria-label="Add household member"
            className="min-h-[68px] min-w-[116px] shrink-0 flex items-center justify-center gap-2 px-4 py-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm font-medium whitespace-nowrap">Add member</span>
          </button>
        </div>
      </section>

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center Primary Anchor: Liquid Vessel + Drink Type + One-Tap Quick-Add Bar */}
        <section
          aria-label="Hydration tracker"
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="text-sm text-slate-600 dark:text-slate-300">
              {isCaregiverLogging ? (
                <span>
                  Caregiver mode · Logging for <strong className="font-semibold text-slate-900 dark:text-white">{activeMember.name}</strong> as {operatorName}
                </span>
              ) : (
                <span>
                  Personal mode · Tracking <strong className="font-semibold text-slate-900 dark:text-white">{activeMember.name}</strong> ({activeMember.unit})
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenVoiceModal}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Try hands-free voice</span>
            </button>
          </div>

          <div className="my-3">
            <LiquidProgressRing
              member={activeMember}
              totalMl={progress.totalMl}
              goalMl={progress.goalMl}
              percentage={progress.percentage}
              remainingMl={progress.remainingMl}
              streakDays={streakDays}
              rippleTrigger={lastRippleAt}
              quickTapAmountMl={preferredContainer.amountMl}
              onTapVessel={() =>
                onLogWater({
                  memberId: activeMember.id,
                  amountMl: preferredContainer.amountMl,
                  drinkType: selectedDrink,
                  containerLabel: preferredContainer.label,
                })
              }
            />
          </div>

          {/* Lightweight Drink Type Selector */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Drink modifier
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {DRINK_TYPES[selectedDrink].note}
              </span>
            </div>
            <div
              role="group"
              aria-label="Drink type"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/80"
            >
              {(Object.keys(DRINK_TYPES) as DrinkType[]).map((key) => {
                const active = selectedDrink === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDrink(key)}
                    aria-pressed={active}
                    className={`min-h-[40px] flex-1 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      active
                        ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {DRINK_TYPES[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* One-Tap Smart Container Quick-Add Bar */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                One-tap containers
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Instant offline save
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {containers.map((vessel) => (
                <button
                  key={vessel.id}
                  type="button"
                  onClick={() =>
                    onLogWater({
                      memberId: activeMember.id,
                      amountMl: vessel.amountMl,
                      drinkType: selectedDrink,
                      containerLabel: vessel.label,
                    })
                  }
                  aria-label={`Add ${vessel.label} (${formatVolume(vessel.amountMl, activeMember.unit)}) for ${activeMember.name}`}
                  className="min-h-[56px] flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-sky-50/75 dark:bg-sky-950/35 hover:bg-sky-100/80 dark:hover:bg-sky-900/45 border border-sky-200/70 dark:border-sky-800/60 text-left active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#101B28] text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <ContainerIcon icon={vessel.icon} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        +{formatVolume(vessel.amountMl, activeMember.unit)}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        {vessel.label}
                      </div>
                    </div>
                  </div>
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setCustomAmountInput(activeMember.unit === 'oz' ? '10' : '300');
                  setCustomError('');
                  setShowCustomForm((v) => !v);
                }}
                aria-expanded={showCustomForm}
                className="min-h-[56px] flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-200/75 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-medium text-sm active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span className="whitespace-nowrap">Custom</span>
              </button>
            </div>

            {showCustomForm && (
              <form
                onSubmit={handleCustomSubmit}
                className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
              >
                <div className="flex-1">
                  <label
                    htmlFor="custom-amount-input"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Custom volume ({activeMember.unit})
                  </label>
                  <input
                    id="custom-amount-input"
                    type="number"
                    step={activeMember.unit === 'oz' ? '0.5' : '10'}
                    min="1"
                    value={customAmountInput}
                    onChange={(e) => setCustomAmountInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-white tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  {customError && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{customError}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Log amount
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="min-h-[44px] px-4 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Right Column: Smart Reminder Engine + Today's History */}
        <div className="lg:col-span-5 space-y-6">
          {/* Goal-Aware Reminder & Interactive Notification Card */}
          <section
            aria-label="Smart reminder status"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Goal-Aware Reminders
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Quiet hours {activeMember.reminder.sleepTime} – {activeMember.reminder.wakeTime} · Every {activeMember.reminder.intervalMinutes}m
                </p>
              </div>
              <Bell
                className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {reminderEval.headline}
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {reminderEval.detail}
              </p>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>Actual: {reminderEval.actualPct}%</span>
                <span>Target window pace: {reminderEval.expectedPacePct}%</span>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => onTriggerTestNotification(activeMember.id)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Preview interactive notification
              </button>
            </div>
          </section>

          {/* Today's Log History */}
          <section
            aria-label="Today's hydration history"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6"
          >
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Today&apos;s Log
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {todayLogs.length} {todayLogs.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {todayLogs.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No drinks logged yet for {activeMember.name} today.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onLogWater({
                      memberId: activeMember.id,
                      amountMl: preferredContainer.amountMl,
                      drinkType: 'water',
                      containerLabel: preferredContainer.label,
                    })
                  }
                  className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium cursor-pointer"
                >
                  Log first {preferredContainer.label.toLowerCase()}
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {todayLogs.map((log) => {
                  const caregiverName = log.loggedByMemberId
                    ? memberNameById.get(log.loggedByMemberId)
                    : null;
                  const isEditing = editingLogId === log.id;

                  return (
                    <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="1"
                              aria-label="Edit volume amount"
                              value={editAmountInput}
                              onChange={(e) => setEditAmountInput(e.target.value)}
                              className="w-24 min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
                            />
                            <select
                              aria-label="Edit drink type"
                              value={editDrink}
                              onChange={(e) => setEditDrink(e.target.value as DrinkType)}
                              className="flex-1 min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white"
                            >
                              {(Object.keys(DRINK_TYPES) as DrinkType[]).map((dt) => (
                                <option key={dt} value={dt}>
                                  {DRINK_TYPES[dt].label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => saveEditLog(log)}
                              aria-label="Save edited log"
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-sky-600 text-white cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingLogId(null)}
                              aria-label="Cancel editing log"
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                                +{formatVolume(log.amountMl, activeMember.unit)}
                              </span>
                              <span className="text-xs text-slate-600 dark:text-slate-400 truncate">
                                {log.containerLabel} · {DRINK_TYPES[log.drinkType].label}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {timeFmt.format(new Date(log.loggedAt))}
                              {' · '}
                              <span className="capitalize">{log.source}</span>
                              {caregiverName && (
                                <>
                                  {' · '}
                                  <span>Logged by {caregiverName}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditingLog(log)}
                              aria-label={`Edit ${formatVolume(log.amountMl, activeMember.unit)} entry`}
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLog(log.id)}
                              aria-label={`Delete ${formatVolume(log.amountMl, activeMember.unit)} entry`}
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
