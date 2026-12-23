import { useState } from 'react';
import {
  BarChart3,
  Droplets,
  Layers,
  Mic,
  Settings,
  Undo2,
  Users,
} from 'lucide-react';
import { BlueprintView } from './components/BlueprintView';
import { HomeView } from './components/HomeView';
import { HouseholdView } from './components/HouseholdView';
import { InsightsView } from './components/InsightsView';
import { InteractiveNotificationBanner } from './components/InteractiveNotificationBanner';
import { MemberFormModal } from './components/MemberFormModal';
import { SettingsView } from './components/SettingsView';
import { VoiceModal } from './components/VoiceModal';
import { useHydrationStore } from './store/useHydrationStore';
import type { AppTab, Member } from './types/hydration';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Droplets }> = [
  { id: 'home', label: 'Home', icon: Droplets },
  { id: 'household', label: 'Household', icon: Users },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'blueprint', label: 'Architecture', icon: Layers },
];

export default function App() {
  const store = useHydrationStore();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const handleOpenAddMember = () => {
    setEditingMember(null);
    setMemberModalOpen(true);
  };

  const handleOpenEditMember = (member: Member) => {
    setEditingMember(member);
    setMemberModalOpen(true);
  };

  const handleSaveMember = (data: {
    name: string;
    role: Member['role'];
    theme: Member['theme'];
    unit: Member['unit'];
    dailyGoalMl: number;
  }) => {
    if (editingMember) {
      store.updateMember(editingMember.id, data);
    } else {
      store.addMember(data);
    }
  };

  const handleNotificationQuickAdd = (memberId: string, amountMl: number) => {
    store.logWater({
      memberId,
      amountMl,
      drinkType: 'water',
      containerLabel: amountMl === 250 ? 'Glass' : 'Bottle',
      source: 'notification',
    });
    store.dismissNotification();
  };

  return (
    <div className="min-h-screen bg-[#F6FAFD] dark:bg-[#08111A] text-[#0D1B2A] dark:text-[#EDF4FA] transition-colors">
      {/* Interactive OS Notification Banner */}
      <InteractiveNotificationBanner
        notification={store.activeNotification}
        onQuickAdd={handleNotificationQuickAdd}
        onSnooze={(memberId, mins) => store.snoozeMemberReminder(memberId, mins)}
        onDismiss={store.dismissNotification}
      />

      {/* Top Navigation Bar (Strict 3-zone desktop contract; compact <= 52px on mobile) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/85 dark:bg-[#0B1522]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
          >
            Thirstie
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-slate-900 dark:text-white border-sky-600 dark:border-sky-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setVoiceModalOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voice Log</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {activeTab === 'home' && store.activeMember && (
          <HomeView
            members={store.activeMembers}
            activeMember={store.activeMember}
            operatorMemberId={store.state.preferences.operatorMemberId}
            containers={store.state.containers}
            logs={store.state.logs}
            lastRippleAt={store.lastRippleAt}
            onSelectMember={store.setActiveMember}
            onSelectOperator={store.setOperatorMember}
            onOpenAddMember={handleOpenAddMember}
            onLogWater={(p) => store.logWater(p)}
            onUpdateLog={store.updateLog}
            onDeleteLog={store.deleteLog}
            onTriggerTestNotification={store.triggerInteractiveNotification}
            onOpenVoiceModal={() => setVoiceModalOpen(true)}
          />
        )}

        {activeTab === 'household' && (
          <HouseholdView
            household={store.state.household}
            members={store.state.members}
            containers={store.state.containers}
            logs={store.state.logs}
            operatorMemberId={store.state.preferences.operatorMemberId}
            onSelectActiveMember={(id) => {
              store.setActiveMember(id);
              setActiveTab('home');
            }}
            onCaregiverQuickLog={(member, container) =>
              store.logWater({
                memberId: member.id,
                amountMl: container.amountMl,
                drinkType: 'water',
                containerLabel: container.label,
                source:
                  store.state.preferences.operatorMemberId !== member.id
                    ? 'caregiver'
                    : 'tap',
              })
            }
            onOpenAddMember={handleOpenAddMember}
            onOpenEditMember={handleOpenEditMember}
            onToggleArchiveMember={(memberId, archived) =>
              store.updateMember(memberId, { archived })
            }
            onToggleCloudSync={store.toggleCloudSync}
            onRegenerateInviteCode={store.regenerateInviteCode}
            onUpdateHouseholdName={store.updateHouseholdName}
          />
        )}

        {activeTab === 'insights' && store.activeMember && (
          <InsightsView
            members={store.activeMembers}
            activeMember={store.activeMember}
            logs={store.state.logs}
            onSelectMember={store.setActiveMember}
            onWidgetQuickLog={(memberId, amountMl) =>
              store.logWater({
                memberId,
                amountMl,
                drinkType: 'water',
                containerLabel: amountMl === 250 ? 'Glass' : 'Bottle',
                source: 'widget',
              })
            }
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            state={store.state}
            activeMembers={store.activeMembers}
            preferences={store.state.preferences}
            onSetTheme={store.setTheme}
            onSetTypeScale={store.setTypeScale}
            onSetHaptics={store.setHapticsEnabled}
            onUpdateReminder={store.updateReminder}
            onTriggerTestNotification={store.triggerInteractiveNotification}
            onAddContainer={store.addContainerPreset}
            onDeleteContainer={store.deleteContainerPreset}
            onOpenVoiceModal={() => setVoiceModalOpen(true)}
            onResetDemoData={store.resetDemoData}
          />
        )}

        {activeTab === 'blueprint' && (
          <BlueprintView onNavigateAppTab={(tab) => setActiveTab(tab)} />
        )}
      </main>

      {/* Instant Undo Floating Toast */}
      {store.toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="undo-toast"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-lg px-4 py-3 flex items-center justify-between gap-4 animate-toast-enter"
        >
          <span className="text-sm font-medium truncate">{store.toast.message}</span>
          <button
            type="button"
            onClick={() => store.deleteLog(store.toast!.logId)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/15 dark:bg-slate-900/10 hover:bg-white/25 dark:hover:bg-slate-900/20 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* Quiet Non-Undo Status Toast */}
      {!store.toast && store.statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-lg px-4 py-2.5 text-xs font-medium animate-toast-enter"
        >
          {store.statusMessage}
        </div>
      )}

      {/* Mobile Fixed Bottom Tab Bar (60px height + 56px header = 116px / 844px = 13.7% <= 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[60px] bg-white/95 dark:bg-[#0B1522]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80"
      >
        <div className="grid grid-cols-5 h-full items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  active
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] font-medium tracking-tight leading-none">
                  {item.id === 'blueprint' ? 'Specs' : item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <VoiceModal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        onExecutePhrase={store.executeVoiceInput}
      />

      <MemberFormModal
        open={memberModalOpen}
        editingMember={editingMember}
        onClose={() => setMemberModalOpen(false)}
        onSave={handleSaveMember}
      />
    </div>
  );
}
