import React from 'react';
import { CalendarClock, ChevronRight, Trash2 } from 'lucide-react';
import type { MonthlySummary, OvertimeEntry, Profile, ThemeMode } from '../types';
import {
  calculateOvertimeEarning,
  DAY_NAMES,
  formatCurrency,
  formatHours,
  getDayOfWeek,
  getHolidayName,
  getMultiplier,
  pad2,
  parseDateKey,
  SHORT_MONTH_NAMES,
} from '../utils/calculations';
import { AnimatedCurrency, AnimatedHours } from './AnimatedNumbers';
import { IsometricChart } from './IsometricChart';

interface OverviewTabProps {
  summary: MonthlySummary;
  profile: Profile;
  theme: ThemeMode;
  onEditEntry: (entry: OvertimeEntry) => void;
  onDeleteEntry: (entry: OvertimeEntry) => void;
  onAddForDate: (dateKey: string) => void;
  onGoToProfile: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  summary,
  profile,
  theme,
  onEditEntry,
  onDeleteEntry,
  onAddForDate,
  onGoToProfile,
}) => {
  const hasSalary = profile.netSalary > 0;

  return (
    <div className="px-4 pt-4 pb-28 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 shadow-xs dark:shadow-none">
          <p className="text-[12px] font-medium text-neutral-600 dark:text-slate-400 truncate">
            Ekstra Mesai Kazancı
          </p>
          <div className="mt-2">
            <AnimatedCurrency
              value={summary.overtimeEarnings}
              showPlus
              className="text-[20px] sm:text-[21px] font-bold tracking-tight text-emerald-700 dark:text-emerald-400 block truncate"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-600 dark:text-slate-400 truncate tabular-nums">
            {summary.entries.length > 0
              ? `${summary.entries.length} mesai kaydı`
              : 'Sadece mesai getirisi'}
          </p>
        </div>

        <div className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 shadow-xs dark:shadow-none">
          <p className="text-[12px] font-medium text-neutral-600 dark:text-slate-400 truncate">
            Toplam Fazla Mesai
          </p>
          <div className="mt-2">
            <AnimatedHours
              value={summary.totalHours}
              className="text-[20px] sm:text-[21px] font-bold tracking-tight text-black dark:text-slate-50 block truncate"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-600 dark:text-slate-400 truncate tabular-nums">
            {summary.activeDaysCount} gün mesaiye kalındı
          </p>
        </div>
      </div>

      <IsometricChart
        dailyData={summary.dailyData}
        theme={theme}
        onSelectDayForAdd={onAddForDate}
      />

      <section aria-label="Günlük mesai hareketleri">
        <div className="flex items-baseline justify-between px-1 mb-2.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-black dark:text-slate-100">
            Günlük Hareketler
          </h2>
          <span className="text-[12px] text-neutral-600 dark:text-slate-400 tabular-nums">
            {summary.entries.length} kayıt
          </span>
        </div>

        {summary.entries.length === 0 ? (
          <div className="rounded-[22px] bg-white dark:bg-[#0E1525]/70 border border-neutral-200 dark:border-white/[0.06] px-5 py-8 text-center">
            <div className="mx-auto mb-3 w-11 h-11 rounded-2xl bg-neutral-100 dark:bg-white/[0.05] flex items-center justify-center text-neutral-500 dark:text-slate-500">
              <CalendarClock className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-[14px] font-medium text-black dark:text-slate-300">
              Henüz mesai kaydı yok
            </p>
            {!hasSalary && (
              <button
                type="button"
                onClick={onGoToProfile}
                className="mt-2.5 inline-flex items-center justify-center gap-1 min-h-[44px] px-3 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline active:opacity-80 transition"
              >
                <span>Hesaplama için Profil sekmesinden net maaşını tanımla</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] divide-y divide-neutral-200/80 dark:divide-white/[0.06] overflow-hidden">
            {summary.entries.map((entry) => {
              const { day, monthIndex } = parseDateKey(entry.date);
              const dow = getDayOfWeek(entry.date);
              const holiday = getHolidayName(entry.date);
              const earning = calculateOvertimeEarning(entry.hours, entry.type, profile);
              const mult = getMultiplier(profile, entry.type);
              const isHoliday = entry.type === 'holiday';
              const typeLabel = isHoliday
                ? holiday
                  ? `${holiday} (${mult}x)`
                  : `Pazar / Tatil (${mult}x)`
                : `Normal Mesai (${mult}x)`;

              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-2 pl-3.5 pr-2 py-2.5 hover:bg-neutral-50 dark:hover:bg-white/[0.025] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onEditEntry(entry)}
                    className="flex-1 min-w-0 min-h-[48px] flex items-center gap-3 text-left active:opacity-75 transition"
                  >
                    <div
                      className={`w-11 h-11 rounded-[14px] flex flex-col items-center justify-center shrink-0 leading-none ${
                        isHoliday
                          ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400'
                          : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      <span className="text-[14px] font-bold tabular-nums">{pad2(day)}</span>
                      <span className="text-[10px] font-medium mt-0.5">
                        {SHORT_MONTH_NAMES[monthIndex]}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[14px] font-semibold text-black dark:text-slate-100 truncate">
                        <span>{DAY_NAMES[dow]}</span>
                        <span className="text-neutral-300 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums">+{formatHours(entry.hours)} Saat</span>
                      </div>
                      <div className="text-[12px] text-neutral-600 dark:text-slate-400 truncate mt-0.5">
                        <span>{typeLabel}</span>
                        {entry.note && (
                          <>
                            <span
                              className="mx-1.5 text-neutral-300 dark:text-slate-600"
                              aria-hidden="true"
                            >
                              ·
                            </span>
                            <span>{entry.note}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-1">
                      <span
                        className={`text-[14px] font-bold tabular-nums whitespace-nowrap ${
                          isHoliday
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatCurrency(earning, true)}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry)}
                    aria-label="Mesai kaydını sil"
                    className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 active:scale-90 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
