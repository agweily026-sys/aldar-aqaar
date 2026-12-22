import {
  ClientType,
  ContractStatus,
  ContractType,
  CurrencyCode,
  InstallmentRecord,
  InstallmentStatus,
  PaymentFrequency,
  PaymentMethod,
  PropertyStatus,
  PropertyType,
} from '../types';

export const CURRENCY_META: Record<
  CurrencyCode,
  {label: string; symbol: string; locale: string}
> = {
  EGP: {label: 'جنيه مصري', symbol: 'ج.م', locale: 'en-US'},
  USD: {label: 'دولار أمريكي', symbol: '$', locale: 'en-US'},
  SAR: {label: 'ريال سعودي', symbol: 'ر.س', locale: 'en-US'},
  AED: {label: 'درهم إماراتي', symbol: 'د.إ', locale: 'en-US'},
  QAR: {label: 'ريال قطري', symbol: 'ر.ق', locale: 'en-US'},
  KWD: {label: 'دينار كويتي', symbol: 'د.ك', locale: 'en-US'},
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  for_sale: 'للبيع',
  for_rent: 'للإيجار',
  reserved: 'محجوز',
  sold: 'مباع',
  rented: 'مؤجر',
};

export const PROPERTY_STATUS_TONES: Record<
  PropertyStatus,
  {text: string; bg: string; dot: string}
> = {
  for_sale: {text: '#0f172a', bg: '#f1efe8', dot: '#c5a059'},
  for_rent: {text: '#1e3a5f', bg: '#edf3f8', dot: '#2c5d8a'},
  reserved: {text: '#854d0e', bg: '#fef7e6', dot: '#c27803'},
  sold: {text: '#14532d', bg: '#ecf7f0', dot: '#16794f'},
  rented: {text: '#475569', bg: '#f1f5f9', dot: '#64748b'},
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  villa: 'فيلا فاخرة',
  apartment: 'شقة سكنية',
  penthouse: 'بنتهاوس',
  townhouse: 'تاون هاوس',
  office: 'مكتب تنفيذي',
  chalet: 'شاليه / استراحة',
  land: 'أرض',
  commercial: 'عقار تجاري',
};

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  owner: 'مالك',
  buyer: 'مشتري',
  tenant: 'مستأجر',
};

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  sale: 'عقد بيع',
  lease: 'عقد إيجار',
};

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  draft: 'مسودة',
  active: 'ساري',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export const CONTRACT_STATUS_TONES: Record<
  ContractStatus,
  {text: string; bg: string}
> = {
  draft: {text: '#475569', bg: '#f1f5f9'},
  active: {text: '#14532d', bg: '#ecf7f0'},
  completed: {text: '#1e3a5f', bg: '#edf3f8'},
  cancelled: {text: '#991b1b', bg: '#fef2f2'},
};

export const PAYMENT_FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  monthly: 'شهري',
  quarterly: 'ربع سنوي',
  semi_annual: 'نصف سنوي',
  annual: 'سنوي',
  custom: 'مخصص',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: 'تحويل بنكي',
  cash: 'نقدي',
  cheque: 'شيك مصرفي',
  instapay: 'إنستاباي / تحويل فوري',
  credit_card: 'بطاقة ائتمانية',
};

export const INSTALLMENT_STATUS_LABELS: Record<InstallmentStatus, string> = {
  paid: 'مدفوع',
  partial: 'مدفوع جزئياً',
  pending: 'مستحق قريباً',
  overdue: 'متأخر',
};

export const INSTALLMENT_STATUS_TONES: Record<
  InstallmentStatus,
  {text: string; bg: string}
> = {
  paid: {text: '#14532d', bg: '#ecf7f0'},
  partial: {text: '#854d0e', bg: '#fef7e6'},
  pending: {text: '#334155', bg: '#f1f5f9'},
  overdue: {text: '#991b1b', bg: '#fef2f2'},
};

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'EGP',
): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.EGP;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
  return `${formatted} ${meta.symbol}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDateArabic(dateStr: string): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatDateTimeArabic(dateStr: string): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function computeInstallmentStatus(
  amount: number,
  paidAmount: number,
  dueDate: string,
): InstallmentStatus {
  if (paidAmount >= amount && amount > 0) return 'paid';
  if (paidAmount > 0 && paidAmount < amount) {
    const today = todayIso();
    return dueDate < today ? 'overdue' : 'partial';
  }
  const today = todayIso();
  return dueDate < today ? 'overdue' : 'pending';
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addMonthsIso(dateStr: string, months: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return todayIso();
  d.setMonth(d.getMonth() + months);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildInstallmentSchedule(params: {
  contractId: string;
  totalAmount: number;
  depositAmount: number;
  currency: CurrencyCode;
  startDate: string;
  frequency: PaymentFrequency;
  count: number;
}): InstallmentRecord[] {
  const {
    contractId,
    totalAmount,
    depositAmount,
    currency,
    startDate,
    frequency,
    count,
  } = params;
  const safeCount = Math.max(1, Math.min(60, Math.round(count) || 1));
  const remaining = Math.max(0, totalAmount - Math.max(0, depositAmount));
  const baseAmount = Math.floor(remaining / safeCount);
  const remainder = remaining - baseAmount * safeCount;
  const monthsStep =
    frequency === 'monthly'
      ? 1
      : frequency === 'quarterly'
        ? 3
        : frequency === 'semi_annual'
          ? 6
          : frequency === 'annual'
            ? 12
            : 1;

  const list: InstallmentRecord[] = [];
  if (depositAmount > 0) {
    list.push({
      id: generateId('inst'),
      contractId,
      sequence: 0,
      label: 'دفعة مقدمة / عربون',
      dueDate: startDate,
      amount: depositAmount,
      paidAmount: 0,
      currency,
      status: computeInstallmentStatus(depositAmount, 0, startDate),
      notes: 'دفعة توقيع العقد',
    });
  }

  for (let i = 0; i < safeCount; i++) {
    const dueDate = addMonthsIso(startDate, i * monthsStep);
    const amt = i === safeCount - 1 ? baseAmount + remainder : baseAmount;
    list.push({
      id: generateId('inst'),
      contractId,
      sequence: i + 1,
      label: `القسط رقم ${i + 1}`,
      dueDate,
      amount: amt,
      paidAmount: 0,
      currency,
      status: computeInstallmentStatus(amt, 0, dueDate),
      notes: '',
    });
  }
  return list;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(197, 160, 89, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function darkenHex(hex: string, factor = 0.12): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - factor)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - factor)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
