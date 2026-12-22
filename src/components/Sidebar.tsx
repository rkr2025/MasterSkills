import React from 'react';
import {
  Award,
  BarChart3,
  Clock,
  Compass,
  History,
  Layers,
  Moon,
  Plus,
  Sun,
  X,
} from 'lucide-react';
import { ThemeMode, ViewId } from '../types';
import { formatHours } from '../utils/analytics';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  totalHours: number;
  streakDays: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenLogModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }>; shortcut: string }[] = [
  { id: 'overview', label: 'Overview', icon: Compass, shortcut: '1' },
  { id: 'skills', label: 'Skills', icon: Layers, shortcut: '2' },
  { id: 'timer', label: 'Focus Timer', icon: Clock, shortcut: '3' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, shortcut: '4' },
  { id: 'history', label: 'Session Log', icon: History, shortcut: '5' },
  { id: 'milestones', label: 'Milestones', icon: Award, shortcut: '6' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  totalHours,
  streakDays,
  theme,
  onToggleTheme,
  onOpenLogModal,
  mobileOpen,
  onCloseMobile,
}) => {
  const content = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-neutral-200 dark:border-white/[0.07] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectView('overview');
            onCloseMobile();
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB] whitespace-nowrap shrink-0"
        >
          TenK
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Log Action */}
      <div className="px-4 pt-5 pb-3">
        <button
          type="button"
          onClick={() => {
            onOpenLogModal();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Log hours
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary" className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                active
                  ? 'bg-neutral-200/70 dark:bg-white/[0.08] text-[#181816] dark:text-[#F5F2EB] font-medium'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.04] hover:text-[#181816] dark:hover:text-[#F1EFEA]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${
                    active ? 'text-[#A3731D] dark:text-[#DFA947]' : ''
                  }`}
                />
                {item.label}
              </span>
              <span className="hidden lg:inline font-mono text-[10px] text-neutral-400 dark:text-neutral-500">
                {item.shortcut}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Summary & Theme Toggle */}
      <div className="px-4 py-4 border-t border-neutral-200 dark:border-white/[0.07] space-y-3 shrink-0">
        <div className="flex items-baseline justify-between text-xs px-1">
          <span className="text-neutral-500 dark:text-neutral-400">Lifetime</span>
          <span className="font-mono font-medium tabular-nums text-[#181816] dark:text-[#F1EFEA]">
            {formatHours(totalHours, totalHours >= 100 ? 0 : 1)} h
          </span>
        </div>
        <div className="flex items-baseline justify-between text-xs px-1">
          <span className="text-neutral-500 dark:text-neutral-400">Streak</span>
          <span className="font-mono font-medium tabular-nums text-[#181816] dark:text-[#F1EFEA]">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-white/[0.09] hover:bg-neutral-100 dark:hover:bg-white/[0.05] transition-colors"
        >
          <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-[#DFA947]" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-neutral-600" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0 border-r border-neutral-200 dark:border-white/[0.07] bg-[#FAF9F6] dark:bg-[#0F1115]">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full border-r border-neutral-200 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0F1115] shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
