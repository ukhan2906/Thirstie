import { useMemo, useState } from 'react';
import { Flame, Plus, Smartphone, Users } from 'lucide-react';
import { MEMBER_THEMES, type Member, type WaterLog } from '../types/hydration';
import {
  computeGentleStreak,
  computeHouseholdStreak,
  formatVolume,
  getDailySeries,
  getLocalDayKey,
  getMemberProgress,
  sortMembersFurthestBehind,
} from '../utils/hydrationLogic';
import { MemberAvatar } from './MemberAvatar';

interface InsightsViewProps {
  members: Member[];
  activeMember: Member;
  logs: WaterLog[];
  onSelectMember: (memberId: string) => void;
  onWidgetQuickLog: (memberId: string, amountMl: number) => void;
}

export function InsightsView({
  members,
  activeMember,
  logs,
  onSelectMember,
  onWidgetQuickLog,
}: InsightsViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [widgetPlatform, setWidgetPlatform] = useState<'ios' | 'android'>('ios');

  const todayKey = getLocalDayKey();
  const series = useMemo(
    () => getDailySeries(activeMember, logs, rangeDays),
    [activeMember, logs, rangeDays]
  );

  const personalStreak = useMemo(
    () => computeGentleStreak(activeMember, logs),
    [activeMember, logs]
  );
  const householdStreak = useMemo(
    () => computeHouseholdStreak(members, logs),
    [members, logs]
  );

  const averageMl = useMemo(() => {
    if (series.length === 0) return 0;
    return Math.round(series.reduce((sum, p) => sum + p.totalMl, 0) / series.length);
  }, [series]);

  const qualifyingDays = useMemo(
    () => series.filter((p) => p.hitGentleTarget).length,
    [series]
  );

  const activePoint =
    series.find((p) => p.dayKey === selectedDayKey) ?? series[series.length - 1];

  const maxChartMl = useMemo(() => {
    const highest = Math.max(activeMember.dailyGoalMl * 1.15, ...series.map((p) => p.totalMl));
    return Math.max(500, highest);
  }, [series, activeMember.dailyGoalMl]);

  const palette = MEMBER_THEMES[activeMember.theme] ?? MEMBER_THEMES.sky;
  const activeProgress = useMemo(
    () => getMemberProgress(activeMember, logs, todayKey),
    [activeMember, logs, todayKey]
  );
  const householdTop4 = useMemo(
    () => sortMembersFurthestBehind(members, logs, todayKey).slice(0, 4),
    [members, logs, todayKey]
  );

  const targetLinePct = (activeMember.dailyGoalMl / maxChartMl) * 100;
  const gentleLinePct = ((activeMember.dailyGoalMl * 0.8) / maxChartMl) * 100;

  return (
    <div className="space-y-6">
      {/* Header + Member Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Hydration Insights & Widgets
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Forgiving streaks reward hitting ≥80% of your daily goal—progress without guilt.
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {members.map((m) => {
            const selected = m.id === activeMember.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectMember(m.id);
                  setSelectedDayKey(null);
                }}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-slate-900 dark:bg-sky-600 text-white'
                    : 'bg-white dark:bg-[#101B28] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                }`}
              >
                {m.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gentle Streaks & Summary Metrics Row */}
      <section aria-label="Hydration streak metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{activeMember.name}&apos;s Gentle Streak</span>
            <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {personalStreak} days
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Consecutive days ≥ 80%
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Household Streak</span>
            <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {householdStreak} days
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Family average ≥ 80%
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {rangeDays}-Day Average
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatVolume(averageMl, activeMember.unit)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Goal {formatVolume(activeMember.dailyGoalMl, activeMember.unit)}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Qualifying Days
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {qualifyingDays} / {rangeDays}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {Math.round((qualifyingDays / rangeDays) * 100)}% consistency
          </div>
        </div>
      </section>

      {/* 7-Day & 30-Day Bar Chart with Target Line Overlay */}
      <section
        aria-label="Daily hydration chart"
        className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {activeMember.name}&apos;s Intake History
            </h2>
            {activePoint && (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                {activePoint.isToday ? 'Today' : activePoint.label}:{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {formatVolume(activePoint.totalMl, activeMember.unit)}
                </strong>{' '}
                ({activePoint.percentage}% of target)
              </p>
            )}
          </div>

          <div
            role="group"
            aria-label="Chart range"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 self-start"
          >
            <button
              type="button"
              onClick={() => setRangeDays(7)}
              aria-pressed={rangeDays === 7}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                rangeDays === 7
                  ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              onClick={() => setRangeDays(30)}
              aria-pressed={rangeDays === 30}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                rangeDays === 30
                  ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              30 Days
            </button>
          </div>
        </div>

        {/* Chart Area with 100% Goal Overlay & 80% Gentle Threshold Line */}
        <div className="relative h-64 pt-4 pb-8">
          {/* 100% Target Line Overlay */}
          <div
            className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-sky-500/80 dark:border-sky-400/75 z-10 flex justify-end"
            style={{ bottom: `calc(2rem + ${targetLinePct * 0.84}%)` }}
          >
            <span className="-mt-5 text-[11px] font-mono text-sky-700 dark:text-sky-300 bg-white/90 dark:bg-[#101B28]/90 px-1.5 tabular-nums">
              Goal {formatVolume(activeMember.dailyGoalMl, activeMember.unit, true)}
            </span>
          </div>

          {/* 80% Gentle Streak Line Overlay */}
          <div
            className="pointer-events-none absolute left-0 right-0 border-t border-dotted border-slate-300 dark:border-slate-700 z-0 flex justify-start"
            style={{ bottom: `calc(2rem + ${gentleLinePct * 0.84}%)` }}
          >
            <span className="-mt-4 text-[10px] text-slate-400 dark:text-slate-500">
              80% streak line
            </span>
          </div>

          {/* Interactive Bars */}
          <div
            className={`relative z-10 h-full flex items-end ${
              rangeDays === 7 ? 'gap-3 sm:gap-5' : 'gap-1 sm:gap-1.5'
            }`}
          >
            {series.map((pt, idx) => {
              const barPct = Math.min(100, (pt.totalMl / maxChartMl) * 100);
              const isSelected = activePoint?.dayKey === pt.dayKey;
              const showLabel = rangeDays === 7 || idx % 5 === 0 || pt.isToday;

              return (
                <button
                  key={pt.dayKey}
                  type="button"
                  onClick={() => setSelectedDayKey(pt.dayKey)}
                  aria-label={`${pt.label}: ${formatVolume(pt.totalMl, activeMember.unit)}, ${pt.percentage}% of goal`}
                  className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus-visible:outline-none"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full ${
                        rangeDays === 7 ? 'max-w-[44px] rounded-t-xl' : 'rounded-t-md'
                      } transition-all duration-300 ${
                        isSelected ? 'ring-2 ring-offset-2 ring-sky-500 dark:ring-offset-[#101B28]' : ''
                      }`}
                      style={{
                        height: `${Math.max(4, barPct)}%`,
                        backgroundColor: pt.hitGentleTarget ? palette.accentHex : undefined,
                        opacity: pt.isToday ? 1 : pt.hitGentleTarget ? 0.82 : 0.35,
                      }}
                    >
                      {!pt.hitGentleTarget && (
                        <div className="w-full h-full rounded-t-inherit bg-slate-400 dark:bg-slate-600" />
                      )}
                    </div>
                  </div>
                  <span
                    className={`mt-2 text-[11px] tabular-nums whitespace-nowrap ${
                      pt.isToday
                        ? 'font-semibold text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {showLabel ? (pt.isToday && rangeDays === 7 ? 'Today' : pt.shortLabel) : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Cross-Platform Widgets Preview (Small, Medium, Large) */}
      <section
        aria-label="Cross-platform home and lock screen widgets"
        className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Live Home & Lock Screen Widgets
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Synchronized via App Groups (iOS WidgetKit) and SharedPreferences (Android Glance). Tap the Medium widget buttons to log live.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 self-start">
            <button
              type="button"
              onClick={() => setWidgetPlatform('ios')}
              aria-pressed={widgetPlatform === 'ios'}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                widgetPlatform === 'ios'
                  ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              iOS WidgetKit
            </button>
            <button
              type="button"
              onClick={() => setWidgetPlatform('android')}
              aria-pressed={widgetPlatform === 'android'}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                widgetPlatform === 'android'
                  ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Android Glance
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Small Widget: Personal Ring */}
          <div className="md:col-span-3 flex flex-col">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Small · Personal Ring
            </span>
            <div
              className={`flex-1 p-5 flex flex-col items-center justify-between bg-[#EEF6FC] dark:bg-[#0B1624] border border-sky-200/70 dark:border-slate-700/80 ${
                widgetPlatform === 'ios' ? 'rounded-[28px]' : 'rounded-[22px]'
              }`}
            >
              <div className="w-full flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>{activeMember.name}</span>
                <span className="tabular-nums">{activeProgress.percentage}%</span>
              </div>
              <div className="my-3">
                <MemberAvatar
                  member={activeMember}
                  size="lg"
                  progressRatio={activeProgress.clampedRatio}
                />
              </div>
              <div className="text-center tabular-nums">
                <div className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {formatVolume(activeProgress.totalMl, activeMember.unit)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  of {formatVolume(activeProgress.goalMl, activeMember.unit)}
                </div>
              </div>
            </div>
          </div>

          {/* Medium Widget: Personal + Interactive Quick-Add */}
          <div className="md:col-span-5 flex flex-col">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Medium · Personal + Quick-Add
            </span>
            <div
              className={`flex-1 p-5 flex flex-col justify-between bg-[#EEF6FC] dark:bg-[#0B1624] border border-sky-200/70 dark:border-slate-700/80 ${
                widgetPlatform === 'ios' ? 'rounded-[28px]' : 'rounded-[22px]'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <MemberAvatar
                    member={activeMember}
                    size="md"
                    progressRatio={activeProgress.clampedRatio}
                  />
                  <div className="tabular-nums">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {activeMember.name} · {personalStreak}d streak
                    </div>
                    <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {formatVolume(activeProgress.totalMl, activeMember.unit)}
                    </div>
                  </div>
                </div>
                <span className="font-display text-2xl font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                  {activeProgress.percentage}%
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onWidgetQuickLog(activeMember.id, 250)}
                  aria-label={`Widget quick add 250 ml for ${activeMember.name}`}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white dark:bg-[#142336] hover:bg-sky-50 dark:hover:bg-sky-950/60 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{formatVolume(250, activeMember.unit)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onWidgetQuickLog(activeMember.id, 500)}
                  aria-label={`Widget quick add 500 ml for ${activeMember.name}`}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{formatVolume(500, activeMember.unit)}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Large Widget: 4-Member Household Overview */}
          <div className="md:col-span-4 flex flex-col">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Large · 4-Member Household
            </span>
            <div
              className={`flex-1 p-5 flex flex-col justify-between bg-[#EEF6FC] dark:bg-[#0B1624] border border-sky-200/70 dark:border-slate-700/80 ${
                widgetPlatform === 'ios' ? 'rounded-[28px]' : 'rounded-[22px]'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
                <span className="font-medium text-slate-700 dark:text-slate-200">Household</span>
                <span className="tabular-nums">{householdStreak}d family streak</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {householdTop4.map((item) => (
                  <div key={item.member.id} className="flex items-center gap-2 min-w-0">
                    <MemberAvatar
                      member={item.member}
                      size="sm"
                      progressRatio={item.clampedRatio}
                    />
                    <div className="min-w-0 tabular-nums">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.member.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.percentage}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
