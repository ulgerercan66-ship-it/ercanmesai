import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { Eye, EyeOff, Lock, Mail, Moon, Sun } from 'lucide-react';
import { auth } from '../lib/firebase';
import type { ThemeMode } from '../types';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const HAS_SIGNED_IN_BEFORE_KEY = 'mesaim_has_account_v1';

function getTurkishAuthError(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi ile zaten bir hesap kayıtlı. Giriş Yap sekmesini kullanın.';
    case 'auth/invalid-email':
      return 'Lütfen geçerli bir e-posta adresi girin.';
    case 'auth/weak-password':
      return 'Şifreniz en az 6 karakter uzunluğunda olmalıdır.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-posta adresi veya şifre hatalı.';
    case 'auth/too-many-requests':
      return 'Çok fazla başarısız deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edin.';
    case 'auth/operation-not-allowed':
      return 'Firebase Console üzerinde bu giriş yöntemi henüz etkinleştirilmemiş.';
    case 'auth/popup-closed-by-user':
      return 'Google giriş penceresi kapatıldı.';
    case 'auth/popup-blocked':
      return 'Tarayıcı açılır pencereyi engelledi. Lütfen açılır pencerelere izin verin.';
    case 'auth/account-exists-with-different-credential':
      return 'Bu e-posta adresi farklı bir giriş yöntemiyle zaten kayıtlı.';
    case 'auth/unauthorized-domain':
      return 'Bu alan adı Firebase Authentication Yetkili Alan Adları listesine eklenmemiş.';
    default:
      return 'İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.';
  }
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ theme, onToggleTheme }) => {
  const [mode, setMode] = useState<'register' | 'login'>(() => {
    try {
      return localStorage.getItem(HAS_SIGNED_IN_BEFORE_KEY) === '1' ? 'login' : 'register';
    } catch {
      return 'register';
    }
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isDark = theme === 'dark';

  const handleSwitchMode = (nextMode: 'register' | 'login') => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Lütfen e-posta adresinizi girin.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setErrorMsg('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
      try {
        localStorage.setItem(HAS_SIGNED_IN_BEFORE_KEY, '1');
      } catch {
        // ignore
      }
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      setErrorMsg(getTurkishAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Şifre sıfırlama bağlantısı için e-posta adresinizi yazın.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setInfoMsg('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.');
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      setErrorMsg(getTurkishAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      try {
        localStorage.setItem(HAS_SIGNED_IN_BEFORE_KEY, '1');
      } catch {
        // ignore
      }
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      if (code !== 'auth/cancelled-popup-request') {
        setErrorMsg(getTurkishAuthError(code));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-neutral-100 dark:bg-[#04070E] flex justify-center overflow-x-hidden">
      <div className="relative w-full max-w-[430px] min-h-[100dvh] bg-white dark:bg-[#070B14] text-black dark:text-slate-50 sm:border-x sm:border-neutral-200 dark:sm:border-white/[0.08] sm:shadow-2xl flex flex-col px-5 py-6 justify-between">
        <div className="flex items-center justify-between pt-safe">
          <span className="text-[13px] font-semibold text-neutral-600 dark:text-slate-400">
            Mesaim · Bulut Kasa
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={onToggleTheme}
            aria-label={isDark ? 'Açık moda geç' : 'Koyu moda geç'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-neutral-100 hover:bg-neutral-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-neutral-200 dark:border-white/[0.09] text-black dark:text-slate-100 active:scale-95 transition"
          >
            {isDark ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
          </button>
        </div>

        <div className="my-auto py-6 space-y-6">
          <div className="text-center space-y-3">
            <div className="mx-auto w-20 h-20 rounded-[22px] bg-white border border-neutral-200/80 dark:border-white/[0.12] shadow-lg overflow-hidden flex items-center justify-center">
              <img
                src="/apple-touch-icon.png"
                alt="Mesaim"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-[22px] font-bold tracking-tight text-black dark:text-slate-50">
                {mode === 'register' ? 'Hesap Oluştur' : 'Hesabına Giriş Yap'}
              </h1>
              <p className="text-[13px] text-neutral-600 dark:text-slate-400 mt-1 leading-relaxed">
                {mode === 'register'
                  ? 'E-posta ve şifrenle kaydol; maaş ve mesai verilerin tüm cihazlarında korunsun.'
                  : 'Kayıtlı e-posta ve şifrenle giriş yaparak tüm mesai geçmişine ulaş.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-2xl bg-neutral-100 dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => handleSwitchMode('register')}
              className={`min-h-[44px] rounded-xl text-[13px] font-semibold transition ${
                mode === 'register'
                  ? 'bg-white dark:bg-white/[0.12] text-black dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
              }`}
            >
              Kayıt Ol
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className={`min-h-[44px] rounded-xl text-[13px] font-semibold transition ${
                mode === 'login'
                  ? 'bg-white dark:bg-white/[0.12] text-black dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
              }`}
            >
              Giriş Yap
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
              >
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="pointer-events-none w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@eposta.com"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[15px] text-black dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
              >
                Şifre
              </label>
              <div className="relative">
                <Lock className="pointer-events-none w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full min-h-[48px] pl-10 pr-12 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[15px] text-black dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-black dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-password-confirm"
                  className="block text-[12px] font-medium text-neutral-700 dark:text-slate-400 mb-1.5"
                >
                  Şifre Tekrar
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Şifrenizi tekrar girin"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-neutral-100 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.09] text-[15px] text-black dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/25 px-3.5 py-2.5 text-[12.5px] font-medium text-emerald-700 dark:text-emerald-300">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-50 text-white dark:text-[#04140D] font-semibold text-[15px] shadow-lg shadow-emerald-600/20 active:scale-[0.98] transition"
            >
              {loading
                ? 'Lütfen bekleyin...'
                : mode === 'register'
                  ? 'Kayıt Ol ve Devam Et'
                  : 'Giriş Yap'}
            </button>

            {mode === 'login' && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handlePasswordReset}
                  className="text-[12.5px] font-medium text-neutral-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition py-1 px-2"
                >
                  Şifremi Unuttum
                </button>
              </div>
            )}
          </form>

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-neutral-200 dark:border-white/[0.08]" />
            <span className="mx-3 shrink-0 text-[11.5px] font-medium text-neutral-500 dark:text-slate-400">
              veya
            </span>
            <div className="flex-grow border-t border-neutral-200 dark:border-white/[0.08]" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleAuth}
            className="w-full min-h-[50px] px-4 rounded-2xl bg-white hover:bg-neutral-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-neutral-200 dark:border-white/[0.1] flex items-center justify-center gap-2.5 text-[14.5px] font-semibold text-black dark:text-slate-100 shadow-xs active:scale-[0.98] transition disabled:opacity-50"
          >
            <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Google ile Devam Et</span>
          </button>
        </div>

        <footer className="pb-safe pt-2 text-center select-none pointer-events-none">
          <span className="text-[11px] font-medium tracking-wide text-black/25 dark:text-white/25">
            designed by ercanulger
          </span>
        </footer>
      </div>
    </div>
  );
};
