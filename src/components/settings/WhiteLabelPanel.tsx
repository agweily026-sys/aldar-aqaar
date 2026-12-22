import React, {useEffect, useState} from 'react';
import {Trash2, Upload} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {CURRENCY_META} from '../../services/formatters';
import {AgencyPalette, AgencySettings, CurrencyCode} from '../../types';
import {BrandLogo} from '../common/BrandLogo';
import {BrandStamp} from '../common/BrandStamp';

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none';

const LUXURY_PRESETS: Array<{name: string; palette: AgencyPalette}> = [
  {
    name: 'الألابستر والذهب الكلاسيكي',
    palette: {
      primary: '#0f172a',
      accent: '#c5a059',
      canvas: '#faf9f6',
      surface: '#ffffff',
      ink: '#0f172a',
      border: '#e6e1d6',
    },
  },
  {
    name: 'الزمرد الداكن والبرونز',
    palette: {
      primary: '#112a24',
      accent: '#b8945c',
      canvas: '#f7f8f6',
      surface: '#ffffff',
      ink: '#13241f',
      border: '#dce0d8',
    },
  },
  {
    name: 'الفحمي الحديث والبلاتين',
    palette: {
      primary: '#1f2937',
      accent: '#8f7d63',
      canvas: '#f8f8f7',
      surface: '#ffffff',
      ink: '#111827',
      border: '#e2e2df',
    },
  },
  {
    name: 'الأزرق الملكي والشمبانيا',
    palette: {
      primary: '#162447',
      accent: '#c9a66b',
      canvas: '#f9f9fb',
      surface: '#ffffff',
      ink: '#13203d',
      border: '#e1e4ee',
    },
  },
];

export const WhiteLabelPanel: React.FC = () => {
  const {settings, updateSettings} = useAgencySettings();
  const [form, setForm] = useState<AgencySettings>(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    key: 'logoDataUrl' | 'stampDataUrl' | 'signatureDataUrl',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const next = {...form, [key]: reader.result};
        setForm(next);
        updateSettings({[key]: reader.result});
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Identity Section */}
      <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-5">
        <div className="pb-4 border-b border-[var(--brand-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--brand-ink)]">
              بيانات المكتب والهوية الرسمية
            </h3>
            <p className="text-xs text-[var(--brand-muted)] mt-0.5">
              تظهر هذه البيانات تلقائياً في القائمة الجانبية وبطاقات العقارات
              والعقود وسندات القبض المطبوعة.
            </p>
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            حفظ إعدادات الهوية
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">اسم المكتب العقاري</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold">الوصف المختصر / الشعار اللفظي</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({...form, tagline: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">السجل التجاري</label>
            <input
              type="text"
              value={form.commercialReg}
              onChange={(e) => setForm({...form, commercialReg: e.target.value})}
              className={`${INPUT_CLASS} font-mono-num`}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">رقم الرخصة العقارية</label>
            <input
              type="text"
              value={form.licenseNumber}
              onChange={(e) => setForm({...form, licenseNumber: e.target.value})}
              className={`${INPUT_CLASS} font-mono-num`}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">الرقم الضريبي</label>
            <input
              type="text"
              value={form.taxNumber}
              onChange={(e) => setForm({...form, taxNumber: e.target.value})}
              className={`${INPUT_CLASS} font-mono-num`}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">الهاتف الرسمي</label>
            <input
              type="text"
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm({...form, phone: e.target.value})}
              className={`${INPUT_CLASS} text-right tabular-nums`}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">البريد الإلكتروني</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">الموقع الإلكتروني</label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm({...form, website: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">المدينة</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({...form, city: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">العملة الافتراضية</label>
            <select
              value={form.defaultCurrency}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultCurrency: e.target.value as CurrencyCode,
                })
              }
              className={INPUT_CLASS}
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                <option key={c} value={c}>
                  {CURRENCY_META[c].label} ({CURRENCY_META[c].symbol})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">اسم الموقّع المعتمد</label>
            <input
              type="text"
              value={form.signatoryName}
              onChange={(e) => setForm({...form, signatoryName: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-xs font-semibold">العنوان الوطني / مقر المكتب</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({...form, address: e.target.value})}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-xs font-semibold">تذييل العقود الرسمية المطبوعة</label>
            <textarea
              rows={2}
              value={form.contractFooterNote}
              onChange={(e) =>
                setForm({...form, contractFooterNote: e.target.value})
              }
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-xs font-semibold">تذييل سندات القبض المطبوعة</label>
            <textarea
              rows={2}
              value={form.receiptFooterNote}
              onChange={(e) =>
                setForm({...form, receiptFooterNote: e.target.value})
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Logo & Digital Stamp */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-4">
          <h3 className="font-display font-bold text-base">الشعار (Logo)</h3>
          <div className="flex items-center gap-4">
            <BrandLogo size="lg" />
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--brand-border)] text-xs font-semibold hover:border-[var(--brand-accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                <span>رفع شعار مخصص</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'logoDataUrl')}
                  className="sr-only"
                />
              </label>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm({...form, logoDataUrl: null});
                    updateSettings({logoDataUrl: null});
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>إزالة</span>
                </button>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs text-[var(--brand-muted)] mb-2">
              أو اختر شعاراً هندسياً افتراضياً:
            </p>
            <div className="flex items-center gap-2">
              {(['arch', 'diamond', 'pillars', 'key'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setForm({...form, logoDataUrl: null, logoPreset: preset});
                    updateSettings({logoDataUrl: null, logoPreset: preset});
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    form.logoPreset === preset && !form.logoDataUrl
                      ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]'
                      : 'border-[var(--brand-border)]'
                  }`}
                >
                  {preset === 'arch'
                    ? 'قوس معماري'
                    : preset === 'diamond'
                      ? 'معين'
                      : preset === 'pillars'
                        ? 'أعمدة'
                        : 'مفتاح'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-4">
          <h3 className="font-display font-bold text-base">
            الختم الرقمي للمكتب (للعقود والسندات)
          </h3>
          <div className="flex items-center gap-5">
            <BrandStamp className="w-24 h-24 shrink-0" />
            <div className="flex flex-col items-start gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--brand-border)] text-xs font-semibold hover:border-[var(--brand-accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                <span>رفع صورة الختم الرسمي</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'stampDataUrl')}
                  className="sr-only"
                />
              </label>
              {form.stampDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm({...form, stampDataUrl: null});
                    updateSettings({stampDataUrl: null});
                  }}
                  className="text-xs text-red-700 hover:underline cursor-pointer"
                >
                  العودة إلى الختم الرقمي المولّد تلقائياً
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live White-Label Color Palette */}
      <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-5">
        <div>
          <h3 className="font-display font-bold text-base">
            نظام الألوان (White-Label CSS Variables)
          </h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5">
            تُطبق التغييرات فوراً على جميع شاشات النظام والمستندات المطبوعة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {LUXURY_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => {
                setForm({...form, palette: preset.palette});
                updateSettings({palette: preset.palette});
              }}
              className="rounded-lg border border-[var(--brand-border)] p-3 text-right hover:border-[var(--brand-accent)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 mb-2">
                <span
                  className="w-5 h-5 rounded-md border border-black/10"
                  style={{backgroundColor: preset.palette.primary}}
                />
                <span
                  className="w-5 h-5 rounded-md border border-black/10"
                  style={{backgroundColor: preset.palette.accent}}
                />
                <span
                  className="w-5 h-5 rounded-md border border-black/10"
                  style={{backgroundColor: preset.palette.canvas}}
                />
              </div>
              <div className="text-xs font-semibold text-[var(--brand-ink)]">
                {preset.name}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3 border-t border-[var(--brand-border-subtle)]">
          {(
            [
              ['primary', 'اللون الأساسي'],
              ['accent', 'اللون المميز'],
              ['canvas', 'خلفية التطبيق'],
              ['surface', 'لون البطاقات'],
              ['ink', 'لون النصوص'],
              ['border', 'لون الحدود'],
            ] as Array<[keyof AgencyPalette, string]>
          ).map(([key, label]) => (
            <label key={key} className="space-y-1.5 text-xs font-semibold">
              <span className="block text-[var(--brand-muted)]">{label}</span>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--brand-border)] p-1.5 bg-[var(--brand-canvas)]">
                <input
                  type="color"
                  value={form.palette[key]}
                  onChange={(e) => {
                    const nextPalette = {...form.palette, [key]: e.target.value};
                    setForm({...form, palette: nextPalette});
                    updateSettings({palette: nextPalette});
                  }}
                  className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono-num text-[11px] text-[var(--brand-ink)]">
                  {form.palette[key]}
                </span>
              </div>
            </label>
          ))}
        </div>
      </section>
    </form>
  );
};
