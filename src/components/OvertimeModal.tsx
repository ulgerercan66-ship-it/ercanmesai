import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Minus, Plus, Trash2 } from 'lucide-react';
import type { OvertimeEntry, OvertimeType, Profile } from '../types';
import {
  calculateOvertimeEarning,
  formatCurrency,
  formatDateKey,
  formatShortDateWithDay,
  getDaysInMonth,
  getDefaultOvertimeType,
  getHolidayName,
  getMultiplier,
  isSundayDate,
  MONTH_NAMES,
  parseDateKey,
  parseTurkishDecimal,
} from '../utils/calculations';
import { BottomSheet } from './BottomSheet';

const DURATION_PRESETS = [1, 2, 3, 4, 7.5] as const;
const WEEKDAY_SHORT = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'] as const;

interface OvertimeModalProps {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  initialDate: string;
  editingEntry: OvertimeEntry | null;
  onSave: (entry: Omit<OvertimeEntry, 'id' | 'createdAt'>) => void;
  onDelete?: (id: string) => void;
  onGoToProfile: () => void;
}

export const OvertimeModal: React.FC<OvertimeModalProps> = ({
  open,
  onClose,
  profile,
  initialDate,
  editingEntry,
  onSave,
  onDelete,
  onGoToProfile,
}) => {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [calYear, setCalYear] = useState(() => parseDateKey(initialDate).year);
  const [calMonth, setCalMonth] = useState(() => parseDateKey(initialDate).monthIndex);
  const [showCalendar, setShowCalendar] = useState(false);
  const [hoursInput, setHoursInput] = useState('2');
  const [overtimeType, setOvertimeType] = useState<OvertimeType>(() =>
    getDefaultOvertimeType(initialDate)
  );
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingEntry) {
      setSelectedDate(editingEntry.date);
      const parsed = parseDateKey(editingEntry.date);
      setCalYear(parsed.year);
      setCalMonth(parsed.monthIndex);
      setHoursInput(String(editingEntry.hours).replace('.', ','));
      setOvertimeType(editingEntry.type);
      setNote(editingEntry.note ?? '');
      setShowCalendar(false);
    } else {
      setSelectedDate(initialDate);
      const parsed = parseDateKey(initialDate);
      setCalYear(parsed.year);
      setCalMonth(parsed.monthIndex);
      setHoursInput('2');
      setOvertimeType(getDefaultOvertimeType(initialDate));
      setNote('');
      setShowCalendar(false);
    }
  }, [open, editingEntry, initialDate]);

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setOvertimeType(getDefaultOvertimeType(dateKey));
    setShowCalendar(false);
  };

  const parsedHours = useMemo(() => parseTurkishDecimal(hoursInput), [hoursInput]);
  const previewEarning = useMemo(
    () => calculateOvertimeEarning(parsedHours, overtimeType, profile),
    [parsedHours, overtimeType, profile]
  );

  const holidayName = useMemo(() => getHolidayName(selectedDate), [selectedDate]);
  const isSunday = useMemo(() => isSundayDate(selectedDate), [selectedDate]);
  const autoNotice = holidayName
    ? `${holidayName} · %100 otomatik`
    : isSunday
      ? 'Pazar · %100 otomatik'
      : null;

  const calendarCells = useMemo(() => {
    const firstWeekdayMondayZero = (new Date(calYear, calMonth, 1).getDay() + 6) % 7;
    const totalDays = getDaysInMonth(calYear, calMonth);
    const cells: Array<{
      day: number;
      dateKey: string;
      isSunday: boolean;
      isSaturday: boolean;
      holiday: string | null;
    } | null> = [];

    for (let i = 0; i < firstWeekdayMondayZero; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day++) {
      const dateKey = formatDateKey(calYear, calMonth, day);
      const dow = new Date(calYear, calMonth, day).getDay();
      cells.push({
        day,
        dateKey,
        isSunday: dow === 0,
        isSaturday: dow === 6,
        holiday: getHolidayName(dateKey),
      });
    }
    return cells;
  }, [calYear, calMonth]);

  const handlePrevCalMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextCalMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const stepHours = (delta: number) => {
    const next = Math.max(0.5, Math.min(24, Math.round((parsedHours + delta) * 2) / 2));
    setHoursInput(String(next).replace('.', ','));
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (parsedHours <= 0) return;
    onSave({
      date: selectedDate,
      hours: Math.min(24, Math.round(parsedHours * 100) / 100),
      type: overtimeType,
      note: note.trim() || undefined,
    });
    onClose();
  };

  const normalMult = getMultiplier(profile, 'normal');
  const holidayMult = getMultiplier(profile, 'holiday');
  const hasSalary = profile.netSalary > 0;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingEntry ? 'Mesai Kaydını Düzenle' : 'Fazla Mesai Ekle'}
      subtitle={formatShortDateWithDay(selectedDate)}
      footer={
        <div className="space-y-3">
          <div className="rounded-2xl bg-emerald-500/[0.09] dark:bg-emerald-500/[0.11] border border-emerald-500/20 px-4 py-3 flex items-center justify-between gap-2">
            {hasSalary ? (
              <p className="text-[13px] text-black dark:text-slate-200 leading-snug">
                Bu mesai yatacak net tutarına{' '}
                <strong className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                  {formatCurrency(previewEarning, true)}
                </strong>{' '}
                ekleyecek
              </p>
            ) : (
              <div className="flex items-center justify-between gap-2 w-full">
                <p className="text-[12px] text-black dark:text-slate-300">
                  Net maaş girilmediği için <strong className="tabular-nums">+0,00 ₺</strong>{' '}
                  görünür
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToProfile();
                  }}
                  className="text-[12px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap underline"
                >
                  Maaş gir
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {editingEntry && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingEntry.id);
                  onClose();
                }}
                aria-label="Mesai kaydını sil"
                className="min-h-[50px] px-4 flex items-center justify-center rounded-2xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold active:scale-95 transition shrink-0"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              disabled={parsedHours <= 0}
              onClick={() => handleSubmit()}
              className="flex-1 min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-40 text-white dark:text-[#04140D] font-semibold text-[15px] shadow-lg shadow-emerald-600/20 active:scale-[0.98] transition"
            >
              {editingEntry ? 'Değişiklikleri Kaydet' : 'Mesaiyi Kaydet'}
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5">
            Mesai Tarihi
          </label>
          <button
            type="button"
            onClick={() => setShowCalendar((prev) => !prev)}
            className="w-full min-h-[48px] px-3.5 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.08] flex items-center justify-between text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CalendarDays className="w-[18px] h-[18px] text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-black dark:text-slate-100 truncate">
                  {formatShortDateWithDay(selectedDate)}
                </div>
                {autoNotice && (
                  <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400 truncate">
                    {autoNotice}
                  </div>
                )}
              </div>
            </div>
            <span className="text-[12px] font-medium text-neutral-600 dark:text-slate-400 shrink-0 pl-2">
              {showCalendar ? 'Kapat' : 'Değiştir'}
            </span>
          </button>

          {showCalendar && (
            <div className="mt-2.5 rounded-2xl bg-neutral-50 dark:bg-white/[0.03] border border-neutral-200 dark:border-white/[0.07] p-3">
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  onClick={handlePrevCalMonth}
                  aria-label="Önceki takvim ayı"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-600 hover:text-black dark:text-slate-400 dark:hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[13px] font-semibold text-black dark:text-slate-100">
                  {MONTH_NAMES[calMonth]} {calYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextCalMonth}
                  aria-label="Sonraki takvim ayı"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-600 hover:text-black dark:text-slate-400 dark:hover:text-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAY_SHORT.map((wd, idx) => (
                  <div
                    key={wd}
                    className={`text-center text-[11px] font-medium py-1 ${
                      idx === 6
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-neutral-500 dark:text-slate-500'
                    }`}
                  >
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`empty-${idx}`} className="h-9" />;
                  }
                  const isSelected = cell.dateKey === selectedDate;
                  const isSpecial = cell.isSunday || cell.holiday !== null;

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => handleSelectDate(cell.dateKey)}
                      title={cell.holiday ?? (cell.isSunday ? 'Pazar (%100)' : undefined)}
                      className={`relative h-9 rounded-xl text-[13px] font-semibold tabular-nums flex flex-col items-center justify-center transition ${
                        isSelected
                          ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-[#04140D]'
                          : isSpecial
                            ? 'bg-amber-500/12 text-amber-800 dark:text-amber-400 hover:bg-amber-500/20'
                            : cell.isSaturday
                              ? 'text-neutral-700 dark:text-slate-300 hover:bg-neutral-200/70 dark:hover:bg-white/[0.06]'
                              : 'text-black dark:text-slate-200 hover:bg-neutral-200/70 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {cell.holiday && (
                        <span
                          className={`w-1 h-1 rounded-full mt-0.5 ${
                            isSelected ? 'bg-white dark:bg-[#04140D]' : 'bg-amber-500'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 pt-2 border-t border-neutral-200 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-neutral-600 dark:text-slate-400">
                <span>Sarı işaretli günler: Pazar & Resmi Tatil (%100)</span>
              </div>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="overtime-hours-input"
            className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
          >
            Mesai Süresi (Saat)
          </label>
          <div className="grid grid-cols-5 gap-2 mb-3">
            {DURATION_PRESETS.map((preset) => {
              const isSelected = Math.abs(parsedHours - preset) < 0.01;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setHoursInput(String(preset).replace('.', ','))}
                  className={`min-h-[44px] rounded-xl text-[13px] font-semibold tabular-nums transition active:scale-95 whitespace-nowrap ${
                    isSelected
                      ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-[#04140D] shadow-sm'
                      : 'bg-neutral-100 dark:bg-white/[0.05] text-black dark:text-slate-200 border border-neutral-200 dark:border-white/[0.07]'
                  }`}
                >
                  +{String(preset).replace('.', ',')}s
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepHours(-0.5)}
              aria-label="Yarım saat azalt"
              className="min-h-[48px] min-w-[48px] rounded-2xl bg-neutral-100 dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.08] flex items-center justify-center text-black dark:text-slate-200 active:scale-95 transition"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="relative flex-1">
              <input
                id="overtime-hours-input"
                type="text"
                inputMode="decimal"
                value={hoursInput}
                onChange={(e) => setHoursInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                placeholder="Örn: 1,5"
                className="w-full min-h-[48px] px-4 pr-14 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-center text-[18px] font-bold tabular-nums text-black dark:text-slate-50 focus:outline-none focus:border-emerald-500"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-medium text-neutral-500">
                saat
              </span>
            </div>

            <button
              type="button"
              onClick={() => stepHours(0.5)}
              aria-label="Yarım saat artır"
              className="min-h-[48px] min-w-[48px] rounded-2xl bg-neutral-100 dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.08] flex items-center justify-center text-black dark:text-slate-200 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5">
            Mesai Türü ve Çarpan
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setOvertimeType('normal')}
              className={`min-h-[54px] px-3 py-2.5 rounded-2xl border text-left transition active:scale-[0.98] ${
                overtimeType === 'normal'
                  ? 'bg-emerald-500/12 border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                  : 'bg-neutral-100 dark:bg-white/[0.03] border-neutral-200 dark:border-white/[0.07] text-black dark:text-slate-300'
              }`}
            >
              <div className="text-[13px] font-semibold whitespace-nowrap">Normal Mesai</div>
              <div className="text-[11px] opacity-80 tabular-nums mt-0.5">
                %50 Zamlı ({normalMult}x)
              </div>
            </button>

            <button
              type="button"
              onClick={() => setOvertimeType('holiday')}
              className={`min-h-[54px] px-3 py-2.5 rounded-2xl border text-left transition active:scale-[0.98] ${
                overtimeType === 'holiday'
                  ? 'bg-amber-500/12 border-amber-500/50 text-amber-800 dark:text-amber-300'
                  : 'bg-neutral-100 dark:bg-white/[0.03] border-neutral-200 dark:border-white/[0.07] text-black dark:text-slate-300'
              }`}
            >
              <div className="text-[13px] font-semibold whitespace-nowrap">Pazar / Resmi Tatil</div>
              <div className="text-[11px] opacity-80 tabular-nums mt-0.5">
                %100 Zamlı ({holidayMult}x)
              </div>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="overtime-note-input"
            className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
          >
            Kısa Açıklama (Opsiyonel)
          </label>
          <input
            id="overtime-note-input"
            type="text"
            maxLength={100}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Örn: Vardiya uzatması, ay sonu sayımı"
            className="w-full min-h-[48px] px-4 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[16px] text-black dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </form>
    </BottomSheet>
  );
};
