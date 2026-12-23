import { useState } from 'react';
import {
  Bell,
  Check,
  Download,
  Mic,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  AppPreferences,
  ContainerIconKey,
  ContainerPreset,
  DynamicTypeScale,
  HydrationState,
  Member,
  ReminderSchedule,
} from '../types/hydration';
import { exportLogsToCsv, exportStateToJson, formatVolume } from '../utils/hydrationLogic';
import { evaluateMemberReminder } from '../utils/reminderEngine';
import { ContainerIcon } from './HomeView';

interface SettingsViewProps {
  state: HydrationState;
  activeMembers: Member[];
  preferences: AppPreferences;
  onSetTheme: (theme: 'light' | 'dark') => void;
  onSetTypeScale: (scale: DynamicTypeScale) => void;
  onSetHaptics: (enabled: boolean) => void;
  onUpdateReminder: (memberId: string, patch: Partial<ReminderSchedule>) => void;
  onTriggerTestNotification: (memberId: string) => void;
  onAddContainer: (input: { label: string; amountMl: number; icon: ContainerIconKey }) => void;
  onDeleteContainer: (containerId: string) => void;
  onOpenVoiceModal: () => void;
  onResetDemoData: () => void;
}

const SIRI_SHORTCUTS = [
  { id: 'sc_glass', title: 'Log 1 glass of water for me', phrase: 'Hey Siri, log 1 glass of water in Thirstie' },
  { id: 'sc_kid', title: 'Log water for family member', phrase: 'Hey Siri, log 1 kids cup for Noah in Thirstie' },
  { id: 'sc_query', title: 'Check household hydration', phrase: 'Hey Siri, how much water has Maya had today?' },
];

export function SettingsView({
  state,
  activeMembers,
  preferences,
  onSetTheme,
  onSetTypeScale,
  onSetHaptics,
  onUpdateReminder,
  onTriggerTestNotification,
  onAddContainer,
  onDeleteContainer,
  onOpenVoiceModal,
  onResetDemoData,
}: SettingsViewProps) {
  const [selectedReminderMemberId, setSelectedReminderMemberId] = useState(
    activeMembers[0]?.id ?? ''
  );
  const [newLabel, setNewLabel] = useState('');
  const [newAmountMl, setNewAmountMl] = useState('350');
  const [newIcon, setNewIcon] = useState<ContainerIconKey>('glass');
  const [containerError, setContainerError] = useState('');
  const [donatedShortcuts, setDonatedShortcuts] = useState<Record<string, boolean>>({});
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const selectedMember =
    activeMembers.find((m) => m.id === selectedReminderMemberId) ?? activeMembers[0];
  const reminderEval = selectedMember
    ? evaluateMemberReminder(selectedMember, state.logs)
    : null;

  const handleAddContainer = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(newAmountMl, 10);
    if (!newLabel.trim()) {
      setContainerError('Enter a vessel name (e.g., Travel Mug).');
      return;
    }
    if (!Number.isFinite(amount) || amount < 30 || amount > 3000) {
      setContainerError('Enter a volume between 30 ml and 3000 ml.');
      return;
    }
    setContainerError('');
    onAddContainer({ label: newLabel.trim(), amountMl: amount, icon: newIcon });
    setNewLabel('');
    setNewAmountMl('350');
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportNotice(`Downloaded ${filename}`);
    window.setTimeout(() => setExportNotice(null), 3500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings, Reminders & Voice Setup
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize quiet hours per family member, smart containers, accessibility, and hands-free shortcuts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Reminders & Voice Setup */}
        <div className="lg:col-span-7 space-y-6">
          {/* Per-Member Reminder Schedules & Quiet Hours */}
          {selectedMember && (
            <section
              aria-label="Per-member reminder schedule"
              className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Reminders & Quiet Hours
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {activeMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedReminderMemberId(m.id)}
                      className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                        m.id === selectedMember.id
                          ? 'bg-slate-900 dark:bg-sky-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Enable gentle reminders for {selectedMember.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Interactive OS notifications include +250ml, +500ml, and Snooze 30m.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedMember.reminder.enabled}
                    aria-label={`Toggle reminders for ${selectedMember.name}`}
                    onClick={() =>
                      onUpdateReminder(selectedMember.id, {
                        enabled: !selectedMember.reminder.enabled,
                      })
                    }
                    className={`min-h-[36px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                      selectedMember.reminder.enabled
                        ? 'bg-sky-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                        selectedMember.reminder.enabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="wake-time-input"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Wake time
                    </label>
                    <input
                      id="wake-time-input"
                      type="time"
                      value={selectedMember.reminder.wakeTime}
                      onChange={(e) =>
                        onUpdateReminder(selectedMember.id, { wakeTime: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sleep-time-input"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Quiet hours start
                    </label>
                    <input
                      id="sleep-time-input"
                      type="time"
                      value={selectedMember.reminder.sleepTime}
                      onChange={(e) =>
                        onUpdateReminder(selectedMember.id, { sleepTime: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="interval-select"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Adaptive interval
                    </label>
                    <select
                      id="interval-select"
                      value={selectedMember.reminder.intervalMinutes}
                      onChange={(e) =>
                        onUpdateReminder(selectedMember.id, {
                          intervalMinutes: Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white tabular-nums"
                    >
                      <option value={45}>Every 45 min</option>
                      <option value={60}>Every 60 min</option>
                      <option value={75}>Every 75 min</option>
                      <option value={90}>Every 90 min</option>
                      <option value={120}>Every 2 hours</option>
                      <option value={180}>Every 3 hours</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Goal-aware suppression
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Automatically skip nudges if logged within {selectedMember.reminder.recentLogCooldownMinutes}m or ahead of daytime pace.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedMember.reminder.goalAwareSuppression}
                    aria-label="Toggle goal-aware suppression"
                    onClick={() =>
                      onUpdateReminder(selectedMember.id, {
                        goalAwareSuppression: !selectedMember.reminder.goalAwareSuppression,
                      })
                    }
                    className={`min-h-[36px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                      selectedMember.reminder.goalAwareSuppression
                        ? 'bg-sky-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                        selectedMember.reminder.goalAwareSuppression ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {reminderEval && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <strong className="font-semibold text-slate-900 dark:text-white">
                        {reminderEval.headline}:
                      </strong>{' '}
                      {reminderEval.detail}
                    </div>
                    <button
                      type="button"
                      onClick={() => onTriggerTestNotification(selectedMember.id)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Send test banner
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Voice Setup: Siri Shortcuts & Google Assistant */}
          <section
            aria-label="Siri and Google Assistant voice setup"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Hands-Free Voice Setup
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenVoiceModal}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open live phrase tester
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
                  iOS App Intents · One-Tap Siri Shortcut Donation
                </h3>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {SIRI_SHORTCUTS.map((sc) => {
                    const donated = !!donatedShortcuts[sc.id];
                    return (
                      <li
                        key={sc.id}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white">
                            {sc.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            &ldquo;{sc.phrase}&rdquo;
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDonatedShortcuts((prev) => ({ ...prev, [sc.id]: true }))
                          }
                          className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                            donated
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {donated && <Check className="w-3.5 h-3.5" />}
                          <span>{donated ? 'Added to Siri' : 'Add to Siri'}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                  Android App Actions · Google Assistant Setup
                </h3>
                <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>Thirstie registers <code className="font-mono text-sky-700 dark:text-sky-300">actions.intent.CREATE_THING</code> and custom water capabilities in <code className="font-mono">shortcuts.xml</code>.</li>
                  <li>Say &ldquo;Hey Google, add 500ml of water for me in Thirstie&rdquo; even while the screen is locked.</li>
                  <li>Intents dispatch directly to <code className="font-mono">thirstie://log-water</code> via the shared headless router.</li>
                </ol>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Appearance, Containers, Data Export */}
        <div className="lg:col-span-5 space-y-6">
          {/* Appearance & Accessibility */}
          <section
            aria-label="Appearance and accessibility"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Appearance & Accessibility
            </h2>

            {/* Light / Dark Mode Switch */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Theme</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Adaptive Light & Dark surfaces
                </div>
              </div>
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onSetTheme('light')}
                  aria-pressed={preferences.theme === 'light'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    preferences.theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetTheme('dark')}
                  aria-pressed={preferences.theme === 'dark'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    preferences.theme === 'dark'
                      ? 'bg-[#192A3D] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            {/* Dynamic Type Scaling */}
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-white mb-2">
                Dynamic Type Scaling
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
                {(
                  [
                    { id: 'standard', label: 'Standard' },
                    { id: 'large', label: 'Large' },
                    { id: 'xlarge', label: 'Extra Large' },
                  ] as Array<{ id: DynamicTypeScale; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetTypeScale(opt.id)}
                    aria-pressed={preferences.typeScale === opt.id}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      preferences.typeScale === opt.id
                        ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Haptic Feedback */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Haptic feedback
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Subtle tactile tap on every logged sip
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.hapticsEnabled}
                aria-label="Toggle haptic feedback"
                onClick={() => onSetHaptics(!preferences.hapticsEnabled)}
                className={`min-h-[36px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  preferences.hapticsEnabled
                    ? 'bg-sky-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                    preferences.hapticsEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Custom Smart Containers */}
          <section
            aria-label="Custom smart containers"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
              Smart Container Presets
            </h2>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800 mb-4">
              {state.containers.map((c: ContainerPreset) => (
                <li key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                      <ContainerIcon icon={c.icon} />
                    </span>
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        {c.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatVolume(c.amountMl, 'ml')} · {formatVolume(c.amountMl, 'oz')}
                      </div>
                    </div>
                  </div>
                  {state.containers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteContainer(c.id)}
                      aria-label={`Remove ${c.label} preset`}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <form
              onSubmit={handleAddContainer}
              className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3"
            >
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Vessel name (e.g. Mug)"
                  aria-label="New container label"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="col-span-6 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-3 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  placeholder="ml"
                  aria-label="New container milliliters"
                  value={newAmountMl}
                  onChange={(e) => setNewAmountMl(e.target.value)}
                  className="col-span-3 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-2.5 text-xs tabular-nums text-slate-900 dark:text-white"
                />
                <select
                  aria-label="New container icon"
                  value={newIcon}
                  onChange={(e) => setNewIcon(e.target.value as ContainerIconKey)}
                  className="col-span-3 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="glass">Glass</option>
                  <option value="bottle">Bottle</option>
                  <option value="flask">Flask</option>
                  <option value="kidcup">Cup</option>
                  <option value="mug">Mug</option>
                </select>
              </div>
              {containerError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{containerError}</p>
              )}
              <button
                type="submit"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add container preset</span>
              </button>
            </form>
          </section>

          {/* Data Export & Reset */}
          <section
            aria-label="Export hydration data"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Data Export & Portability
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Export your entire household hydration log in one tap—no account lock-in.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  triggerDownload(exportLogsToCsv(state), 'thirstie-hydration-logs.csv', 'text/csv')
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    exportStateToJson(state),
                    'thirstie-household-backup.json',
                    'application/json'
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON</span>
              </button>
            </div>

            {exportNotice && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {exportNotice}
              </p>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onResetDemoData}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset sample household data</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
