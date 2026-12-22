import React, {useState} from 'react';
import {ArrowLeft, KeyRound, Mail} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {ROLE_LABELS} from '../../services/permissions';
import {BrandLogo} from '../common/BrandLogo';

export const LoginScreen: React.FC = () => {
  const {settings} = useAgencySettings();
  const {operators, signInWithEmail, signInAsOperator} = useAuth();
  const [email, setEmail] = useState(operators[0]?.email ?? '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = signInWithEmail(email, pin);
    if (!res.ok) setError(res.error ?? 'تعذر تسجيل الدخول.');
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col lg:flex-row bg-[var(--brand-canvas)]"
      dir="rtl"
    >
      {/* Visual Side */}
      <div
        className="lg:w-[46%] relative overflow-hidden p-8 sm:p-12 flex flex-col justify-between text-white min-h-[260px]"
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
            منصة متكاملة لإدارة المحفظة العقارية والعقود والدفعات بدقة وهوية
            مؤسسية كاملة.
          </p>
          <p className="text-sm text-white/70 mt-4 leading-7 max-w-md">
            دخول متعدد المشغّلين بصلاحيات مخصصة للمالك، مدير العمليات، المستشار
            العقاري، والمحاسب المالي.
          </p>
        </div>

        <div className="relative z-10 text-xs text-white/60 flex flex-wrap items-center gap-2">
          <span>سجل تجاري: {settings.commercialReg}</span>
          <span aria-hidden="true">·</span>
          <span>رخصة وسيط: {settings.licenseNumber}</span>
          <span aria-hidden="true">·</span>
          <span>{settings.city}</span>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <h2 className="font-display font-bold text-2xl text-[var(--brand-ink)]">
            تسجيل دخول المشغّلين
          </h2>
          <p className="text-sm text-[var(--brand-muted)] mt-1">
            يمكن لأي عضو في الفريق الدخول مباشرة بحسابه وصلاحياته المحددة.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                البريد الإلكتروني الوظيفي
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--brand-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] pr-10 pl-3.5 py-2.5 text-sm focus:border-[var(--brand-accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                رمز الدخول (PIN)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[var(--brand-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="أدخل الرمز المكوّن من 4 أرقام"
                  className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] pr-10 pl-3.5 py-2.5 text-sm font-mono-num focus:border-[var(--brand-accent)] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-sm font-semibold text-white transition-colors cursor-pointer"
              style={{backgroundColor: 'var(--brand-primary)'}}
            >
              <span>دخول إلى النظام</span>
              <ArrowLeft className="w-4 h-4 text-[var(--brand-accent)]" />
            </button>
          </form>

          {/* Direct Demo Switcher */}
          <div className="mt-8 pt-6 border-t border-[var(--brand-border)]">
            <p className="text-xs font-semibold text-[var(--brand-muted)] mb-3">
              دخول سريع لاختبار الصلاحيات والأدوار:
            </p>
            <div className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-xl bg-[var(--brand-surface)] overflow-hidden">
              {operators
                .filter((o) => o.active)
                .map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => signInAsOperator(op.id)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-[var(--brand-canvas)] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--brand-ink)] truncate">
                        {op.name}
                      </div>
                      <div className="text-xs text-[var(--brand-muted)] truncate">
                        {ROLE_LABELS[op.role]} · رمز الدخول{' '}
                        <span className="font-mono-num">{op.pin}</span>
                      </div>
                    </div>
                    <span
                      className="text-xs font-semibold whitespace-nowrap shrink-0"
                      style={{color: 'var(--brand-accent)'}}
                    >
                      دخول
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
