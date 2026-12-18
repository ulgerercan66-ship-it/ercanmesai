import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  override componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      let friendly = 'Veriler yüklenirken bir sorun oluştu. Lütfen sayfayı yenileyin.';
      if (
        this.state.message.includes('permission-denied') ||
        this.state.message.includes('Missing or insufficient permissions')
      ) {
        friendly =
          'Firestore erişim izni hatası alındı. Firebase Console üzerinde Firestore kurallarının yayınlandığından emin olun.';
      }

      return (
        <div className="min-h-[100dvh] w-full bg-neutral-100 dark:bg-[#04070E] flex items-center justify-center p-4">
          <div className="w-full max-w-[400px] rounded-[24px] bg-white dark:bg-[#0E1525] border border-neutral-200 dark:border-white/[0.08] p-6 text-center space-y-4 shadow-xl">
            <h1 className="text-[18px] font-bold text-black dark:text-slate-50">
              Bir Sorun Oluştu
            </h1>
            <p className="text-[13px] text-neutral-600 dark:text-slate-300 leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[14px] transition"
            >
              Yeniden Dene
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
