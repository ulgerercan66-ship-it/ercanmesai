import type {
  DailyChartItem,
  MonthlySummary,
  OvertimeEntry,
  OvertimeType,
  Profile,
} from '../types';

export const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

export const SHORT_MONTH_NAMES = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
] as const;

export const DAY_NAMES = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
] as const;

const FIXED_HOLIDAYS: Record<string, string> = {
  '01-01': 'Yılbaşı',
  '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '05-01': 'Emek ve Dayanışma Günü',
  '05-19': "Atatürk'ü Anma, Gençlik ve Spor Bayramı",
  '07-15': 'Demokrasi ve Millî Birlik Günü',
  '08-30': 'Zafer Bayramı',
  '10-29': 'Cumhuriyet Bayramı',
};

const RELIGIOUS_HOLIDAYS: Record<string, string> = {
  '2024-04-10': 'Ramazan Bayramı 1. Gün',
  '2024-04-11': 'Ramazan Bayramı 2. Gün',
  '2024-04-12': 'Ramazan Bayramı 3. Gün',
  '2024-06-16': 'Kurban Bayramı 1. Gün',
  '2024-06-17': 'Kurban Bayramı 2. Gün',
  '2024-06-18': 'Kurban Bayramı 3. Gün',
  '2024-06-19': 'Kurban Bayramı 4. Gün',
  '2025-03-30': 'Ramazan Bayramı 1. Gün',
  '2025-03-31': 'Ramazan Bayramı 2. Gün',
  '2025-04-01': 'Ramazan Bayramı 3. Gün',
  '2025-06-06': 'Kurban Bayramı 1. Gün',
  '2025-06-07': 'Kurban Bayramı 2. Gün',
  '2025-06-08': 'Kurban Bayramı 3. Gün',
  '2025-06-09': 'Kurban Bayramı 4. Gün',
  '2026-03-20': 'Ramazan Bayramı 1. Gün',
  '2026-03-21': 'Ramazan Bayramı 2. Gün',
  '2026-03-22': 'Ramazan Bayramı 3. Gün',
  '2026-05-27': 'Kurban Bayramı 1. Gün',
  '2026-05-28': 'Kurban Bayramı 2. Gün',
  '2026-05-29': 'Kurban Bayramı 3. Gün',
  '2026-05-30': 'Kurban Bayramı 4. Gün',
  '2027-03-09': 'Ramazan Bayramı 1. Gün',
  '2027-03-10': 'Ramazan Bayramı 2. Gün',
  '2027-03-11': 'Ramazan Bayramı 3. Gün',
  '2027-05-16': 'Kurban Bayramı 1. Gün',
  '2027-05-17': 'Kurban Bayramı 2. Gün',
  '2027-05-18': 'Kurban Bayramı 3. Gün',
  '2027-05-19': 'Kurban Bayramı 4. Gün',
  '2028-02-26': 'Ramazan Bayramı 1. Gün',
  '2028-02-27': 'Ramazan Bayramı 2. Gün',
  '2028-02-28': 'Ramazan Bayramı 3. Gün',
  '2028-05-05': 'Kurban Bayramı 1. Gün',
  '2028-05-06': 'Kurban Bayramı 2. Gün',
  '2028-05-07': 'Kurban Bayramı 3. Gün',
  '2028-05-08': 'Kurban Bayramı 4. Gün',
};

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): { year: number; monthIndex: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return {
    year: y || 2026,
    monthIndex: (m || 1) - 1,
    day: d || 1,
  };
}

export function getDayOfWeek(dateKey: string): number {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  return new Date(year, monthIndex, day).getDay();
}

export function getHolidayName(dateKey: string): string | null {
  if (RELIGIOUS_HOLIDAYS[dateKey]) {
    return RELIGIOUS_HOLIDAYS[dateKey];
  }
  return FIXED_HOLIDAYS[dateKey.slice(5)] ?? null;
}

export function isSundayDate(dateKey: string): boolean {
  return getDayOfWeek(dateKey) === 0;
}

export function isSaturdayDate(dateKey: string): boolean {
  return getDayOfWeek(dateKey) === 6;
}

export function isDoublePayDate(dateKey: string): boolean {
  return isSundayDate(dateKey) || getHolidayName(dateKey) !== null;
}

export function getDefaultOvertimeType(dateKey: string): OvertimeType {
  return isDoublePayDate(dateKey) ? 'holiday' : 'normal';
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function formatShortDateWithDay(dateKey: string): string {
  const { monthIndex, day } = parseDateKey(dateKey);
  const dow = getDayOfWeek(dateKey);
  return `${pad2(day)} ${SHORT_MONTH_NAMES[monthIndex]} · ${DAY_NAMES[dow]}`;
}

export function formatCurrency(amount: number, showPlus = false): string {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  if (amount < 0) return `-${formatted} ₺`;
  if (showPlus && amount > 0) return `+${formatted} ₺`;
  if (showPlus && amount === 0) return '+0,00 ₺';
  return `${formatted} ₺`;
}

export function formatHours(hours: number): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: Number.isInteger(hours) ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(hours);
}

export function parseTurkishDecimal(raw: string): number {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return 0;
  const hasComma = trimmed.includes(',');
  const hasDot = trimmed.includes('.');
  let normalized = trimmed;
  if (hasComma && hasDot) {
    normalized = trimmed.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    normalized = trimmed.replace(',', '.');
  }
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function getOvertimeBaseExtras(profile: Profile): number {
  return profile.extraPayments.reduce(
    (sum, item) => (item.includeInOvertime ? sum + Math.max(0, item.amount) : sum),
    0
  );
}

export function getTotalExtras(profile: Profile): number {
  return profile.extraPayments.reduce((sum, item) => sum + Math.max(0, item.amount), 0);
}

export function getHourlyNormalRate(profile: Profile): number {
  const divisor = profile.monthlyDivisor > 0 ? profile.monthlyDivisor : 225;
  return (Math.max(0, profile.netSalary) + getOvertimeBaseExtras(profile)) / divisor;
}

export function getMultiplier(profile: Profile, type: OvertimeType): number {
  if (type === 'holiday') {
    return profile.holidayMultiplier > 0 ? profile.holidayMultiplier : 2;
  }
  return profile.normalMultiplier > 0 ? profile.normalMultiplier : 1.5;
}

export function calculateOvertimeEarning(
  hours: number,
  type: OvertimeType,
  profile: Profile
): number {
  if (hours <= 0) return 0;
  const hourly = getHourlyNormalRate(profile);
  const mult = getMultiplier(profile, type);
  return hourly * hours * mult;
}

export function calculateMonthlySummary(
  year: number,
  monthIndex: number,
  entries: OvertimeEntry[],
  profile: Profile
): MonthlySummary {
  const prefix = `${year}-${pad2(monthIndex + 1)}-`;
  const monthEntries = entries
    .filter((entry) => entry.date.startsWith(prefix))
    .sort((a, b) =>
      a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
    );

  const daysInMonth = getDaysInMonth(year, monthIndex);
  const dayBuckets = new Map<
    number,
    { normalHours: number; holidayHours: number; dailyEarning: number; entryCount: number }
  >();

  let totalHours = 0;
  let normalHours = 0;
  let holidayHours = 0;
  let overtimeEarnings = 0;

  for (const entry of monthEntries) {
    const { day } = parseDateKey(entry.date);
    const earning = calculateOvertimeEarning(entry.hours, entry.type, profile);
    totalHours += entry.hours;
    if (entry.type === 'holiday') {
      holidayHours += entry.hours;
    } else {
      normalHours += entry.hours;
    }
    overtimeEarnings += earning;

    const bucket = dayBuckets.get(day) ?? {
      normalHours: 0,
      holidayHours: 0,
      dailyEarning: 0,
      entryCount: 0,
    };
    if (entry.type === 'holiday') {
      bucket.holidayHours += entry.hours;
    } else {
      bucket.normalHours += entry.hours;
    }
    bucket.dailyEarning += earning;
    bucket.entryCount += 1;
    dayBuckets.set(day, bucket);
  }

  const dailyData: DailyChartItem[] = [];
  let cumulativeEarning = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = formatDateKey(year, monthIndex, day);
    const bucket = dayBuckets.get(day);
    const dailyEarning = bucket?.dailyEarning ?? 0;
    cumulativeEarning += dailyEarning;

    dailyData.push({
      day,
      dateKey,
      normalHours: bucket?.normalHours ?? 0,
      holidayHours: bucket?.holidayHours ?? 0,
      totalHours: (bucket?.normalHours ?? 0) + (bucket?.holidayHours ?? 0),
      dailyEarning,
      cumulativeEarning,
      isSunday: isSundayDate(dateKey),
      isSaturday: isSaturdayDate(dateKey),
      holidayName: getHolidayName(dateKey),
      entryCount: bucket?.entryCount ?? 0,
    });
  }

  const estimatedNetPayout =
    Math.max(0, profile.netSalary) + getTotalExtras(profile) + overtimeEarnings;

  return {
    entries: monthEntries,
    totalHours,
    normalHours,
    holidayHours,
    overtimeEarnings,
    activeDaysCount: dayBuckets.size,
    estimatedNetPayout,
    dailyData,
  };
}
