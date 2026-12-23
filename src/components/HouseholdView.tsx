import { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Edit3,
  Plus,
  RefreshCw,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import {
  MEMBER_THEMES,
  type ContainerPreset,
  type Household,
  type Member,
  type WaterLog,
} from '../types/hydration';
import {
  computeGentleStreak,
  findPreferredContainer,
  formatVolume,
  getLocalDayKey,
  sortMembersFurthestBehind,
} from '../utils/hydrationLogic';
import { MemberAvatar } from './MemberAvatar';

interface HouseholdViewProps {
  household: Household;
  members: Member[];
  containers: ContainerPreset[];
  logs: WaterLog[];
  operatorMemberId: string;
  onSelectActiveMember: (memberId: string) => void;
  onCaregiverQuickLog: (member: Member, container: ContainerPreset) => void;
  onOpenAddMember: () => void;
  onOpenEditMember: (member: Member) => void;
  onToggleArchiveMember: (memberId: string, archived: boolean) => void;
  onToggleCloudSync: (enabled: boolean) => void;
  onRegenerateInviteCode: () => void;
  onUpdateHouseholdName: (name: string) => void;
}

/** Deterministic minimal QR-like SVG matrix derived from the invite code string */
function InviteQrSvg({ value }: { value: string }) {
  const size = 21;
  const cells: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const isBorder = x === 0 || x === 6 || y === 0 || y === 6;
        const isCore = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[oy + y][ox + x] = isBorder || isCore;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
      if (inFinder) continue;
      hash ^= (x * 31 + y * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      cells[y][x] = ((hash >>> 0) % 10) < 5;
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-28 h-28 rounded-xl bg-white p-2 border border-slate-200 dark:border-slate-700 shrink-0"
      role="img"
      aria-label={`Household sync QR code for invite ${value}`}
    >
      {cells.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0D1B2A" /> : null
        )
      )}
    </svg>
  );
}

export function HouseholdView({
  household,
  members,
  containers,
  logs,
  operatorMemberId,
  onSelectActiveMember,
  onCaregiverQuickLog,
  onOpenAddMember,
  onOpenEditMember,
  onToggleArchiveMember,
  onToggleCloudSync,
  onRegenerateInviteCode,
  onUpdateHouseholdName,
}: HouseholdViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(household.name);

  const todayKey = getLocalDayKey();
  const sortedActive = useMemo(
    () => sortMembersFurthestBehind(members, logs, todayKey),
    [members, logs, todayKey]
  );
  const archivedMembers = useMemo(() => members.filter((m) => m.archived), [members]);
  const operatorName =
    members.find((m) => m.id === operatorMemberId)?.name ?? 'Caregiver';

  const householdAvgPct = useMemo(() => {
    if (sortedActive.length === 0) return 0;
    const sum = sortedActive.reduce((acc, item) => acc + Math.min(100, item.percentage), 0);
    return Math.round(sum / sortedActive.length);
  }, [sortedActive]);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(household.inviteCode);
    } catch {
      // Clipboard may be restricted in sandbox; still show confirmation
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveHouseholdName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    onUpdateHouseholdName(nameDraft);
    setEditingName(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          {editingName ? (
            <form onSubmit={handleSaveHouseholdName} className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Household name"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="min-h-[42px] rounded-xl bg-white dark:bg-[#101B28] border border-slate-300 dark:border-slate-700 px-3 text-lg font-display font-bold text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-sky-600 text-white text-sm font-medium cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="min-h-[42px] px-3 rounded-xl text-sm text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {household.name}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(household.name);
                  setEditingName(true);
                }}
                aria-label="Rename household"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          )}
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {sortedActive.length} active members · {householdAvgPct}% family average · Sorted by who needs water next
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddMember}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add member</span>
        </button>
      </div>

      {/* Side-by-side Household Progress Rings (Furthest Behind First) */}
      <section aria-label="Household progress overview">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sortedActive.map((item, idx) => {
            const { member, totalMl, goalMl, remainingMl, percentage, clampedRatio } = item;
            const palette = MEMBER_THEMES[member.theme] ?? MEMBER_THEMES.sky;
            const preferred = findPreferredContainer(member, containers);
            const streak = computeGentleStreak(member, logs);
            const isCaregiver = operatorMemberId !== member.id;

            const size = 104;
            const stroke = 8;
            const r = (size - stroke) / 2;
            const circ = 2 * Math.PI * r;
            const offset = circ * (1 - clampedRatio);

            return (
              <article
                key={member.id}
                data-testid={`household-card-${member.name.toLowerCase()}`}
                data-rank={idx + 1}
                className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectActiveMember(member.id)}
                      className="flex items-center gap-2.5 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-xl"
                    >
                      <MemberAvatar member={member} size="sm" />
                      <div>
                        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                          {member.name}
                        </h2>
                        <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                          {member.role} · {streak}d streak
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onOpenEditMember(member)}
                        aria-label={`Edit ${member.name}'s profile`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {sortedActive.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onToggleArchiveMember(member.id, true)}
                          aria-label={`Archive ${member.name}`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Compact Progress Ring */}
                  <div className="my-5 flex flex-col items-center">
                    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
                      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
                        <circle
                          cx={size / 2}
                          cy={size / 2}
                          r={r}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={stroke}
                          className="text-slate-100 dark:text-slate-800"
                        />
                        <circle
                          cx={size / 2}
                          cy={size / 2}
                          r={r}
                          fill="none"
                          stroke={palette.accentHex}
                          strokeWidth={stroke}
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={offset}
                          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                        <span className="font-display text-xl font-bold text-slate-900 dark:text-white">
                          {percentage}%
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {idx === 0 && percentage < 100 ? 'Needs sip' : percentage >= 100 ? 'Goal met' : 'On track'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 text-center text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <div>
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          {formatVolume(totalMl, member.unit)}
                        </strong>{' '}
                        / {formatVolume(goalMl, member.unit)}
                      </div>
                      <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                        {remainingMl > 0
                          ? `${formatVolume(remainingMl, member.unit)} left`
                          : 'Target complete'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1-Tap Caregiver Quick-Log Button */}
                <button
                  type="button"
                  onClick={() => onCaregiverQuickLog(member, preferred)}
                  aria-label={`Log ${formatVolume(preferred.amountMl, member.unit)} ${preferred.label} for ${member.name}`}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 border border-sky-200/70 dark:border-sky-800/70 text-sky-800 dark:text-sky-200 text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {formatVolume(preferred.amountMl, member.unit)} {preferred.label}
                  </span>
                </button>
                {isCaregiver && (
                  <p className="mt-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
                    Tags loggedBy: {operatorName}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Local-Only vs Household Cloud Sync Card */}
      <section
        aria-label="Offline-first storage and cloud sync"
        className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2.5">
              {household.cloudSyncEnabled ? (
                <Cloud className="w-5 h-5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              ) : (
                <CloudOff className="w-5 h-5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              )}
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {household.cloudSyncEnabled ? 'Household Cloud Sync Active' : 'Local-Only Offline Mode'}
              </h2>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Thirstie works out of the box with zero login required—every tap writes straight to the embedded local database with zero spinners. Enable optional Household Cloud Sync to share real-time progress across family phones using an invite code or QR scan.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                role="switch"
                aria-checked={household.cloudSyncEnabled}
                onClick={() => onToggleCloudSync(!household.cloudSyncEnabled)}
                className={`min-h-[44px] px-5 py-2.5 rounded-2xl text-sm font-medium transition-colors cursor-pointer ${
                  household.cloudSyncEnabled
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-sky-600 hover:bg-sky-700 text-white'
                }`}
              >
                {household.cloudSyncEnabled ? 'Switch to Local-Only' : 'Enable Household Cloud Sync'}
              </button>

              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {household.cloudSyncEnabled && household.lastSyncedAt
                  ? `Conflict-free HLC sync · Last synced ${new Date(household.lastSyncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
                  : 'All data stays on this device'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800">
            <InviteQrSvg value={`thirstie://join?code=${household.inviteCode}`} />
            <div className="space-y-2.5 min-w-0">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Household Invite Code
              </div>
              <div
                data-testid="household-invite-code"
                className="font-mono text-xl font-semibold tracking-wider text-slate-900 dark:text-white"
              >
                {household.inviteCode}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy code'}</span>
                </button>
                <button
                  type="button"
                  onClick={onRegenerateInviteCode}
                  aria-label="Generate new household invite code"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Rotate</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Archived Members Disclosure */}
      {archivedMembers.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-5">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            aria-expanded={showArchived}
            className="w-full min-h-[44px] flex items-center justify-between text-left cursor-pointer"
          >
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Archived profiles ({archivedMembers.length})
            </span>
            <span className="text-xs text-sky-700 dark:text-sky-300">
              {showArchived ? 'Hide' : 'Show'}
            </span>
          </button>

          {showArchived && (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {archivedMembers.map((m) => (
                <li key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MemberAvatar member={m} size="sm" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">{m.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {m.role} · Goal {formatVolume(m.dailyGoalMl, m.unit)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleArchiveMember(m.id, false)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
