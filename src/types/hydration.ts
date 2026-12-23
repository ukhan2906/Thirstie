export type VolumeUnit = 'ml' | 'oz';

export type MemberRole = 'adult' | 'kid' | 'senior';

export type MemberThemeKey = 'sky' | 'sage' | 'amber' | 'lavender' | 'coral';

export type DrinkType = 'water' | 'sparkling' | 'tea' | 'coffee' | 'electrolytes';

export type ContainerIconKey = 'glass' | 'bottle' | 'flask' | 'kidcup' | 'mug' | 'carafe';

export type DynamicTypeScale = 'standard' | 'large' | 'xlarge';

export type AppTab = 'home' | 'household' | 'insights' | 'settings' | 'blueprint';

export interface SyncMetadata {
  hlcTimestamp: string;
  deviceId: string;
  revision: number;
  syncStatus: 'local' | 'synced' | 'pending';
  deletedAt?: string | null;
}

export interface ReminderSchedule {
  memberId: string;
  enabled: boolean;
  wakeTime: string; // HH:MM (24h)
  sleepTime: string; // HH:MM (24h)
  intervalMinutes: number;
  goalAwareSuppression: boolean;
  recentLogCooldownMinutes: number;
  snoozedUntilIso: string | null;
}

export interface Member {
  id: string;
  householdId: string;
  name: string;
  role: MemberRole;
  theme: MemberThemeKey;
  avatarUrl?: string;
  unit: VolumeUnit;
  dailyGoalMl: number;
  archived: boolean;
  defaultContainerId: string;
  reminder: ReminderSchedule;
  createdAt: string;
  sync: SyncMetadata;
}

export interface ContainerPreset {
  id: string;
  householdId: string;
  label: string;
  amountMl: number;
  icon: ContainerIconKey;
  sortOrder: number;
}

export interface WaterLog {
  id: string;
  householdId: string;
  memberId: string;
  amountMl: number;
  effectiveMl: number;
  drinkType: DrinkType;
  containerLabel: string;
  loggedAt: string; // ISO string
  dayKey: string; // YYYY-MM-DD local date
  loggedByMemberId?: string;
  source: 'tap' | 'voice' | 'notification' | 'widget' | 'caregiver';
  sync: SyncMetadata;
}

export interface Household {
  id: string;
  name: string;
  cloudSyncEnabled: boolean;
  inviteCode: string;
  lastSyncedAt: string | null;
  deviceId: string;
}

export interface AppPreferences {
  theme: 'light' | 'dark';
  typeScale: DynamicTypeScale;
  hapticsEnabled: boolean;
  operatorMemberId: string; // Who is holding the device for caregiver attribution
}

export interface HydrationState {
  version: number;
  household: Household;
  members: Member[];
  containers: ContainerPreset[];
  logs: WaterLog[];
  activeMemberId: string;
  preferences: AppPreferences;
}

export interface MemberThemePalette {
  name: string;
  accentHex: string;
  accentDarkHex: string;
  waveBackHex: string;
  waveFrontHex: string;
  softBgClass: string;
  ringClass: string;
  textClass: string;
}

export const MEMBER_THEMES: Record<MemberThemeKey, MemberThemePalette> = {
  sky: {
    name: 'Ocean Sky',
    accentHex: '#0284C7',
    accentDarkHex: '#38BDF8',
    waveBackHex: '#7DD3FC',
    waveFrontHex: '#0EA5E9',
    softBgClass: 'bg-sky-50 dark:bg-sky-950/40',
    ringClass: 'ring-sky-500 dark:ring-sky-400',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  sage: {
    name: 'Eucalyptus',
    accentHex: '#0D9488',
    accentDarkHex: '#2DD4BF',
    waveBackHex: '#99F6E4',
    waveFrontHex: '#14B8A6',
    softBgClass: 'bg-teal-50 dark:bg-teal-950/40',
    ringClass: 'ring-teal-500 dark:ring-teal-400',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  amber: {
    name: 'Sunlit Sand',
    accentHex: '#D97706',
    accentDarkHex: '#FBBF24',
    waveBackHex: '#FDE68A',
    waveFrontHex: '#F59E0B',
    softBgClass: 'bg-amber-50 dark:bg-amber-950/40',
    ringClass: 'ring-amber-500 dark:ring-amber-400',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  lavender: {
    name: 'Mist Indigo',
    accentHex: '#4F46E5',
    accentDarkHex: '#818CF8',
    waveBackHex: '#C7D2FE',
    waveFrontHex: '#6366F1',
    softBgClass: 'bg-indigo-50 dark:bg-indigo-950/40',
    ringClass: 'ring-indigo-500 dark:ring-indigo-400',
    textClass: 'text-indigo-700 dark:text-indigo-300',
  },
  coral: {
    name: 'Warm Shell',
    accentHex: '#E11D48',
    accentDarkHex: '#FB7185',
    waveBackHex: '#FECDD3',
    waveFrontHex: '#F43F5E',
    softBgClass: 'bg-rose-50 dark:bg-rose-950/40',
    ringClass: 'ring-rose-500 dark:ring-rose-400',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
};

export const DRINK_TYPES: Record<
  DrinkType,
  { label: string; hydrationFactor: number; note: string }
> = {
  water: { label: 'Plain Water', hydrationFactor: 1.0, note: '100% hydration' },
  sparkling: { label: 'Sparkling', hydrationFactor: 1.0, note: '100% hydration' },
  tea: { label: 'Herbal Tea', hydrationFactor: 0.95, note: '95% hydration' },
  coffee: { label: 'Coffee', hydrationFactor: 0.8, note: '80% hydration' },
  electrolytes: { label: 'Electrolytes', hydrationFactor: 1.1, note: '110% boost' },
};
