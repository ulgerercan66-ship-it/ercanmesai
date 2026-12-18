import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const SPLASH_DURATION_MS = 3000;

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / SPLASH_DURATION_MS);
      setProgress(p);
      if (p < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        onComplete();
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -28 }}
      transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center h-[100dvh] w-full bg-[#060A13] overflow-hidden select-none"
      aria-label="Yükleniyor"
    >
      <div
        className="pointer-events-none absolute w-72 h-72 rounded-full blur-3xl opacity-30"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.42) 0%, rgba(14,23,41,0) 72%)',
        }}
      />

      <div className="relative flex items-center justify-center">
        <div
          className="splash-pulse-ring absolute w-36 h-36 rounded-full border border-emerald-400/35"
          style={{
            boxShadow:
              '0 0 36px rgba(16, 185, 129, 0.22), inset 0 0 24px rgba(16, 185, 129, 0.12)',
          }}
        />
        <div className="absolute w-28 h-28 rounded-full border border-white/[0.08]" />

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex items-center justify-center w-24 h-24 rounded-[28px] bg-white/[0.04] backdrop-blur-xl border border-white/[0.12] shadow-2xl"
        >
          <svg
            width="46"
            height="46"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="vaultStroke"
                x1="8"
                y1="10"
                x2="40"
                y2="38"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <rect
              x="7"
              y="12"
              width="34"
              height="24"
              rx="6.5"
              stroke="url(#vaultStroke)"
              strokeWidth="2.4"
            />
            <path d="M7 19.5H41" stroke="white" strokeOpacity="0.16" strokeWidth="1.6" />
            <rect
              x="27"
              y="21.5"
              width="14"
              height="9"
              rx="3.5"
              fill="#0B1324"
              stroke="url(#vaultStroke)"
              strokeWidth="2.2"
            />
            <circle cx="31.5" cy="26" r="1.8" fill="#6EE7B7" />
          </svg>
        </motion.div>
      </div>

      <div className="absolute bottom-16 pb-safe w-40">
        <div className="h-[2.5px] w-full rounded-full bg-white/[0.09] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500/70 via-emerald-400 to-teal-300"
            style={{
              transform: `scaleX(${progress})`,
              transformOrigin: 'left center',
              willChange: 'transform',
            }}
          />
        </div>
      </div>
    </motion.div>
  );
};
