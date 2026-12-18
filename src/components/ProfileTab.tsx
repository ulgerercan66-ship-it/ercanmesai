import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  Moon,
  Plus,
  RotateCcw,
  Share,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePWAInstall, validateImportedData } from '../hooks/useNetMesaiStorage';
import type { ExtraPayment, NetMesaiData, Profile, ThemeMode } from '../types';
import { formatCurrency, getHourlyNormalRate, parseTurkishDecimal } from '../utils/calculations';
import { BottomSheet } from './BottomSheet';

const EXTRA_PRESETS = ['Yol', 'Yemek', 'Prim', 'Yakacak', 'Çocuk Yardımı'] as const;

interface ProfileTabProps {
  data: NetMesaiData;
  userEmail: string;
  isSyncing: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUpdateProfile: (updater: (prev: Profile) => Profile) => void;
  onImportData: (data: NetMesaiData) => void | Promise<void>;
  onResetAll: () => void | Promise<void>;
  onLogout: () => Promise<void>;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  data,
  userEmail,
  isSyncing,
  theme,
  onToggleTheme,
  onUpdateProfile,
  onImportData,
  onResetAll,
  onLogout,
}) => {
  const { profile } = data;
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [netSalaryInput, setNetSalaryInput] = useState(
    profile.netSalary > 0 ? String(profile.netSalary).replace('.', ',') : ''
  );
  const [divisorInput, setDivisorInput] = useState(String(profile.monthlyDivisor));
  const [normalMultInput, setNormalMultInput] = useState(
    String(profile.normalMultiplier).replace('.', ',')
  );
  const [holidayMultInput, setHolidayMultInput] = useState(
    String(profile.holidayMultiplier).replace('.', ',')
  );

  const [extraModalOpen, setExtraModalOpen] = useState(false);
  const [editingExtraId, setEditingExtraId] = useState<string | null>(null);
  const [extraName, setExtraName] = useState('');
  const [extraAmountInput, setExtraAmountInput] = useState('');
  const [extraIncludeInOvertime, setExtraIncludeInOvertime] = useState(false);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    setNetSalaryInput(profile.netSalary > 0 ? String(profile.netSalary).replace('.', ',') : '');
    setDivisorInput(String(profile.monthlyDivisor));
    setNormalMultInput(String(profile.normalMultiplier).replace('.', ','));
    setHolidayMultInput(String(profile.holidayMultiplier).replace('.', ','));
  }, [
    profile.netSalary,
    profile.monthlyDivisor,
    profile.normalMultiplier,
    profile.holidayMultiplier,
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleNetSalaryChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setNetSalaryInput(cleaned);
    const val = parseTurkishDecimal(cleaned);
    onUpdateProfile((prev) => ({ ...prev, netSalary: val }));
  };

  const handleDivisorChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setDivisorInput(cleaned);
    const val = parseTurkishDecimal(cleaned);
    if (val > 0) {
      onUpdateProfile((prev) => ({ ...prev, monthlyDivisor: val }));
    }
  };

  const handleNormalMultChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setNormalMultInput(cleaned);
    const val = parseTurkishDecimal(cleaned);
    if (val > 0) {
      onUpdateProfile((prev) => ({ ...prev, normalMultiplier: val }));
    }
  };

  const handleHolidayMultChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setHolidayMultInput(cleaned);
    const val = parseTurkishDecimal(cleaned);
    if (val > 0) {
      onUpdateProfile((prev) => ({ ...prev, holidayMultiplier: val }));
    }
  };

  const openAddExtra = () => {
    setEditingExtraId(null);
    setExtraName('');
    setExtraAmountInput('');
    setExtraIncludeInOvertime(false);
    setExtraModalOpen(true);
  };

  const openEditExtra = (item: ExtraPayment) => {
    setEditingExtraId(item.id);
    setExtraName(item.name);
    setExtraAmountInput(item.amount > 0 ? String(item.amount).replace('.', ',') : '');
    setExtraIncludeInOvertime(item.includeInOvertime);
    setExtraModalOpen(true);
  };

  const handleSaveExtra = () => {
    const trimmedName = extraName.trim();
    const amount = parseTurkishDecimal(extraAmountInput);
    if (!trimmedName) return;

    onUpdateProfile((prev) => {
      if (editingExtraId) {
        return {
          ...prev,
          extraPayments: prev.extraPayments.map((item) =>
            item.id === editingExtraId
              ? { ...item, name: trimmedName, amount, includeInOvertime: extraIncludeInOvertime }
              : item
          ),
        };
      }
      const newExtra: ExtraPayment = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,
        name: trimmedName,
        amount,
        includeInOvertime: extraIncludeInOvertime,
      };
      return { ...prev, extraPayments: [...prev.extraPayments, newExtra] };
    });

    setExtraModalOpen(false);
  };

  const handleToggleExtraOvertime = (id: string) => {
    onUpdateProfile((prev) => ({
      ...prev,
      extraPayments: prev.extraPayments.map((item) =>
        item.id === id ? { ...item, includeInOvertime: !item.includeInOvertime } : item
      ),
    }));
  };

  const handleDeleteExtra = (id: string) => {
    onUpdateProfile((prev) => ({
      ...prev,
      extraPayments: prev.extraPayments.filter((item) => item.id !== id),
    }));
  };

  const handleExportJson = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `netmesai-yedek-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('JSON yedeği indirildi');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = validateImportedData(JSON.parse(String(reader.result)));
        if (!parsed) {
          showToast('Geçersiz yedek dosyası');
          return;
        }
        onImportData(parsed);
        showToast('Veriler başarıyla geri yüklendi');
      } catch {
        showToast('Dosya okunamadı');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const hourlyRate = getHourlyNormalRate(profile);

  return (
    <div className="px-4 pt-4 pb-28 space-y-4">
      {toastMessage && (
        <div className="rounded-2xl bg-emerald-600 dark:bg-emerald-500 text-white dark:text-[#04140D] px-4 py-2.5 text-[13px] font-semibold text-center shadow-lg">
          {toastMessage}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-[18px] font-bold tracking-tight text-black dark:text-slate-50 truncate">
            Profil & Maaş Kasası
          </h1>
          <p className="text-[12px] text-neutral-600 dark:text-slate-400 mt-0.5">
            {isSyncing
              ? 'Değişiklikler buluta kaydediliyor...'
              : 'Veriler hesabınızla bulutta güvende'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsUnlocked((prev) => !prev)}
            className={`min-h-[44px] px-3.5 flex items-center gap-1.5 rounded-2xl border text-[13px] font-semibold active:scale-95 transition whitespace-nowrap ${
              isUnlocked
                ? 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500 text-white dark:text-[#04140D]'
                : 'bg-white dark:bg-white/[0.05] border-neutral-200 dark:border-white/[0.08] text-black dark:text-slate-100'
            }`}
          >
            {isUnlocked ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{isUnlocked ? 'Gizle' : 'Göster'}</span>
          </button>
        </div>
      </div>

      <section className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/12 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Mail className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-black dark:text-slate-100 truncate">
              {userEmail}
            </div>
            <div className="text-[11.5px] text-neutral-600 dark:text-slate-400 truncate">
              {isSyncing ? 'Bulut senkronizasyonu sürüyor' : 'Bulut yedekleme aktif'}
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={loggingOut}
          onClick={async () => {
            setLoggingOut(true);
            try {
              await onLogout();
            } finally {
              setLoggingOut(false);
            }
          }}
          className="min-h-[42px] px-3.5 rounded-xl bg-neutral-100 hover:bg-neutral-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-neutral-200 dark:border-white/[0.08] flex items-center gap-1.5 text-[12.5px] font-semibold text-black dark:text-slate-100 active:scale-95 transition shrink-0 whitespace-nowrap disabled:opacity-50"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{loggingOut ? 'Çıkılıyor...' : 'Çıkış Yap'}</span>
        </button>
      </section>

      <section className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-neutral-100 dark:bg-white/[0.06] flex items-center justify-center text-black dark:text-slate-100 shrink-0">
            {theme === 'dark' ? (
              <Moon className="w-[18px] h-[18px]" />
            ) : (
              <Sun className="w-[18px] h-[18px]" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-black dark:text-slate-100 truncate">
              Görünüm Teması
            </div>
            <div className="text-[12px] text-neutral-600 dark:text-slate-400 truncate">
              {theme === 'dark' ? 'Koyu Mod aktif' : 'Açık Mod (Beyaz) aktif'}
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={theme === 'dark'}
          aria-label="Koyu mod ve açık mod arasında geçiş yap"
          onClick={onToggleTheme}
          className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
            theme === 'dark'
              ? 'bg-emerald-500 border-emerald-400/40'
              : 'bg-neutral-200 border-neutral-300'
          }`}
        >
          <span
            className={`pointer-events-none flex h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow-sm transition-transform duration-200 ${
              theme === 'dark' ? 'translate-x-7' : 'translate-x-1'
            }`}
          >
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </span>
        </button>
      </section>

      <section className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <label
            htmlFor="net-salary-input"
            className="text-[13px] font-semibold text-black dark:text-slate-100"
          >
            Net Ana Maaş
          </label>
          <span className="text-[11px] text-neutral-600 dark:text-slate-400">Aylık Net</span>
        </div>

        {isUnlocked ? (
          <div className="relative">
            <input
              id="net-salary-input"
              type="text"
              inputMode="decimal"
              value={netSalaryInput}
              onChange={(e) => handleNetSalaryChange(e.target.value)}
              placeholder="0,00"
              className="w-full min-h-[52px] pl-4 pr-11 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[19px] font-bold tabular-nums text-black dark:text-slate-50 focus:outline-none focus:border-emerald-500"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-neutral-500">
              ₺
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsUnlocked(true)}
            className="w-full min-h-[52px] px-4 rounded-2xl bg-neutral-100 dark:bg-white/[0.035] border border-neutral-200 dark:border-white/[0.07] flex items-center justify-between text-left active:scale-[0.99] transition"
          >
            <span className="text-[18px] font-bold tracking-wider tabular-nums text-black dark:text-slate-200">
              ₺******
            </span>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-neutral-600 dark:text-slate-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Düzenlemek için aç</span>
            </span>
          </button>
        )}

        <div className="pt-2 border-t border-neutral-200/80 dark:border-white/[0.06] flex items-center justify-between text-[12px]">
          <span className="text-neutral-600 dark:text-slate-400">Saatlik Normal Ücret</span>
          <span className="font-semibold tabular-nums text-black dark:text-slate-200">
            {isUnlocked ? formatCurrency(hourlyRate) : '₺******'}
          </span>
        </div>
      </section>

      <section className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold text-black dark:text-slate-100">
              Sabit Ek Ödemeler
            </h2>
            <p className="text-[11px] text-neutral-600 dark:text-slate-400 mt-0.5">
              Yol, yemek, prim, yakacak vb.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddExtra}
            className="min-h-[40px] px-3 flex items-center gap-1 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[12px] font-semibold active:scale-95 transition whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Kalem Ekle</span>
          </button>
        </div>

        {profile.extraPayments.length === 0 ? (
          <p className="text-[13px] text-neutral-600 dark:text-slate-400 py-3 text-center">
            Henüz ek ödeme kalemi eklenmedi
          </p>
        ) : (
          <div className="divide-y divide-neutral-200/80 dark:divide-white/[0.06] -mx-1">
            {profile.extraPayments.map((item) => (
              <div key={item.id} className="py-2.5 px-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditExtra(item)}
                    className="flex-1 min-w-0 text-left min-h-[40px] flex items-center justify-between gap-2"
                  >
                    <span className="text-[14px] font-semibold text-black dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    <span className="text-[14px] font-bold tabular-nums text-black dark:text-slate-50 whitespace-nowrap">
                      {isUnlocked ? formatCurrency(item.amount) : '₺******'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteExtra(item.id)}
                    aria-label={`${item.name} kalemini sil`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-rose-600 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-neutral-600 dark:text-slate-400">
                    Saatlik mesai hesabına dahil et
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.includeInOvertime}
                    onClick={() => handleToggleExtraOvertime(item.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                      item.includeInOvertime ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-white/15'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 mt-0.5 ${
                        item.includeInOvertime ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 space-y-3.5">
        <div>
          <h2 className="text-[14px] font-semibold text-black dark:text-slate-100">
            Hesaplama Parametreleri
          </h2>
          <p className="text-[11px] text-neutral-600 dark:text-slate-400 mt-0.5">
            4857 Sayılı İş Kanunu varsayılan değerleri
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label
              htmlFor="divisor-input"
              className="block text-[11px] font-medium text-neutral-700 dark:text-slate-400 mb-1"
            >
              Aylık Bölen
            </label>
            <input
              id="divisor-input"
              type="text"
              inputMode="decimal"
              value={divisorInput}
              onChange={(e) => handleDivisorChange(e.target.value)}
              className="w-full min-h-[44px] px-2.5 rounded-xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-center text-[16px] font-semibold tabular-nums text-black dark:text-slate-50 focus:outline-none focus:border-emerald-500"
            />
            <span className="block text-[10px] text-center text-neutral-500 mt-1">Saat</span>
          </div>

          <div>
            <label
              htmlFor="normal-mult-input"
              className="block text-[11px] font-medium text-neutral-700 dark:text-slate-400 mb-1"
            >
              Hafta İçi / Cmt
            </label>
            <input
              id="normal-mult-input"
              type="text"
              inputMode="decimal"
              value={normalMultInput}
              onChange={(e) => handleNormalMultChange(e.target.value)}
              className="w-full min-h-[44px] px-2.5 rounded-xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-center text-[16px] font-semibold tabular-nums text-black dark:text-slate-50 focus:outline-none focus:border-emerald-500"
            />
            <span className="block text-[10px] text-center text-neutral-500 mt-1">Çarpan (x)</span>
          </div>

          <div>
            <label
              htmlFor="holiday-mult-input"
              className="block text-[11px] font-medium text-neutral-700 dark:text-slate-400 mb-1"
            >
              Pazar / Tatil
            </label>
            <input
              id="holiday-mult-input"
              type="text"
              inputMode="decimal"
              value={holidayMultInput}
              onChange={(e) => handleHolidayMultChange(e.target.value)}
              className="w-full min-h-[44px] px-2.5 rounded-xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-center text-[16px] font-semibold tabular-nums text-black dark:text-slate-50 focus:outline-none focus:border-emerald-500"
            />
            <span className="block text-[10px] text-center text-neutral-500 mt-1">Çarpan (x)</span>
          </div>
        </div>
      </section>

      <section className="rounded-[22px] bg-white dark:bg-[#0E1525]/85 backdrop-blur-xl border border-neutral-200 dark:border-white/[0.07] p-4 space-y-2.5">
        <h2 className="text-[14px] font-semibold text-black dark:text-slate-100 mb-1">
          Veri ve Cihaz
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[46px] px-3 rounded-2xl bg-neutral-100 dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.08] flex items-center justify-center gap-2 text-[13px] font-semibold text-black dark:text-slate-100 active:scale-[0.98] transition"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">JSON Yedekle</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-3 rounded-2xl bg-neutral-100 dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.08] flex items-center justify-center gap-2 text-[13px] font-semibold text-black dark:text-slate-100 active:scale-[0.98] transition"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">Yedek Yükle</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {!isInstalled && (isInstallable || isIOS) && (
          <button
            type="button"
            onClick={() => {
              if (isInstallable) {
                void install();
              } else {
                setIosGuideOpen(true);
              }
            }}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center gap-2 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 active:scale-[0.98] transition"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{isIOS ? 'Ana Ekrana Ekle (iOS)' : 'Uygulamayı Cihaza Yükle'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="w-full min-h-[46px] px-4 rounded-2xl bg-rose-500/[0.08] hover:bg-rose-500/[0.13] border border-rose-500/20 flex items-center justify-center gap-2 text-[13px] font-semibold text-rose-600 dark:text-rose-400 active:scale-[0.98] transition"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>Tüm Verileri Sıfırla</span>
        </button>
      </section>

      <BottomSheet
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        title={editingExtraId ? 'Ek Ödemeyi Düzenle' : 'Yeni Ek Ödeme Kalemi'}
        footer={
          <button
            type="button"
            disabled={!extraName.trim()}
            onClick={handleSaveExtra}
            className="w-full min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-40 text-white dark:text-[#04140D] font-semibold text-[15px] active:scale-[0.98] transition"
          >
            {editingExtraId ? 'Güncelle' : 'Kalemi Ekle'}
          </button>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EXTRA_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setExtraName(preset)}
                className={`min-h-[38px] px-3 rounded-xl text-[12px] font-semibold transition ${
                  extraName === preset
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-[#04140D]'
                    : 'bg-neutral-100 dark:bg-white/[0.05] text-black dark:text-slate-300'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor="extra-name-input"
              className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
            >
              Kalem Adı
            </label>
            <input
              id="extra-name-input"
              type="text"
              maxLength={40}
              value={extraName}
              onChange={(e) => setExtraName(e.target.value)}
              placeholder="Örn: Yol Yardımı"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[16px] text-black dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="extra-amount-input"
              className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
            >
              Aylık Net Tutar (₺)
            </label>
            <input
              id="extra-amount-input"
              type="text"
              inputMode="decimal"
              value={extraAmountInput}
              onChange={(e) => setExtraAmountInput(e.target.value.replace(/[^0-9.,]/g, ''))}
              placeholder="0,00"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[16px] font-semibold tabular-nums text-black dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="rounded-2xl bg-neutral-100 dark:bg-white/[0.03] border border-neutral-200 dark:border-white/[0.07] p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-black dark:text-slate-100">
                Saatlik mesai hesabına dahil edilsin mi?
              </div>
              <div className="text-[11px] text-neutral-600 dark:text-slate-400 mt-0.5">
                Açık olduğunda bu tutar saatlik mesai tabanına eklenir.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={extraIncludeInOvertime}
              onClick={() => setExtraIncludeInOvertime((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                extraIncludeInOvertime ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-white/15'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 mt-0.5 ${
                  extraIncludeInOvertime ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Tüm Verileri Sıfırla"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="min-h-[48px] rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 font-semibold text-[14px]"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setResetModalOpen(false);
                showToast('Tüm veriler sıfırlandı');
              }}
              className="min-h-[48px] rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[14px]"
            >
              Sıfırla
            </button>
          </div>
        }
      >
        <p className="text-[14px] text-slate-600 dark:text-slate-300">
          Tanımlı net maaş, sabit ek ödemeler ve tüm fazla mesai kayıtları bu cihazdan kalıcı
          olarak silinecektir.
        </p>
      </BottomSheet>

      <BottomSheet
        open={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        title="Ana Ekrana Ekle"
        footer={
          <button
            type="button"
            onClick={() => setIosGuideOpen(false)}
            className="w-full min-h-[48px] rounded-2xl bg-black dark:bg-white text-white dark:text-black font-semibold text-[14px]"
          >
            Tamam
          </button>
        }
      >
        <div className="space-y-3 text-[14px] text-neutral-700 dark:text-slate-300">
          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <p className="flex items-center gap-1.5 flex-wrap">
              Safari alt menüsündeki <Share className="w-4 h-4 inline text-black dark:text-white" />{' '}
              <strong className="text-black dark:text-white">Paylaş</strong> simgesine dokun.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <p>
              Aşağı kaydırıp <strong className="text-black dark:text-white">Ana Ekrana Ekle</strong>{' '}
              seçeneğine dokun.
            </p>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
