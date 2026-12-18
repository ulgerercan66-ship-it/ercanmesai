import React, { useMemo, useRef, useState } from 'react';
import type { DailyChartItem, ThemeMode } from '../types';
import {
  DAY_NAMES,
  formatCurrency,
  formatHours,
  getDayOfWeek,
  pad2,
  SHORT_MONTH_NAMES,
} from '../utils/calculations';

interface IsometricChartProps {
  dailyData: DailyChartItem[];
  theme: ThemeMode;
  onSelectDayForAdd?: (dateKey: string) => void;
}

export const IsometricChart: React.FC<IsometricChartProps> = ({
  dailyData,
  theme,
  onSelectDayForAdd,
}) => {
  const [mode, setMode] = useState<'daily' | 'cumulative'>('daily');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const isDark = theme === 'dark';
  const totalDays = dailyData.length || 30;

  const { hasAnyData, useHoursScale, maxValue } = useMemo(() => {
    let maxDailyEarning = 0;
    let maxCumulativeEarning = 0;
    let maxDailyHours = 0;
    let anyData = false;

    for (const item of dailyData) {
      if (item.totalHours > 0) anyData = true;
      if (item.dailyEarning > maxDailyEarning) maxDailyEarning = item.dailyEarning;
      if (item.cumulativeEarning > maxCumulativeEarning) {
        maxCumulativeEarning = item.cumulativeEarning;
      }
      if (item.totalHours > maxDailyHours) maxDailyHours = item.totalHours;
    }

    const moneyMax = mode === 'daily' ? maxDailyEarning : maxCumulativeEarning;
    const hoursFallback = anyData && moneyMax <= 0;
    let totalCumulativeHours = 0;
    if (hoursFallback && mode === 'cumulative') {
      totalCumulativeHours = dailyData.reduce((acc, item) => acc + item.totalHours, 0);
    }
    const chosenMax = hoursFallback
      ? mode === 'daily'
        ? maxDailyHours
        : totalCumulativeHours
      : moneyMax;

    return {
      hasAnyData: anyData,
      useHoursScale: hoursFallback,
      maxValue: chosenMax > 0 ? chosenMax : 1,
    };
  }, [dailyData, mode]);

  const cumulativeHoursList = useMemo(() => {
    let acc = 0;
    return dailyData.map((item) => (acc += item.totalHours));
  }, [dailyData]);

  const slotWidth = 334 / totalDays;
  const barWidth = Math.max(4.4, slotWidth * 0.64);

  const getIndexFromClientX = (clientX: number): number => {
    const svgEl = svgRef.current;
    if (!svgEl) return 0;
    const rect = svgEl.getBoundingClientRect();
    const xSvg = ((clientX - rect.left) / rect.width) * 380;
    const idx = Math.floor((xSvg - 18) / slotWidth);
    return Math.max(0, Math.min(totalDays - 1, idx));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setActiveIndex(getIndexFromClientX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDragging) {
      setActiveIndex(getIndexFromClientX(e.clientX));
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const activeItem = activeIndex === null ? null : (dailyData[activeIndex] ?? null);

  const xAxisTicks = useMemo(() => {
    const ticks = new Set([1, 5, 10, 15, 20, 25, totalDays]);
    return Array.from(ticks).filter((d) => d <= totalDays);
  }, [totalDays]);

  const activeHeaderText = useMemo(() => {
    if (!activeItem) return null;
    const dow = getDayOfWeek(activeItem.dateKey);
    const monthIdx = Number(activeItem.dateKey.slice(5, 7)) - 1;
    return `${pad2(activeItem.day)} ${SHORT_MONTH_NAMES[monthIdx]} · ${DAY_NAMES[dow]}`;
  }, [activeItem]);

  return (
    <section
      aria-label="Aylık 3D mesai grafiği"
      className="rounded-[24px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 shadow-xs dark:shadow-none"
    >
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-neutral-600 dark:text-slate-400">
            {activeItem
              ? activeHeaderText
              : mode === 'daily'
                ? 'Günlük Mesai Yoğunluğu'
                : 'Kümülatif Kazanç Artışı'}
          </div>
          <div className="mt-0.5 min-h-[26px] flex items-baseline gap-2 flex-wrap">
            {activeItem ? (
              <>
                <span className="text-[18px] font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(
                    mode === 'daily' ? activeItem.dailyEarning : activeItem.cumulativeEarning,
                    true
                  )}
                </span>
                <span className="text-[12px] font-medium text-neutral-700 dark:text-slate-400 tabular-nums">
                  {activeItem.totalHours > 0
                    ? `${formatHours(activeItem.totalHours)} saat`
                    : 'Kayıt yok'}
                  {activeItem.holidayName
                    ? ` · ${activeItem.holidayName}`
                    : activeItem.isSunday
                      ? ' · Pazar'
                      : ''}
                </span>
              </>
            ) : (
              <span className="text-[13px] font-medium text-black dark:text-slate-300">
                {hasAnyData ? 'Detay için grafik üzerinde kaydır' : 'Günlük izometrik görünüm'}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center p-0.5 rounded-xl bg-neutral-100 dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={() => setMode('daily')}
            className={`min-h-[34px] px-2.5 text-[11px] font-semibold rounded-[10px] transition whitespace-nowrap ${
              mode === 'daily'
                ? 'bg-white dark:bg-white/[0.12] text-black dark:text-white shadow-xs'
                : 'text-neutral-600 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
            }`}
          >
            Günlük
          </button>
          <button
            type="button"
            onClick={() => setMode('cumulative')}
            className={`min-h-[34px] px-2.5 text-[11px] font-semibold rounded-[10px] transition whitespace-nowrap ${
              mode === 'cumulative'
                ? 'bg-white dark:bg-white/[0.12] text-black dark:text-white shadow-xs'
                : 'text-neutral-600 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
            }`}
          >
            Artış
          </button>
        </div>
      </div>

      <div className="relative -mx-1 select-none">
        <svg
          ref={svgRef}
          viewBox="0 0 380 204"
          className="w-full h-auto block cursor-crosshair touch-pan-y"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="img"
          aria-label="Aylık fazla mesai 3D grafiği"
        >
          <defs>
            <linearGradient id="isoFloor" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isDark ? '#18243D' : '#E2E8F0'}
                stopOpacity={isDark ? '0.8' : '0.85'}
              />
              <stop
                offset="100%"
                stopColor={isDark ? '#0D1526' : '#F1F5F9'}
                stopOpacity="0.95"
              />
            </linearGradient>

            <linearGradient id="emeraldFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id="emeraldSide" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#065F46" />
            </linearGradient>

            <linearGradient id="amberFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="amberSide" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>

            <linearGradient id="cumFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="100%" stopColor="#0D9488" />
            </linearGradient>
            <linearGradient id="cumSide" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F766E" />
              <stop offset="100%" stopColor="#115E59" />
            </linearGradient>

            <filter id="prismGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="3.5"
                floodColor="#34D399"
                floodOpacity="0.45"
              />
            </filter>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = 164 - frac * 104 - 9;
            return (
              <line
                key={frac}
                x1={29}
                y1={y}
                x2={363}
                y2={y}
                stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'}
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            );
          })}

          <polygon
            points="12,166 356,166 373,151 29,151"
            fill="url(#isoFloor)"
            stroke={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.09)'}
            strokeWidth="1"
          />
          <polygon points="12,166 356,166 356,173 12,173" fill={isDark ? '#0B1120' : '#CBD5E1'} />
          <polygon points="356,166 373,151 373,158 356,173" fill={isDark ? '#070B14' : '#94A3B8'} />

          {[0.33, 0.66].map((frac) => {
            const dx = 17 * frac;
            const dy = -15 * frac;
            return (
              <line
                key={frac}
                x1={12 + dx}
                y1={166 + dy}
                x2={356 + dx}
                y2={166 + dy}
                stroke={isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.055)'}
                strokeWidth="0.8"
              />
            );
          })}

          {activeIndex !== null && (
            <line
              x1={18 + activeIndex * slotWidth + slotWidth / 2 + 5.5}
              y1={52}
              x2={18 + activeIndex * slotWidth + slotWidth / 2 + 5.5}
              y2={166}
              stroke={isDark ? 'rgba(52,211,153,0.38)' : 'rgba(5,150,105,0.35)'}
              strokeWidth="1.2"
              strokeDasharray="2 3"
            />
          )}

          {dailyData.map((item, idx) => {
            const x = 18 + idx * slotWidth + (slotWidth - barWidth) / 2;
            const isActive = activeIndex === idx;
            const isSpecialDay = item.isSunday || item.holidayName !== null;

            const metricValue =
              mode === 'daily'
                ? useHoursScale
                  ? item.totalHours
                  : item.dailyEarning
                : useHoursScale
                  ? cumulativeHoursList[idx]
                  : item.cumulativeEarning;

            const height = (metricValue > 0 ? Math.max(0.08, metricValue / maxValue) : 0) * 104;

            if (height <= 0.5) {
              const padFill = isActive
                ? isDark
                  ? 'rgba(52,211,153,0.45)'
                  : 'rgba(16,185,129,0.45)'
                : isSpecialDay
                  ? isDark
                    ? 'rgba(251,191,36,0.22)'
                    : 'rgba(217,119,6,0.2)'
                  : isDark
                    ? 'rgba(148,163,184,0.14)'
                    : 'rgba(100,116,139,0.16)';

              return (
                <g key={item.dateKey}>
                  <polygon
                    points={`${x},164 ${x + barWidth},164 ${x + barWidth + 7.92},157.52 ${x + 7.92},157.52`}
                    fill={padFill}
                  />
                </g>
              );
            }

            const yTop = 164 - height;
            const dx = 7.92;
            const dy = -9 * 0.72;
            const onlyHoliday =
              mode === 'daily' && item.holidayHours > 0 && item.normalHours === 0;
            const mixed = mode === 'daily' && item.holidayHours > 0 && item.normalHours > 0;

            const frontFill =
              mode === 'cumulative'
                ? 'url(#cumFront)'
                : onlyHoliday
                  ? 'url(#amberFront)'
                  : 'url(#emeraldFront)';

            const sideFill =
              mode === 'cumulative'
                ? 'url(#cumSide)'
                : onlyHoliday
                  ? 'url(#amberSide)'
                  : 'url(#emeraldSide)';

            const topFill =
              mode === 'cumulative' ? '#5EEAD4' : onlyHoliday ? '#FDE68A' : '#6EE7B7';

            const holidayRatio = mixed ? item.holidayHours / item.totalHours : 0;
            const holidayHeight = mixed ? height * holidayRatio : 0;

            return (
              <g
                key={item.dateKey}
                filter={isActive ? 'url(#prismGlow)' : undefined}
                opacity={activeIndex !== null && !isActive ? 0.55 : 1}
              >
                <rect x={x} y={yTop} width={barWidth} height={height} rx="0.6" fill={frontFill} />

                {mixed && holidayHeight > 1 && (
                  <rect
                    x={x}
                    y={yTop}
                    width={barWidth}
                    height={holidayHeight}
                    rx="0.6"
                    fill="url(#amberFront)"
                  />
                )}

                <polygon
                  points={`${x + barWidth},${yTop} ${x + barWidth + dx},${yTop + dy} ${x + barWidth + dx},157.52 ${x + barWidth},164`}
                  fill={sideFill}
                />

                {mixed && holidayHeight > 1 && (
                  <polygon
                    points={`${x + barWidth},${yTop} ${x + barWidth + dx},${yTop + dy} ${x + barWidth + dx},${yTop + holidayHeight + dy} ${x + barWidth},${yTop + holidayHeight}`}
                    fill="url(#amberSide)"
                  />
                )}

                <polygon
                  points={`${x},${yTop} ${x + barWidth},${yTop} ${x + barWidth + dx},${yTop + dy} ${x + dx},${yTop + dy}`}
                  fill={mixed ? '#FDE68A' : topFill}
                />

                {isActive && (
                  <polygon
                    points={`${x},${yTop} ${x + barWidth},${yTop} ${x + barWidth + dx},${yTop + dy} ${x + dx},${yTop + dy}`}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="0.9"
                    strokeOpacity="0.85"
                  />
                )}
              </g>
            );
          })}

          {xAxisTicks.map((dayNum) => {
            const idx = dayNum - 1;
            const cx = 18 + idx * slotWidth + slotWidth / 2;
            const isActive = activeIndex === idx;
            return (
              <text
                key={dayNum}
                x={cx}
                y={190}
                textAnchor="middle"
                fontSize="10"
                fontWeight={isActive ? '700' : '500'}
                fill={
                  isActive
                    ? isDark
                      ? '#34D399'
                      : '#047857'
                    : isDark
                      ? '#64748B'
                      : '#404040'
                }
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {dayNum}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="mt-1 pt-2 border-t border-neutral-200 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[11px] text-neutral-700 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500 inline-block" aria-hidden="true" />
            Normal (%50)
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-amber-400 inline-block" aria-hidden="true" />
            Pazar / Tatil (%100)
          </span>
        </div>

        {activeItem && onSelectDayForAdd ? (
          <button
            type="button"
            onClick={() => onSelectDayForAdd(activeItem.dateKey)}
            className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap py-1 px-1"
          >
            + {pad2(activeItem.day)} gününe ekle
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            className={`text-[11px] font-medium transition ${
              activeItem
                ? 'text-neutral-600 hover:text-black dark:hover:text-slate-200'
                : 'opacity-0 pointer-events-none'
            }`}
          >
            Temizle
          </button>
        )}
      </div>
    </section>
  );
};
