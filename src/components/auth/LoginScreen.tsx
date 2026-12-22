import React, {useState} from 'react';
import {ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {BrandLogo} from '../common/BrandLogo';

export const LoginScreen: React.FC = () => {
  const {settings} = useAgencySettings();
  const {signInWithPin} = useAuth();
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await signInWithPin(pin);
      if (!res.ok) {
        setError(res.error ?? 'رمز الدخول غير صحيح.');
        setPin('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col lg:flex-row bg-[var(--brand-canvas)]"
      dir="rtl"
    >
      {/* Visual Brand Column */}
      <div
        className="lg:w-[46%] relative overflow-hidden p-8 sm:p-12 flex flex-col justify-between text-white min-h-[240px]"
        style={{backgroundColor: 'var(--brand-primary)'}}
      >
        <div className="relative z-10 flex items-center gap-3">
          <BrandLogo size="lg" />
          <div>
            <h1 className="font-display font-bold text-xl">{settings.name}</h1>
            <p className="text-xs text-white/70 mt-0.5">{settings.tagline}</p>
          </div>
        </div>

        <div className="relative z-10 my-10">
          <p className="text-2xl sm:text-3xl font-display font-bold leading-relaxed text-balance">
            بوابة الدخول الموحّدة لإدارة المحفظة العقارية والعقود والدفعات.
          </p>
          <p className="text-sm text-white/70 mt-4 leading-7 max-w-md">
            أدخل رمز الدخول الشخصي (PIN) للوصول مباشرة إلى القسم المخصّص لدورك
            الوظيفي داخل المكتب.
          </p>
        </div>

        <div className="relative z-10 text-xs text-white/60 flex flex-wrap items-center gap-2">
          <span>سجل تجاري: {settings.commercialReg}</span>
          <span aria-hidden="true">·</span>
          <span>ترخيص: {settings.licenseNumber}</span>
          <span aria-hidden="true">·</span>
          <span>{settings.city}</span>
        </div>
      </div>

      {/* PIN-Only Form Column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-7 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 text-[var(--brand-accent)] mb-3">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-semibold">جلسة موثّقة برمز PIN</span>
          </div>

          <h2 className="font-display font-bold text-2xl text-[var(--brand-ink)]">
            تسجيل الدخول
          </h2>
          <p className="text-sm text-[var(--brand-muted)] mt-1.5 leading-6">
            يرجى إدخال رمز الدخول المكوّن من أرقام فقط للمتابعة إلى صفحة دورك.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="operator-pin-input"
                className="text-xs font-semibold text-[var(--brand-ink)] block"
              >
                رمز الدخول (PIN)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[var(--brand-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="operator-pin-input"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\s+/g, ''))}
                  placeholder="••••"
                  className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-canvas)]/60 pr-10 pl-10 py-3 text-center text-xl tracking-[0.45em] font-mono-num text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:bg-[var(--brand-surface)] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] hover:text-[var(--brand-ink)] cursor-pointer p-1"
                  aria-label={showPin ? 'إخفاء الرمز' : 'إظهار الرمز'}
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 text-center"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !pin.trim()}
              className="w-full flex items-center justify-center gap-2 rounded-lg py-3 px-4 text-sm font-semibold text-white transition-opacity disabled:opacity-60 cursor-pointer"
              style={{backgroundColor: 'var(--brand-primary)'}}
            >
              <span>{submitting ? 'جارٍ التحقق...' : 'دخول إلى النظام'}</span>
              <ArrowLeft className="w-4 h-4 text-[var(--brand-accent)]" />
            </button>
          </form>

          <p className="text-[11px] text-[var(--brand-muted)] text-center mt-6 pt-5 border-t border-[var(--brand-border-subtle)] leading-5">
            يتم توجيه كل مستخدم تلقائياً إلى الأقسام المصرّح بها فقط وفق صلاحيات
            حسابه.
          </p>
        </div>
      </div>
    </div>
  );
};
