export const TECH_STACK_RECOMMENDATION = [
  {
    layer: 'Cross-Platform UI & Core (92% Shared)',
    choice: 'React Native 0.78 + Expo SDK 53 (Managed Prebuild / CNG) + TypeScript',
    rationale:
      'Single shared TypeScript codebase for UI, state, voice routing, and sync logic while Continuous Native Generation (Config Plugins) cleanly isolates Swift/Kotlin OS extensions.',
  },
  {
    layer: '60fps Fluid Motion & Haptics',
    choice: 'React Native Reanimated 3 + @shopify/react-native-skia + expo-haptics',
    rationale:
      'Skia renders dual-sine liquid fill paths directly on the GPU thread at 60–120fps with zero JS bridge overhead; Reanimated drives spring gestures and sheet physics.',
  },
  {
    layer: 'Offline-First Local Database',
    choice: 'WatermelonDB (JSI SQLite adapter) or expo-sqlite + Drizzle ORM',
    rationale:
      'Synchronous JSI reads/writes keep every one-tap water log under 4ms with zero network spinners and reactive observables across screens.',
  },
  {
    layer: 'Optional Household Cloud Sync',
    choice: 'Supabase Realtime + Postgres (or Firebase Firestore) via HLC Delta Sync',
    rationale:
      'Local-only by default with zero login. Enabling Household Sync exchanges conflict-free Hybrid Logical Clock (HLC) append-only log deltas scoped by household invite token.',
  },
  {
    layer: 'Interactive Notifications',
    choice: '@notifee/react-native + expo-notifications (Action Categories)',
    rationale:
      'Registers interactive action buttons (+250ml, +500ml, Snooze 30m) routed to a Headless JS / Background Task handler even when the app is terminated.',
  },
  {
    layer: 'Home & Lock Screen Widgets',
    choice: 'iOS WidgetKit (SwiftUI) + Android Jetpack Glance via Expo Config Plugin',
    rationale:
      'Shared JSON snapshot written atomically to iOS App Groups (UserDefaults suiteName) and Android SharedPreferences so widgets render instantly and trigger AppIntent/BroadcastReceiver quick-logs.',
  },
  {
    layer: 'Hands-Free Voice Bridges',
    choice: 'iOS App Intents (Swift) + Android App Actions (shortcuts.xml + Kotlin)',
    rationale:
      'Thin native shims (<150 LOC each) extract member, volume, unit, and drink type, then invoke the single shared TypeScript deep-link/headless handler (thirstie://log-water?...).',
  },
];

export const FOLDER_STRUCTURE = `thirstie-mobile/
├── app/                                  # Expo Router screens (100% shared)
│   ├── _layout.tsx                       # Root theme, DB provider, deep-link listener
│   ├── onboarding.tsx                    # Zero-login household setup wizard
│   └── (tabs)/
│       ├── index.tsx                     # Home Dashboard (Avatar strip + Liquid ring + Quick-Add)
│       ├── household.tsx                 # Side-by-side rings sorted furthest behind + QR Sync
│       ├── insights.tsx                  # 7d/30d Skia charts + Gentle Streaks + Widget preview
│       └── settings.tsx                  # Quiet hours, containers, Voice Setup, CSV/JSON export
├── src/
│   ├── domain/
│   │   ├── models.ts                     # Typed Household, Member, ContainerPreset, WaterLog
│   │   ├── hydrationEngine.ts            # Pure unit math, sorting, forgiving ≥80% streaks
│   │   ├── reminderEngine.ts             # Quiet hours + goal-aware suppression evaluator
│   │   └── voiceRouter.ts                # Shared headless router (thirstie://log-water?...)
│   ├── storage/
│   │   ├── schema.ts                     # WatermelonDB / SQLite local schema & migrations
│   │   ├── repository.ts                 # Instant local CRUD + App Group snapshot writer
│   │   └── syncEngine.ts                 # Optional HLC conflict-free cloud sync worker
│   ├── notifications/
│   │   ├── categories.ts                 # Registers +250ml, +500ml, Snooze 30m actions
│   │   └── backgroundHandler.ts          # Headless action handler (runs when app closed)
│   └── ui/
│       ├── LiquidVesselSkia.tsx          # 60fps Skia dual-wave vessel + Reanimated spring
│       ├── AvatarStrip.tsx               # Quick-switch horizontal household bar
│       └── QuickAddBar.tsx               # One-tap smart container buttons + Undo toast
├── modules/                              # Thin native bridges (<10% of codebase)
│   ├── thirstie-voice-bridge/
│   │   ├── expo-module.config.json
│   │   ├── ios/
│   │   │   ├── LogWaterIntent.swift      # iOS AppIntents + Siri Shortcuts donation
│   │   │   └── AppGroupStore.swift       # Reads/writes shared App Group snapshot
│   │   └── android/
│   │       ├── res/xml/shortcuts.xml     # Google Assistant App Actions capabilities
│   │       └── VoiceIntentActivity.kt    # Routes App Actions -> thirstie:// headless task
│   └── thirstie-widgets/
│       ├── ios/ThirstieWidgets.swift     # WidgetKit Small, Medium (+quick-add), Large
│       └── android/ThirstieGlanceWidget.kt # Jetpack Glance Small, Medium, Large widgets
└── plugins/
    └── withThirstieNativeExtensions.ts   # Expo Config Plugin wiring App Groups & targets`;

export const UX_FLOW_SCREENS = [
  {
    step: '01',
    screen: 'Onboarding (Zero-Login)',
    tab: 'household' as const,
    goal: 'Start logging in under 20 seconds without creating an account.',
    details:
      'Pick household name, add 1–4 members with role presets (adult/kid/senior), set ml/oz units, and optionally enable quiet-hour reminders.',
  },
  {
    step: '02',
    screen: 'Home Dashboard',
    tab: 'home' as const,
    goal: '1-tap hydration logging with calm visual feedback.',
    details:
      'Horizontal avatar strip at top, 60fps liquid vessel ring at center, drink modifier + smart container quick-add bar below, instant Undo toast, and editable daily timeline.',
  },
  {
    step: '03',
    screen: 'Household Overview',
    tab: 'household' as const,
    goal: 'Spot who needs water next and log as a caregiver in one tap.',
    details:
      'Compact side-by-side progress rings automatically sorted furthest behind first, 1-tap caregiver logging with loggedBy tag, and optional Cloud Sync QR invite.',
  },
  {
    step: '04',
    screen: 'Voice Setup & Live Router',
    tab: 'settings' as const,
    goal: 'Hands-free Siri and Google Assistant logging even when the app is closed.',
    details:
      'One-tap Siri Shortcut donation buttons (iOS), Android App Actions routine guide, and an interactive phrase tester showing resolved thirstie:// deep links.',
  },
  {
    step: '05',
    screen: 'Reminders & Quiet Hours',
    tab: 'settings' as const,
    goal: 'Non-annoying nudges that respect sleep and active progress.',
    details:
      'Per-member wake/sleep schedules, adaptive interval, goal-aware suppression cooldown, and interactive OS notification action buttons (+250ml, +500ml, Snooze 30m).',
  },
  {
    step: '06',
    screen: 'Insights & Widgets',
    tab: 'insights' as const,
    goal: 'Build calm consistency without punitive streak anxiety.',
    details:
      '7-day and 30-day target-overlay bar charts, forgiving ≥80% personal & household streaks, and synchronized Small/Medium/Large widget previews.',
  },
  {
    step: '07',
    screen: 'Settings & Accessibility',
    tab: 'settings' as const,
    goal: 'Full ownership, comfort, and inclusivity for every generation.',
    details:
      'Adaptive Light/Dark mode, Dynamic Type scaling, 48x48dp touch targets, VoiceOver/TalkBack labels, custom vessels, and one-tap CSV/JSON export.',
  },
];

export const DATA_SCHEMA_CODE = `// Shared Domain Schema & Conflict-Free HLC Sync Contract (TypeScript)

export interface SyncMetadata {
  hlcTimestamp: string;          // "<ISO8601>-<counter>-<deviceId>" (Hybrid Logical Clock)
  deviceId: string;
  revision: number;
  deletedAt: string | null;      // Soft-delete tombstone for conflict-free undo/delete
}

export interface Household {
  id: string;
  name: string;
  cloudSyncEnabled: boolean;     // false = local-only SQLite, zero login
  inviteCode: string;            // Rotatable family join token (e.g. "THR-8492-K7")
  createdAt: string;
  sync: SyncMetadata;
}

export interface Member {
  id: string;
  householdId: string;
  name: string;
  role: 'adult' | 'kid' | 'senior';
  theme: 'sky' | 'sage' | 'amber' | 'lavender' | 'coral';
  unit: 'ml' | 'oz';
  dailyGoalMl: number;           // Canonical storage in ml; UI converts for oz
  defaultContainerId: string;
  archived: boolean;
  sync: SyncMetadata;
}

export interface ContainerPreset {
  id: string;
  householdId: string;
  label: string;                 // "Glass", "Bottle", "Hydro Flask", "Kids Cup"
  amountMl: number;
  icon: 'glass' | 'bottle' | 'flask' | 'kidcup' | 'mug';
  sortOrder: number;
}

export interface WaterLog {
  id: string;
  householdId: string;
  memberId: string;
  amountMl: number;
  effectiveMl: number;           // Adjusted by drinkType hydration factor
  drinkType: 'water' | 'sparkling' | 'tea' | 'coffee' | 'electrolytes';
  containerLabel: string;
  loggedAt: string;              // ISO timestamp
  dayKey: string;                // Local YYYY-MM-DD for fast daily aggregation
  loggedByMemberId?: string;     // Caregiver attribution (e.g. parent logging for child)
  source: 'tap' | 'voice' | 'notification' | 'widget' | 'caregiver';
  sync: SyncMetadata;
}

export interface ReminderSchedule {
  memberId: string;
  enabled: boolean;
  wakeTime: string;              // "07:00"
  sleepTime: string;             // "21:30"
  intervalMinutes: number;       // 45..180
  goalAwareSuppression: boolean; // Skip if recently logged or ahead of pace
  recentLogCooldownMinutes: number;
  snoozedUntilIso: string | null;
}

// Conflict-Free Sync Contract (Pull/Push Delta Envelope)
export interface SyncDeltaEnvelope {
  householdId: string;
  cursorHlc: string;
  upserts: {
    members: Member[];
    containers: ContainerPreset[];
    logs: WaterLog[];            // Append-only; LWW by hlcTimestamp on edits/tombstones
  };
}`;

export const SWIFT_APP_INTENT_CODE = `// modules/thirstie-voice-bridge/ios/LogWaterIntent.swift
import AppIntents
import WidgetKit

struct LogWaterIntent: AppIntent {
  static var title: LocalizedStringResource = "Log Water in Thirstie"
  static var description = IntentDescription("Logs water for any household member hands-free.")
  static var openAppWhenRun: Bool = false // Runs headlessly in the background

  @Parameter(title: "Member", default: "me")
  var memberName: String

  @Parameter(title: "Amount", default: 250)
  var amount: Double

  @Parameter(title: "Unit", default: "ml")
  var unit: String

  @Parameter(title: "Drink", default: "water")
  var drinkType: String

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let encodedMember = memberName.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? "me"
    let deepLink = "thirstie://log-water?member=\\(encodedMember)&amount=\\(amount)&unit=\\(unit)&drink=\\(drinkType)"

    // 1. Write pending voice command atomically to shared App Group container
    let result = try await ThirstieHeadlessBridge.shared.dispatch(deepLink: deepLink)

    // 2. Refresh WidgetKit Small/Medium/Large timelines immediately
    WidgetCenter.shared.reloadAllTimelines()

    return .result(dialog: IntentDialog(stringLiteral: result.spokenSummary))
  }
}

struct ThirstieShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: LogWaterIntent(),
      phrases: [
        "Log water in \\(.applicationName)",
        "Add water for \\(\\$memberName) in \\(.applicationName)"
      ],
      shortTitle: "Log Water",
      systemImageName: "drop.fill"
    )
  }
}`;

export const ANDROID_APP_ACTIONS_CODE = `<!-- modules/thirstie-voice-bridge/android/res/xml/shortcuts.xml -->
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <capability android:name="actions.intent.CREATE_THING">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="app.thirstie.hydration"
      android:targetClass="app.thirstie.voice.VoiceIntentActivity">
      <url-template
        android:value="thirstie://log-water{?member,amount,unit,drink}" />
      <parameter android:name="thing.name" android:key="member" />
      <parameter android:name="thing.description" android:key="amount" />
    </intent>
  </capability>
</shortcuts>

// modules/thirstie-voice-bridge/android/VoiceIntentActivity.kt
package app.thirstie.voice

import android.app.Activity
import android.os.Bundle
import androidx.glance.appwidget.updateAll

class VoiceIntentActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val uri = intent?.data?.toString()
    if (!uri.isNullOrBlank()) {
      // Dispatches to React Native HeadlessJsTaskService without flashing UI
      ThirstieHeadlessService.enqueueDeepLink(applicationContext, uri)
    }
    finish()
  }
}`;

export const SHARED_ROUTER_CODE = `// src/domain/voiceRouter.ts (Single Shared Headless Handler for iOS + Android)
import { repository } from '../storage/repository';
import { formatVolume, ozToMl } from './hydrationEngine';

export async function handleThirstieDeepLink(uri: string): Promise<{ spokenSummary: string }> {
  const url = new URL(uri);
  const route = url.hostname; // "log-water" | "query-intake" | "undo-last"
  const memberQuery = (url.searchParams.get('member') ?? 'me').toLowerCase();

  const household = await repository.getHouseholdState();
  const member =
    household.members.find(m => !m.archived && m.name.toLowerCase() === memberQuery) ??
    household.members.find(m => m.id === household.activeMemberId);

  if (!member) return { spokenSummary: 'Could not find that household profile in Thirstie.' };

  if (route === 'log-water') {
    const rawAmount = Number(url.searchParams.get('amount') ?? 250);
    const unit = url.searchParams.get('unit') === 'oz' ? 'oz' : 'ml';
    const drinkType = url.searchParams.get('drink') ?? 'water';
    const amountMl = unit === 'oz' ? ozToMl(rawAmount) : Math.round(rawAmount);

    await repository.insertWaterLog({ memberId: member.id, amountMl, drinkType, source: 'voice' });
    await repository.writeWidgetAppGroupSnapshot(); // Keeps iOS WidgetKit & Android Glance in sync

    const todayMl = await repository.getMemberTodayMl(member.id);
    const pct = Math.round((todayMl / member.dailyGoalMl) * 100);
    return {
      spokenSummary: \`Logged \${formatVolume(amountMl, member.unit)} for \${member.name}. Now at \${pct}%.\`,
    };
  }

  if (route === 'undo-last') {
    const removed = await repository.softDeleteLatestLog(member.id);
    await repository.writeWidgetAppGroupSnapshot();
    return {
      spokenSummary: removed
        ? \`Removed \${formatVolume(removed.amountMl, member.unit)} for \${member.name}.\`
        : \`No drinks left to undo for \${member.name} today.\`,
    };
  }

  const todayMl = await repository.getMemberTodayMl(member.id);
  return {
    spokenSummary: \`\${member.name} has had \${formatVolume(todayMl, member.unit)} today.\`,
  };
}`;

export const RN_STARTER_CODE = `// app/(tabs)/index.tsx — Working React Native + Expo + Skia + Reanimated Starter
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import Animated, {
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

interface Member {
  id: string;
  name: string;
  dailyGoalMl: number;
  todayMl: number;
  accent: string;
}

const PRESETS = [
  { id: 'glass', label: 'Glass', amountMl: 250 },
  { id: 'bottle', label: 'Bottle', amountMl: 500 },
  { id: 'flask', label: 'Hydro Flask', amountMl: 950 },
];

export function HomeDashboardScreen({
  members,
  activeMember,
  onSelectMember,
  onLogWater,
}: {
  members: Member[];
  activeMember: Member;
  onSelectMember: (id: string) => void;
  onLogWater: (amountMl: number, label: string) => void;
}) {
  const ratio = Math.min(1, activeMember.todayMl / Math.max(1, activeMember.dailyGoalMl));
  const animatedFill = useSharedValue(ratio);
  const wavePhase = useSharedValue(0);

  useEffect(() => {
    animatedFill.value = withSpring(ratio, { damping: 18, stiffness: 120 });
  }, [ratio]);

  useEffect(() => {
    wavePhase.value = withRepeat(withTiming(Math.PI * 2, { duration: 3200 }), -1, false);
  }, []);

  const wavePath = useDerivedValue(() => {
    const size = 220;
    const path = Skia.Path.Make();
    const waterY = size * (1 - animatedFill.value);
    path.moveTo(0, size);
    for (let x = 0; x <= size; x += 6) {
      const y = waterY + Math.sin((x / size) * Math.PI * 2 + wavePhase.value) * 6;
      path.lineTo(x, y);
    }
    path.lineTo(size, size);
    path.close();
    return path;
  });

  const handleQuickAdd = (amountMl: number, label: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLogWater(amountMl, label);
  };

  return (
    <View style={styles.container}>
      {/* Top: Horizontal Scrollable Household Avatar Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {members.map((m) => (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={\`Switch to \${m.name}\`}
            onPress={() => onSelectMember(m.id)}
            style={[styles.avatarChip, m.id === activeMember.id && styles.avatarChipActive]}
          >
            <Text style={styles.avatarName}>{m.name}</Text>
            <Text style={styles.avatarPct}>{Math.round((m.todayMl / m.dailyGoalMl) * 100)}%</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Center: 60fps Skia Liquid Vessel */}
      <View style={styles.vesselWrap}>
        <Canvas style={{ width: 220, height: 220 }}>
          <Circle cx={110} cy={110} r={104} color="#E2E8F0" style="stroke" strokeWidth={8} />
          <Group clip={Skia.Path.Make().addCircle(110, 110, 96)}>
            <Path path={wavePath} color={activeMember.accent} opacity={0.32} />
          </Group>
        </Canvas>
        <View style={styles.readout} pointerEvents="none">
          <Text style={styles.amount}>{activeMember.todayMl} ml</Text>
          <Text style={styles.goal}>of {activeMember.dailyGoalMl} ml</Text>
        </View>
      </View>

      {/* Below Center: One-Tap Quick-Add Bar */}
      <View style={styles.quickRow}>
        {PRESETS.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={\`Add \${p.amountMl} milliliters \${p.label}\`}
            onPress={() => handleQuickAdd(p.amountMl, p.label)}
            style={styles.quickBtn}
          >
            <Text style={styles.quickAmt}>+{p.amountMl}ml</Text>
            <Text style={styles.quickLbl}>{p.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F6FAFD', justifyContent: 'space-between' },
  strip: { gap: 10, paddingVertical: 8 },
  avatarChip: { minHeight: 52, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#FFF', justifyContent: 'center' },
  avatarChipActive: { borderWidth: 1.5, borderColor: '#0284C7' },
  avatarName: { fontSize: 14, fontWeight: '600', color: '#0D1B2A' },
  avatarPct: { fontSize: 12, color: '#64748B' },
  vesselWrap: { alignItems: 'center', justifyContent: 'center' },
  readout: { position: 'absolute', alignItems: 'center' },
  amount: { fontSize: 34, fontWeight: '700', color: '#0D1B2A' },
  goal: { fontSize: 13, color: '#64748B', marginTop: 4 },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: { flex: 1, minHeight: 56, borderRadius: 20, backgroundColor: '#E0F2FE', alignItems: 'center', justifyContent: 'center' },
  quickAmt: { fontSize: 15, fontWeight: '700', color: '#0369A1' },
  quickLbl: { fontSize: 12, color: '#0C4A6E' },
});`;

export const ROADMAP_PHASES = [
  {
    phase: 'MVP (Weeks 1–6)',
    theme: 'Zero-Friction Offline Core + Native Voice & Notifications',
    items: [
      'Single React Native + Expo SDK 53 codebase with TypeScript and adaptive Light/Dark themes',
      'Embedded WatermelonDB / SQLite local store with zero-login multi-profile household support',
      '60fps Skia liquid progress vessel, quick-switch avatar strip, caregiver logging, and instant Undo toast',
      'Per-member quiet hours, goal-aware suppression engine, and interactive OS notifications (+250ml, +500ml, Snooze 30m)',
      'Thin native iOS App Intents (Siri) & Android App Actions (Google Assistant) routing into shared thirstie:// headless handler',
      '7-day/30-day charts, forgiving ≥80% streaks, VoiceOver/TalkBack labels, and one-tap CSV/JSON export',
    ],
  },
  {
    phase: 'V2 (Weeks 7–12)',
    theme: 'Real-Time Family Sync, Home/Lock Widgets & Wearables',
    items: [
      'Optional Household Cloud Sync with rotatable Invite Code / QR pairing and HLC conflict-free delta merges',
      'Cross-platform Small, Medium (interactive quick-add), and Large Home/Lock Screen Widgets (WidgetKit + Jetpack Glance)',
      'Apple Watch (WatchKit) & Wear OS companion tiles for wrist one-tap hydration logging',
      'Apple HealthKit & Android Health Connect two-way dietary water sync (opt-in per adult profile)',
      'Weather & activity-aware gentle daily goal nudges (e.g., hot summer day adjustment)',
    ],
  },
];
