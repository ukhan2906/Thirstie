import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import type { AppTab } from '../types/hydration';
import {
  ANDROID_APP_ACTIONS_CODE,
  DATA_SCHEMA_CODE,
  FOLDER_STRUCTURE,
  RN_STARTER_CODE,
  ROADMAP_PHASES,
  SHARED_ROUTER_CODE,
  SWIFT_APP_INTENT_CODE,
  TECH_STACK_RECOMMENDATION,
  UX_FLOW_SCREENS,
} from '../data/blueprintSpecs';

type BlueprintSection =
  | 'architecture'
  | 'structure'
  | 'ux'
  | 'schema'
  | 'voice'
  | 'starter'
  | 'roadmap';

interface BlueprintViewProps {
  onNavigateAppTab: (tab: AppTab) => void;
}

const SECTIONS: Array<{ id: BlueprintSection; label: string }> = [
  { id: 'architecture', label: '01. Tech Stack & Diagram' },
  { id: 'structure', label: '02. Folder Structure' },
  { id: 'ux', label: '03. UX Flow' },
  { id: 'schema', label: '04. Data Schema & Sync' },
  { id: 'voice', label: '05. Voice & Deep-Link Spec' },
  { id: 'starter', label: '06. RN Starter Code' },
  { id: 'roadmap', label: '07. Phased Roadmap' },
];

function CodePanel({
  title,
  subtitle,
  code,
}: {
  title: string;
  subtitle?: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-6 text-xs leading-relaxed font-mono text-slate-800 dark:text-slate-200 overflow-x-auto bg-slate-50/70 dark:bg-[#09121C]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function BlueprintView({ onNavigateAppTab }: BlueprintViewProps) {
  const [section, setSection] = useState<BlueprintSection>('architecture');
  const [voiceTab, setVoiceTab] = useState<'swift' | 'kotlin' | 'router'>('swift');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Hybrid Mobile Architecture Blueprint
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            One shared React Native + Expo TypeScript codebase targeting iOS and Android from day one, with thin Swift/Kotlin native bridges isolated strictly for Siri, Google Assistant, interactive notifications, and widgets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateAppTab('home')}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <span>Back to live app</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Deliverable Section Tabs */}
      <div
        role="tablist"
        aria-label="Architecture deliverables"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {SECTIONS.map((s) => {
          const active = section === s.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(s.id)}
              className={`min-h-[42px] px-4 py-2 rounded-2xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'bg-white dark:bg-[#101B28] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* 01. Tech Stack & Interactive Architecture Diagram */}
      {section === 'architecture' && (
        <div className="space-y-6">
          {/* Layered Visual Architecture Diagram */}
          <section
            aria-label="Hybrid architecture diagram"
            className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-1">
              Shared Layer vs. Thin Native Bridge Data Flow
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              90%+ shared TypeScript UI & domain logic · Atomic App Groups / SharedPreferences bridge for OS extensions
            </p>

            <div className="space-y-4">
              {/* Layer 1: Shared UI & Motion */}
              <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/60 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <span className="font-display text-sm font-bold text-sky-950 dark:text-sky-100">
                    Layer 1 · Shared React Native + Expo UI & 60fps Motion (iOS + Android)
                  </span>
                  <span className="font-mono text-xs text-sky-700 dark:text-sky-300">
                    React Native 0.78 · Reanimated 3 · Skia
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700 dark:text-slate-200">
                  <div className="rounded-xl bg-white/90 dark:bg-[#0D1826] p-3 border border-sky-100 dark:border-slate-800">
                    <div className="font-semibold">Home & Liquid Vessel</div>
                    <div className="mt-1 text-slate-500 dark:text-slate-400">
                      Avatar strip, GPU wave shader, 1-tap containers, Undo toast
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/90 dark:bg-[#0D1826] p-3 border border-sky-100 dark:border-slate-800">
                    <div className="font-semibold">Household & Caregiver</div>
                    <div className="mt-1 text-slate-500 dark:text-slate-400">
                      Sorted rings, multi-profile goals, QR invite sync setup
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/90 dark:bg-[#0D1826] p-3 border border-sky-100 dark:border-slate-800">
                    <div className="font-semibold">Insights & Settings</div>
                    <div className="mt-1 text-slate-500 dark:text-slate-400">
                      7d/30d charts, ≥80% streaks, quiet hours, VoiceOver/TalkBack
                    </div>
                  </div>
                </div>
              </div>

              {/* Layer 2: Shared Headless Core & Offline DB */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1522] border border-slate-200/80 dark:border-slate-800 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Layer 2 · Shared Headless Domain Router & Offline-First Storage
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    WatermelonDB (JSI SQLite) · Optional HLC Cloud Sync
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700 dark:text-slate-200">
                  <div className="rounded-xl bg-white dark:bg-[#101B28] p-3 border border-slate-200/70 dark:border-slate-800">
                    <div className="font-semibold">Headless Deep-Link Router</div>
                    <div className="mt-1 font-mono text-[11px] text-sky-700 dark:text-sky-300">
                      thirstie://log-water?...
                    </div>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#101B28] p-3 border border-slate-200/70 dark:border-slate-800">
                    <div className="font-semibold">Goal-Aware Reminder Engine</div>
                    <div className="mt-1 text-slate-500 dark:text-slate-400">
                      Quiet hours + cooldown + pace check before firing OS alerts
                    </div>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#101B28] p-3 border border-slate-200/70 dark:border-slate-800">
                    <div className="font-semibold">Atomic Widget Snapshot Bridge</div>
                    <div className="mt-1 text-slate-500 dark:text-slate-400">
                      Writes JSON to App Group / SharedPreferences on every log
                    </div>
                  </div>
                </div>
              </div>

              {/* Layer 3: Thin Native OS Extensions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1522] border border-slate-200/80 dark:border-slate-800 p-5">
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Thin iOS Native Extensions (Swift · &lt;5% LOC)
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <li>• App Intents &amp; Siri Shortcuts (headless background logging)</li>
                    <li>• WidgetKit Small / Medium (+250ml) / Large via App Groups</li>
                    <li>• UNNotificationCategory actions (+250ml, +500ml, Snooze 30m)</li>
                  </ul>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1522] border border-slate-200/80 dark:border-slate-800 p-5">
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Thin Android Native Extensions (Kotlin · &lt;5% LOC)
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <li>• shortcuts.xml App Actions + VoiceIntentActivity (Google Assistant)</li>
                    <li>• Jetpack Glance AppWidgets synced via SharedPreferences</li>
                    <li>• Notifee HeadlessJS BroadcastReceiver notification actions</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Exact Package Recommendations Table */}
          <section className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recommended Hybrid Packages & Plugins
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {TECH_STACK_RECOMMENDATION.map((row) => (
                <div
                  key={row.layer}
                  className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
                >
                  <div className="md:col-span-3 text-xs font-semibold text-slate-900 dark:text-white">
                    {row.layer}
                  </div>
                  <div className="md:col-span-4 font-mono text-xs text-sky-700 dark:text-sky-300">
                    {row.choice}
                  </div>
                  <div className="md:col-span-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {row.rationale}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 02. Project Folder Structure */}
      {section === 'structure' && (
        <CodePanel
          title="Feature-Based Hybrid Monorepo Layout"
          subtitle="Clean separation between shared TypeScript code (90%+) and thin Swift/Kotlin Expo native modules"
          code={FOLDER_STRUCTURE}
        />
      )}

      {/* 03. Screen-by-Screen UX Flow */}
      {section === 'ux' && (
        <section className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {UX_FLOW_SCREENS.map((item) => (
            <div
              key={item.step}
              className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">
                    {item.step}.
                  </span>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {item.screen}
                  </h2>
                </div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {item.goal}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.details}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateAppTab(item.tab)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/50 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                <span>Open live view</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* 04. Data Schema & Sync Contract */}
      {section === 'schema' && (
        <CodePanel
          title="Typed Domain Models & Conflict-Free HLC Sync Contract"
          subtitle="Offline-first SQLite entities with soft-delete tombstones and append-only Hybrid Logical Clock sync deltas"
          code={DATA_SCHEMA_CODE}
        />
      )}

      {/* 05. Voice Intent & Deep-Link Bridge Spec */}
      {section === 'voice' && (
        <div className="space-y-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900">
            {(
              [
                { id: 'swift', label: 'iOS AppIntent (Swift)' },
                { id: 'kotlin', label: 'Android App Actions (XML + Kotlin)' },
                { id: 'router', label: 'Shared Headless Router (TS)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setVoiceTab(t.id)}
                className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer ${
                  voiceTab === t.id
                    ? 'bg-white dark:bg-[#192A3D] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {voiceTab === 'swift' && (
            <CodePanel
              title="iOS App Intents & Siri Shortcuts Bridge"
              subtitle="Runs headlessly with openAppWhenRun = false and reloads WidgetKit timelines"
              code={SWIFT_APP_INTENT_CODE}
            />
          )}
          {voiceTab === 'kotlin' && (
            <CodePanel
              title="Android shortcuts.xml + Kotlin VoiceIntentActivity"
              subtitle="Maps Google Assistant App Actions into the same thirstie:// deep link URI"
              code={ANDROID_APP_ACTIONS_CODE}
            />
          )}
          {voiceTab === 'router' && (
            <CodePanel
              title="Shared Headless TypeScript Router"
              subtitle="Single code path handling Siri, Google Assistant, interactive notifications, and widget quick-adds"
              code={SHARED_ROUTER_CODE}
            />
          )}
        </div>
      )}

      {/* 06. Starter Code */}
      {section === 'starter' && (
        <CodePanel
          title="React Native + Expo + Skia + Reanimated Home Dashboard Starter"
          subtitle="Working cross-platform component with 60fps animated liquid vessel, household avatar strip, and one-tap quick-add bar"
          code={RN_STARTER_CODE}
        />
      )}

      {/* 07. Phased Roadmap */}
      {section === 'roadmap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ROADMAP_PHASES.map((phase) => (
            <section
              key={phase.phase}
              className="rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7"
            >
              <div className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-300">
                {phase.phase}
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                {phase.theme}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {phase.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
