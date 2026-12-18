import React, { useEffect, useRef, useState } from 'react';
import { formatCurrency, formatHours } from '../utils/calculations';

interface AnimatedCurrencyProps {
  value: number;
  masked?: boolean;
  showPlus?: boolean;
  className?: string;
}

export const AnimatedCurrency: React.FC<AnimatedCurrencyProps> = ({
  value,
  masked = false,
  showPlus = false,
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const endVal = value;
    prevValueRef.current = value;

    if (
      startVal === endVal ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      setDisplayValue(endVal);
      return;
    }

    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / 380);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayValue(progress >= 1 ? endVal : current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  if (masked) {
    return (
      <span
        className={`tabular-nums tracking-wider select-none ${className}`}
        aria-label="Gizli tutar"
      >
        ₺******
      </span>
    );
  }

  return (
    <span className={`tabular-nums ${className}`}>
      {formatCurrency(displayValue, showPlus)}
    </span>
  );
};

interface AnimatedHoursProps {
  value: number;
  className?: string;
}

export const AnimatedHours: React.FC<AnimatedHoursProps> = ({ value, className = '' }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const endVal = value;
    prevValueRef.current = value;

    if (
      startVal === endVal ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      setDisplayValue(endVal);
      return;
    }

    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / 360);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayValue(progress >= 1 ? endVal : Math.round(current * 10) / 10);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{formatHours(displayValue)} Saat</span>;
};
