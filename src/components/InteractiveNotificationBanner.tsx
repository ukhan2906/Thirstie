import { Bell, Clock, Droplets, X } from 'lucide-react';
import type { NotificationBannerState } from '../store/useHydrationStore';
import { formatVolume } from '../utils/hydrationLogic';

interface InteractiveNotificationBannerProps {
  notification: NotificationBannerState | null;
  onQuickAdd: (memberId: string, amountMl: number) => void;
  onSnooze: (memberId: string, minutes: number) => void;
  onDismiss: () => void;
}

export function InteractiveNotificationBanner({
  notification,
  onQuickAdd,
  onSnooze,
  onDismiss,
}: InteractiveNotificationBannerProps) {
  if (!notification) return null;

  return (
    <div
      role="region"
      aria-label="Interactive OS hydration notification"
      data-testid="interactive-notification-banner"
      className="fixed top-4 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-50 w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white/95 dark:bg-[#132234]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-2xl p-4 animate-toast-enter"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Thirstie · now
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {notification.title}
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {notification.body}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Native OS Notification Action Buttons wired to shared background handler */}
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onQuickAdd(notification.memberId, 250)}
          className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
          <span>+{formatVolume(250, notification.unit, true)}</span>
        </button>
        <button
          type="button"
          onClick={() => onQuickAdd(notification.memberId, 500)}
          className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-800 dark:text-sky-200 text-xs font-semibold cursor-pointer"
        >
          <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
          <span>+{formatVolume(500, notification.unit, true)}</span>
        </button>
        <button
          type="button"
          onClick={() => onSnooze(notification.memberId, 30)}
          className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
        >
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Snooze 30m</span>
        </button>
      </div>
    </div>
  );
}
