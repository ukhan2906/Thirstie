import { useCallback, useEffect, useState } from 'react';
import { createSeedState } from '../data/seedData';
import type {
  ContainerPreset,
  DrinkType,
  DynamicTypeScale,
  HydrationState,
  Member,
  MemberRole,
  MemberThemeKey,
  ReminderSchedule,
  VolumeUnit,
  WaterLog,
} from '../types/hydration';
import {
  formatVolume,
  generateHouseholdInviteCode,
  getEffectiveHydrationMl,
  getLocalDayKey,
  getMemberDayLogs,
  getMemberProgress,
} from '../utils/hydrationLogic';
import { parseVoicePhrase, type ParsedVoiceCommand } from '../utils/voiceRouter';

const STORAGE_KEY = 'thirstie_household_state_v1';
const LEGACY_STORAGE_KEY = 'dewdrop_household_state_v1';

export interface UndoToastState {
  id: string;
  logId: string;
  message: string;
  memberName: string;
}

export interface NotificationBannerState {
  id: string;
  memberId: string;
  memberName: string;
  title: string;
  body: string;
  unit: VolumeUnit;
}

export interface VoiceExecutionResult {
  parsed: ParsedVoiceCommand;
  spokenResponse: string;
  success: boolean;
}

function loadInitialState(): HydrationState {
  if (typeof window === 'undefined') {
    return createSeedState();
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as HydrationState;
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.members) &&
      parsed.members.length > 0 &&
      Array.isArray(parsed.containers)
    ) {
      return parsed;
    }
  } catch {
    // Fallback to clean seed state if localStorage is corrupt or unavailable
  }
  return createSeedState();
}

function makeHlc(deviceId: string): string {
  const now = new Date().toISOString();
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `${now}-${rand}-${deviceId}`;
}

export function useHydrationStore() {
  const [state, setState] = useState<HydrationState>(loadInitialState);
  const [toast, setToast] = useState<UndoToastState | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeNotification, setActiveNotification] = useState<NotificationBannerState | null>(null);
  const [lastRippleAt, setLastRippleAt] = useState<number>(0);

  // Persist offline-first state synchronously on change
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [state]);

  // Sync dark mode class and dynamic type scale to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.typeScale = state.preferences.typeScale;
  }, [state.preferences.theme, state.preferences.typeScale]);

  // Auto-dismiss toast after 6s
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Auto-dismiss quiet status banner after 4s
  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const triggerHaptic = useCallback(
    (pattern: number | number[] = 12) => {
      if (!state.preferences.hapticsEnabled) return;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(pattern);
        } catch {
          // Ignore unsupported vibrate errors
        }
      }
    },
    [state.preferences.hapticsEnabled]
  );

  const setActiveMember = useCallback(
    (memberId: string) => {
      triggerHaptic(8);
      setState((prev) => ({ ...prev, activeMemberId: memberId }));
    },
    [triggerHaptic]
  );

  const setOperatorMember = useCallback((memberId: string) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, operatorMemberId: memberId },
    }));
  }, []);

  const logWater = useCallback(
    (params: {
      memberId: string;
      amountMl: number;
      drinkType?: DrinkType;
      containerLabel?: string;
      source?: WaterLog['source'];
      loggedByMemberId?: string;
      showToast?: boolean;
    }): WaterLog | null => {
      const cleanAmount = Math.round(params.amountMl);
      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return null;

      let createdLog: WaterLog | null = null;
      let targetMember: Member | undefined;

      setState((prev) => {
        targetMember = prev.members.find((m) => m.id === params.memberId);
        if (!targetMember) return prev;

        const now = new Date();
        const drinkType = params.drinkType ?? 'water';
        const operatorId =
          params.loggedByMemberId ??
          (prev.preferences.operatorMemberId !== params.memberId
            ? prev.preferences.operatorMemberId
            : undefined);

        const newLog: WaterLog = {
          id: `log_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          householdId: prev.household.id,
          memberId: params.memberId,
          amountMl: cleanAmount,
          effectiveMl: getEffectiveHydrationMl(cleanAmount, drinkType),
          drinkType,
          containerLabel: params.containerLabel || 'Custom',
          loggedAt: now.toISOString(),
          dayKey: getLocalDayKey(now),
          loggedByMemberId: operatorId,
          source: params.source ?? (operatorId ? 'caregiver' : 'tap'),
          sync: {
            hlcTimestamp: makeHlc(prev.household.deviceId),
            deviceId: prev.household.deviceId,
            revision: 1,
            syncStatus: prev.household.cloudSyncEnabled ? 'synced' : 'local',
            deletedAt: null,
          },
        };

        createdLog = newLog;

        return {
          ...prev,
          household: prev.household.cloudSyncEnabled
            ? { ...prev.household, lastSyncedAt: now.toISOString() }
            : prev.household,
          logs: [newLog, ...prev.logs],
        };
      });

      triggerHaptic([10, 20, 12]);
      setLastRippleAt(Date.now());

      if (createdLog && targetMember && params.showToast !== false) {
        const volStr = formatVolume(cleanAmount, targetMember.unit);
        setToast({
          id: `toast_${Date.now()}`,
          logId: (createdLog as WaterLog).id,
          message: `Added ${volStr} for ${targetMember.name}`,
          memberName: targetMember.name,
        });
      }

      return createdLog;
    },
    [triggerHaptic]
  );

  const deleteLog = useCallback(
    (logId: string) => {
      triggerHaptic(15);
      setState((prev) => ({
        ...prev,
        logs: prev.logs.map((l) =>
          l.id === logId
            ? {
                ...l,
                sync: {
                  ...l.sync,
                  revision: l.sync.revision + 1,
                  deletedAt: new Date().toISOString(),
                },
              }
            : l
        ),
      }));
      setToast((prev) => (prev?.logId === logId ? null : prev));
    },
    [triggerHaptic]
  );

  const updateLog = useCallback(
    (logId: string, patch: { amountMl: number; drinkType: DrinkType; containerLabel: string }) => {
      const cleanAmount = Math.round(patch.amountMl);
      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return;

      setState((prev) => ({
        ...prev,
        logs: prev.logs.map((l) =>
          l.id === logId
            ? {
                ...l,
                amountMl: cleanAmount,
                effectiveMl: getEffectiveHydrationMl(cleanAmount, patch.drinkType),
                drinkType: patch.drinkType,
                containerLabel: patch.containerLabel,
                sync: {
                  ...l.sync,
                  hlcTimestamp: makeHlc(prev.household.deviceId),
                  revision: l.sync.revision + 1,
                },
              }
            : l
        ),
      }));
      setStatusMessage('Updated hydration entry');
    },
    []
  );

  const undoLastForMember = useCallback(
    (memberId: string): WaterLog | null => {
      const dayLogs = getMemberDayLogs(state.logs, memberId, getLocalDayKey());
      if (dayLogs.length === 0) return null;
      const latest = dayLogs[0];
      deleteLog(latest.id);
      return latest;
    },
    [state.logs, deleteLog]
  );

  const executeVoiceInput = useCallback(
    (rawInput: string): VoiceExecutionResult => {
      const parsed = parseVoicePhrase(
        rawInput,
        state.members,
        state.containers,
        state.activeMemberId
      );

      if (parsed.action === 'unknown' || !parsed.memberId) {
        return {
          parsed,
          spokenResponse: parsed.errorMessage ?? 'Could not understand that hydration command.',
          success: false,
        };
      }

      const member = state.members.find((m) => m.id === parsed.memberId);
      if (!member) {
        return {
          parsed,
          spokenResponse: 'Member profile not found in this household.',
          success: false,
        };
      }

      if (parsed.action === 'log_water' && parsed.amountMl) {
        logWater({
          memberId: member.id,
          amountMl: parsed.amountMl,
          drinkType: parsed.drinkType,
          containerLabel: parsed.containerLabel,
          source: 'voice',
        });
        const newTotal =
          getMemberProgress(member, state.logs, getLocalDayKey()).totalMl + parsed.amountMl;
        const pct = Math.round((newTotal / member.dailyGoalMl) * 100);
        return {
          parsed,
          spokenResponse: `Logged ${formatVolume(parsed.amountMl, member.unit)} for ${member.name}. Today's total is now ${formatVolume(newTotal, member.unit)} (${pct}% of goal).`,
          success: true,
        };
      }

      if (parsed.action === 'query_intake') {
        const progress = getMemberProgress(member, state.logs, getLocalDayKey());
        return {
          parsed,
          spokenResponse: `${member.name} has had ${formatVolume(progress.totalMl, member.unit)} today — ${progress.percentage}% of their ${formatVolume(progress.goalMl, member.unit)} goal (${formatVolume(progress.remainingMl, member.unit)} remaining).`,
          success: true,
        };
      }

      if (parsed.action === 'undo_last') {
        const removed = undoLastForMember(member.id);
        if (!removed) {
          return {
            parsed,
            spokenResponse: `No logs left to undo for ${member.name} today.`,
            success: false,
          };
        }
        return {
          parsed,
          spokenResponse: `Removed ${member.name}'s last entry of ${formatVolume(removed.amountMl, member.unit)}.`,
          success: true,
        };
      }

      return {
        parsed,
        spokenResponse: 'Command could not be completed.',
        success: false,
      };
    },
    [state.members, state.containers, state.activeMemberId, state.logs, logWater, undoLastForMember]
  );

  const addMember = useCallback(
    (input: {
      name: string;
      role: MemberRole;
      theme: MemberThemeKey;
      unit: VolumeUnit;
      dailyGoalMl: number;
    }) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      const nowIso = new Date().toISOString();
      const id = `mem_${Date.now()}`;

      setState((prev) => {
        const defaultContainer =
          input.role === 'kid'
            ? prev.containers.find((c) => c.amountMl <= 200)?.id ?? prev.containers[0]?.id ?? 'cnt_glass'
            : prev.containers.find((c) => c.amountMl === 250)?.id ?? prev.containers[0]?.id ?? 'cnt_glass';

        const member: Member = {
          id,
          householdId: prev.household.id,
          name: trimmed,
          role: input.role,
          theme: input.theme,
          unit: input.unit,
          dailyGoalMl: Math.max(400, Math.round(input.dailyGoalMl)),
          archived: false,
          defaultContainerId: defaultContainer,
          reminder: {
            memberId: id,
            enabled: true,
            wakeTime: input.role === 'kid' ? '07:30' : '07:00',
            sleepTime: input.role === 'kid' ? '20:00' : '22:00',
            intervalMinutes: 90,
            goalAwareSuppression: true,
            recentLogCooldownMinutes: 45,
            snoozedUntilIso: null,
          },
          createdAt: nowIso,
          sync: {
            hlcTimestamp: makeHlc(prev.household.deviceId),
            deviceId: prev.household.deviceId,
            revision: 1,
            syncStatus: prev.household.cloudSyncEnabled ? 'synced' : 'local',
          },
        };

        return {
          ...prev,
          members: [...prev.members, member],
          activeMemberId: id,
        };
      });
      setStatusMessage(`Added ${trimmed} to household`);
    },
    []
  );

  const updateMember = useCallback(
    (
      memberId: string,
      patch: Partial<Pick<Member, 'name' | 'role' | 'theme' | 'unit' | 'dailyGoalMl' | 'archived' | 'defaultContainerId'>>
    ) => {
      setState((prev) => {
        const updatedMembers = prev.members.map((m) =>
          m.id === memberId
            ? {
                ...m,
                ...patch,
                sync: {
                  ...m.sync,
                  hlcTimestamp: makeHlc(prev.household.deviceId),
                  revision: m.sync.revision + 1,
                },
              }
            : m
        );

        const activeStillValid = updatedMembers.some(
          (m) => m.id === prev.activeMemberId && !m.archived
        );
        const fallbackActive =
          updatedMembers.find((m) => !m.archived)?.id ?? prev.activeMemberId;

        return {
          ...prev,
          members: updatedMembers,
          activeMemberId: activeStillValid ? prev.activeMemberId : fallbackActive,
        };
      });
    },
    []
  );

  const updateReminder = useCallback(
    (memberId: string, patch: Partial<ReminderSchedule>) => {
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? {
                ...m,
                reminder: { ...m.reminder, ...patch },
              }
            : m
        ),
      }));
    },
    []
  );

  const snoozeMemberReminder = useCallback(
    (memberId: string, minutes = 30) => {
      const untilIso = new Date(Date.now() + minutes * 60000).toISOString();
      updateReminder(memberId, { snoozedUntilIso: untilIso });
      const member = state.members.find((m) => m.id === memberId);
      setActiveNotification(null);
      setStatusMessage(
        `Snoozed reminders for ${member?.name ?? 'member'} (${minutes}m)`
      );
    },
    [updateReminder, state.members]
  );

  const triggerInteractiveNotification = useCallback(
    (memberId: string) => {
      const member = state.members.find((m) => m.id === memberId);
      if (!member) return;
      const progress = getMemberProgress(member, state.logs, getLocalDayKey());
      triggerHaptic([15, 30, 15]);
      setActiveNotification({
        id: `notif_${Date.now()}`,
        memberId: member.id,
        memberName: member.name,
        title: `Time for a sip, ${member.name}`,
        body: `Currently at ${progress.percentage}% (${formatVolume(progress.totalMl, member.unit)} of ${formatVolume(progress.goalMl, member.unit)}).`,
        unit: member.unit,
      });
    },
    [state.members, state.logs, triggerHaptic]
  );

  const addContainerPreset = useCallback(
    (input: { label: string; amountMl: number; icon: ContainerPreset['icon'] }) => {
      const label = input.label.trim();
      const amountMl = Math.round(input.amountMl);
      if (!label || !Number.isFinite(amountMl) || amountMl < 30) return;

      setState((prev) => ({
        ...prev,
        containers: [
          ...prev.containers,
          {
            id: `cnt_${Date.now()}`,
            householdId: prev.household.id,
            label,
            amountMl,
            icon: input.icon,
            sortOrder: prev.containers.length + 1,
          },
        ],
      }));
      setStatusMessage(`Added "${label}" container preset`);
    },
    []
  );

  const deleteContainerPreset = useCallback((containerId: string) => {
    setState((prev) => {
      if (prev.containers.length <= 1) return prev;
      return {
        ...prev,
        containers: prev.containers.filter((c) => c.id !== containerId),
      };
    });
  }, []);

  const toggleCloudSync = useCallback((enabled: boolean) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      household: {
        ...prev.household,
        cloudSyncEnabled: enabled,
        lastSyncedAt: enabled ? nowIso : prev.household.lastSyncedAt,
      },
      logs: prev.logs.map((l) => ({
        ...l,
        sync: { ...l.sync, syncStatus: enabled ? 'synced' : 'local' },
      })),
    }));
    setStatusMessage(
      enabled
        ? 'Household Cloud Sync enabled — invite code ready'
        : 'Switched back to Local-Only offline mode'
    );
  }, []);

  const regenerateInviteCode = useCallback(() => {
    const code = generateHouseholdInviteCode();
    setState((prev) => ({
      ...prev,
      household: {
        ...prev.household,
        inviteCode: code,
        lastSyncedAt: prev.household.cloudSyncEnabled ? new Date().toISOString() : null,
      },
    }));
    setStatusMessage(`New invite code generated: ${code}`);
  }, []);

  const updateHouseholdName = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      household: { ...prev.household, name: trimmed },
    }));
  }, []);

  const setTheme = useCallback((theme: 'light' | 'dark') => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme },
    }));
  }, []);

  const setTypeScale = useCallback((typeScale: DynamicTypeScale) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, typeScale },
    }));
  }, []);

  const setHapticsEnabled = useCallback((hapticsEnabled: boolean) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, hapticsEnabled },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    setState((prev) => ({
      ...fresh,
      preferences: prev.preferences,
    }));
    setToast(null);
    setActiveNotification(null);
    setStatusMessage('Restored sample household data');
  }, []);

  const activeMembers = state.members.filter((m) => !m.archived);
  const activeMember =
    activeMembers.find((m) => m.id === state.activeMemberId) ?? activeMembers[0] ?? state.members[0];

  return {
    state,
    activeMembers,
    activeMember,
    toast,
    dismissToast: () => setToast(null),
    statusMessage,
    activeNotification,
    dismissNotification: () => setActiveNotification(null),
    lastRippleAt,
    setActiveMember,
    setOperatorMember,
    logWater,
    deleteLog,
    updateLog,
    undoLastForMember,
    executeVoiceInput,
    addMember,
    updateMember,
    updateReminder,
    snoozeMemberReminder,
    triggerInteractiveNotification,
    addContainerPreset,
    deleteContainerPreset,
    toggleCloudSync,
    regenerateInviteCode,
    updateHouseholdName,
    setTheme,
    setTypeScale,
    setHapticsEnabled,
    resetDemoData,
  };
}
