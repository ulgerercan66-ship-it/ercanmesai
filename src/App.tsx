/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { BottomSheet } from './components/BottomSheet';
import { Header } from './components/Header';
import { OvertimeModal } from './components/OvertimeModal';
import { OverviewTab } from './components/OverviewTab';
import { ProfileTab } from './components/ProfileTab';
import { SplashScreen } from './components/SplashScreen';
import { useNetMesaiStorage, useOnlineStatus } from './hooks/useNetMesaiStorage';
import type { OvertimeEntry } from './types';
import {
  calculateMonthlySummary,
  formatDateKey,
  formatHours,
  formatShortDateWithDay,
  getDaysInMonth,
} from './utils/calculations';

export default function App() {
  const {
    user,
    authReady,
    cloudLoading,
    isSyncing,
    syncError,
    data,
    theme,
    toggleTheme,
    updateProfile,
    addEntry,
    updateEntry,
    deleteEntry,
    importData,
    resetAllData,
    logout,
  } = useNetMesaiStorage();

  const isOnline = useOnlineStatus();
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const [activeTab, setActiveTab] = useState<'overview' | 'profile'>('overview');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  });

  const [isPayoutMasked, setIsPayoutMasked] = useState(false);
  const initializedMaskForUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!user) {
      initializedMaskForUidRef.current = null;
      setIsPayoutMasked(false);
      setActiveTab('overview');
      return;
    }
    if (!cloudLoading && initializedMaskForUidRef.current !== user.uid) {
      initializedMaskForUidRef.current = user.uid;
      setIsPayoutMasked(data.profile.netSalary > 0);
    }
  }, [user, cloudLoading, data.profile.netSalary]);

  const [overtimeModalOpen, setOvertimeModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<OvertimeEntry | null>(null);
  const [modalInitialDate, setModalInitialDate] = useState(() => {
    const now = new Date();
    return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [entryToDelete, setEntryToDelete] = useState<OvertimeEntry | null>(null);

  const summary = useMemo(
    () =>
      calculateMonthlySummary(
        currentMonth.year,
        currentMonth.monthIndex,
        data.entries,
        data.profile
      ),
    [currentMonth.year, currentMonth.monthIndex, data.entries, data.profile]
  );

  const handlePrevMonth = () => {
    setCurrentMonth((prev) =>
      prev.monthIndex === 0
        ? { year: prev.year - 1, monthIndex: 11 }
        : { year: prev.year, monthIndex: prev.monthIndex - 1 }
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) =>
      prev.monthIndex === 11
        ? { year: prev.year + 1, monthIndex: 0 }
        : { year: prev.year, monthIndex: prev.monthIndex + 1 }
    );
  };

  const getDefaultDateForCurrentMonth = useCallback(() => {
    const now = new Date();
    if (
      now.getFullYear() === currentMonth.year &&
      now.getMonth() === currentMonth.monthIndex
    ) {
      return formatDateKey(currentMonth.year, currentMonth.monthIndex, now.getDate());
    }
    const clampedDay = Math.min(
      now.getDate(),
      getDaysInMonth(currentMonth.year, currentMonth.monthIndex)
    );
    return formatDateKey(currentMonth.year, currentMonth.monthIndex, clampedDay);
  }, [currentMonth.year, currentMonth.monthIndex]);

  const openAddOvertime = (dateKey?: string) => {
    setEditingEntry(null);
    setModalInitialDate(dateKey ?? getDefaultDateForCurrentMonth());
    setOvertimeModalOpen(true);
  };

  if (showSplash || !authReady) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#060A13] flex justify-center overflow-x-hidden">
        <AnimatePresence>
          <SplashScreen onComplete={handleSplashComplete} />
        </AnimatePresence>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="min-h-[100dvh] w-full bg-neutral-100 dark:bg-[#04070E] flex justify-center overflow-x-hidden">
      <div className="relative w-full max-w-[430px] min-h-[100dvh] bg-white dark:bg-[#070B14] text-black dark:text-slate-50 sm:border-x sm:border-neutral-200 dark:sm:border-white/[0.08] sm:shadow-2xl flex flex-col overflow-x-clip">
        <Header
          year={currentMonth.year}
          monthIndex={currentMonth.monthIndex}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          estimatedNetPayout={summary.estimatedNetPayout}
          isPayoutMasked={isPayoutMasked}
          onToggleMask={() => setIsPayoutMasked((prev) => !prev)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {!isOnline && (
          <div className="mx-4 mt-2.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center gap-2 text-[12px] font-medium text-amber-700 dark:text-amber-300">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Çevrimdışı mod — veriler bağlantı gelince senkronize edilecek</span>
          </div>
        )}

        {syncError && (
          <div className="mx-4 mt-2.5 px-3 py-1.5 rounded-xl bg-rose-500/12 border border-rose-500/25 text-center text-[12px] font-medium text-rose-700 dark:text-rose-300">
            {syncError}
          </div>
        )}

        <main className="flex-1 w-full">
          {cloudLoading ? (
            <div className="px-4 pt-4 pb-28 space-y-4 animate-pulse">
              <div className="grid grid-cols-2 gap-3">
                <div className="h-[106px] rounded-[22px] bg-neutral-200/70 dark:bg-white/[0.05]" />
                <div className="h-[106px] rounded-[22px] bg-neutral-200/70 dark:bg-white/[0.05]" />
              </div>
              <div className="h-[275px] rounded-[24px] bg-neutral-200/70 dark:bg-white/[0.05]" />
              <div className="h-[130px] rounded-[22px] bg-neutral-200/70 dark:bg-white/[0.05]" />
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {activeTab === 'overview' ? (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <OverviewTab
                    summary={summary}
                    profile={data.profile}
                    theme={theme}
                    onEditEntry={(entry) => {
                      setEditingEntry(entry);
                      setModalInitialDate(entry.date);
                      setOvertimeModalOpen(true);
                    }}
                    onDeleteEntry={(entry) => setEntryToDelete(entry)}
                    onAddForDate={(dateKey) => openAddOvertime(dateKey)}
                    onGoToProfile={() => setActiveTab('profile')}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="profile"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ProfileTab
                    data={data}
                    userEmail={user.email ?? ''}
                    isSyncing={isSyncing}
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    onUpdateProfile={updateProfile}
                    onImportData={importData}
                    onResetAll={async () => {
                      await resetAllData();
                      setIsPayoutMasked(false);
                    }}
                    onLogout={logout}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}

          <footer className="-mt-20 pb-[calc(74px+env(safe-area-inset-bottom))] pt-2 text-center select-none pointer-events-none">
            <span className="text-[11px] font-medium tracking-wide text-black/25 dark:text-white/25">
              designed by ercanulger
            </span>
          </footer>
        </main>

        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onAddOvertime={() => openAddOvertime()}
        />

        <OvertimeModal
          open={overtimeModalOpen}
          onClose={() => setOvertimeModalOpen(false)}
          profile={data.profile}
          initialDate={modalInitialDate}
          editingEntry={editingEntry}
          onSave={(entry) => {
            if (editingEntry) {
              updateEntry(editingEntry.id, entry);
            } else {
              addEntry(entry);
            }
            const [y, m] = entry.date.split('-').map(Number);
            if (y && m) {
              setCurrentMonth({ year: y, monthIndex: m - 1 });
            }
            setActiveTab('overview');
          }}
          onDelete={(id) => deleteEntry(id)}
          onGoToProfile={() => setActiveTab('profile')}
        />

        <BottomSheet
          open={entryToDelete !== null}
          onClose={() => setEntryToDelete(null)}
          title="Mesai Kaydını Sil"
          subtitle={
            entryToDelete
              ? `${formatShortDateWithDay(entryToDelete.date)} · +${formatHours(entryToDelete.hours)} Saat`
              : undefined
          }
          footer={
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEntryToDelete(null)}
                className="min-h-[48px] rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 font-semibold text-[14px]"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  if (entryToDelete) {
                    deleteEntry(entryToDelete.id);
                    setEntryToDelete(null);
                  }
                }}
                className="min-h-[48px] rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[14px]"
              >
                Kaydı Sil
              </button>
            </div>
          }
        >
          <p className="text-[14px] text-slate-600 dark:text-slate-300">
            Bu fazla mesai kaydı silinecek ve aylık mesai tutarı anlık olarak güncellenecektir.
          </p>
        </BottomSheet>
      </div>
    </div>
  );
}
