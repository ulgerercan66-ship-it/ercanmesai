import React from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types';
import { MONTH_NAMES } from '../utils/calculations';
import { AnimatedCurrency } from './AnimatedNumbers';

interface HeaderProps {
  year: number;
  monthIndex: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  estimatedNetPayout: number;
  isPayoutMasked: boolean;
  onToggleMask: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  year,
  monthIndex,
  onPrevMonth,
  onNextMonth,
  estimatedNetPayout,
  isPayoutMasked,
  onToggleMask,
  theme,
  onToggleTheme,
}) => {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 pt-safe bg-white/95 dark:bg-[#070B14]/88 backdrop-blur-xl border-b border-neutral-200 dark:border-white/[0.06]">
      <div className="flex items-center justify-between gap-1.5 px-3 h-[56px]">
        <div className="flex items-center -ml-1.5 min-w-0">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Önceki ay"
            className="min-h-[44px] min-w-[34px] flex items-center justify-center rounded-xl text-neutral-600 hover:text-black dark:text-slate-400 dark:hover:text-white active:scale-90 transition"
          >
            <ChevronLeft className="w-[18px] h-[18px]" />
          </button>
          <span className="text-[13.5px] font-semibold tracking-tight text-black dark:text-slate-50 whitespace-nowrap select-none">
            {MONTH_NAMES[monthIndex]} {year}
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Sonraki ay"
            className="min-h-[44px] min-w-[34px] flex items-center justify-center rounded-xl text-neutral-600 hover:text-black dark:text-slate-400 dark:hover:text-white active:scale-90 transition"
          >
            <ChevronRight className="w-[18px] h-[18px]" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={onToggleTheme}
            aria-label={isDark ? 'Açık moda geç' : 'Koyu moda geç'}
            title={isDark ? 'Açık Mod' : 'Koyu Mod'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-neutral-100 hover:bg-neutral-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-neutral-200 dark:border-white/[0.09] text-black dark:text-slate-100 active:scale-95 transition shrink-0"
          >
            {isDark ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
          </button>

          <button
            type="button"
            onClick={onToggleMask}
            aria-label={
              isPayoutMasked
                ? 'Tahmini yatacak net tutarı göster'
                : 'Tahmini yatacak net tutarı gizle'
            }
            className="min-h-[44px] flex items-center gap-1.5 pl-2.5 pr-2 rounded-full bg-white dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.09] shadow-xs active:scale-[0.98] transition shrink-0"
          >
            <div className="flex flex-col items-end leading-none">
              <span className="text-[10px] font-medium text-neutral-600 dark:text-slate-400 whitespace-nowrap">
                Yatacak Net
              </span>
              <AnimatedCurrency
                value={estimatedNetPayout}
                masked={isPayoutMasked}
                className="text-[12.5px] font-bold text-black dark:text-slate-50 mt-0.5 whitespace-nowrap"
              />
            </div>
            <span className="flex items-center justify-center w-7 h-7 rounded-full bg-neutral-100 dark:bg-white/[0.07] text-black dark:text-slate-300 shrink-0">
              {isPayoutMasked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
