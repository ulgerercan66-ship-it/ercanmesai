export type OvertimeType = 'normal' | 'holiday';

export type ThemeMode = 'dark' | 'light';

export interface ExtraPayment {
  id: string;
  name: string;
  amount: number;
  includeInOvertime: boolean;
}

export interface Profile {
  netSalary: number;
  extraPayments: ExtraPayment[];
  monthlyDivisor: number;
  normalMultiplier: number;
  holidayMultiplier: number;
}

export interface OvertimeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  type: OvertimeType;
  note?: string;
  createdAt: number;
}

export interface NetMesaiData {
  profile: Profile;
  entries: OvertimeEntry[];
}

export interface DailyChartItem {
  day: number;
  dateKey: string;
  normalHours: number;
  holidayHours: number;
  totalHours: number;
  dailyEarning: number;
  cumulativeEarning: number;
  isSunday: boolean;
  isSaturday: boolean;
  holidayName: string | null;
  entryCount: number;
}

export interface MonthlySummary {
  entries: OvertimeEntry[];
  totalHours: number;
  normalHours: number;
  holidayHours: number;
  overtimeEarnings: number;
  activeDaysCount: number;
  estimatedNetPayout: number;
  dailyData: DailyChartItem[];
}
