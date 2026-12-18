import React from 'react';
import { ChartColumn, Plus, User } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'overview' | 'profile';
  onSelectTab: (tab: 'overview' | 'profile') => void;
  onAddOvertime: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onAddOvertime,
}) => {
  return (
    <nav
      aria-label="Ana menü"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-[430px] pb-safe bg-white/95 dark:bg-[#0A101E]/92 backdrop-blur-xl border-t border-neutral-200 dark:border-white/[0.07] sm:border-x sm:border-x-neutral-200 dark:sm:border-x-white/[0.08]"
    >
      <div className="grid grid-cols-3 items-center h-[62px] px-3">
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          aria-current={activeTab === 'overview' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition active:scale-95 ${
            activeTab === 'overview'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-neutral-600 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
          }`}
        >
          <ChartColumn
            className="w-[21px] h-[21px]"
            strokeWidth={activeTab === 'overview' ? 2.2 : 1.8}
          />
          <span className="text-[11px] font-semibold whitespace-nowrap">Özet</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onAddOvertime}
            className="min-h-[46px] px-4 flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04140D] font-semibold text-[13px] shadow-lg shadow-emerald-600/20 dark:shadow-emerald-500/20 active:scale-95 transition whitespace-nowrap"
          >
            <Plus className="w-[18px] h-[18px]" strokeWidth={2.5} />
            <span>Mesai Ekle</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition active:scale-95 ${
            activeTab === 'profile'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-neutral-600 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
          }`}
        >
          <User className="w-[21px] h-[21px]" strokeWidth={activeTab === 'profile' ? 2.2 : 1.8} />
          <span className="text-[11px] font-semibold whitespace-nowrap">Profil</span>
        </button>
      </div>
    </nav>
  );
};
