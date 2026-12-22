import React, {useMemo, useState} from 'react';
import {
  CreditCard,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  INSTALLMENT_STATUS_LABELS,
  INSTALLMENT_STATUS_TONES,
  PAYMENT_METHOD_LABELS,
  formatDateArabic,
  formatMoney,
} from '../../services/formatters';
import {InstallmentRecord, InstallmentStatus, PaymentRecord} from '../../types';

interface PaymentsViewProps {
  onRecordPayment: (preset?: {
    contractId: string;
    installmentId: string;
    amount: number;
  }) => void;
  onPrintReceipt: (payment: PaymentRecord) => void;
}

const FILTER_TABS: Array<{value: 'all' | InstallmentStatus; label: string}> = [
  {value: 'all', label: 'الكل'},
  {value: 'overdue', label: 'متأخرة'},
  {value: 'pending', label: 'مستحقة'},
  {value: 'partial', label: 'مدفوعة جزئياً'},
  {value: 'paid', label: 'مدفوعة بالكامل'},
];

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  onRecordPayment,
  onPrintReceipt,
}) => {
  const {settings} = useAgencySettings();
  const {can} = useAuth();
  const {contracts, clients, installments, payments, regenerateInstallments} =
    useData();
  const [subTab, setSubTab] = useState<'schedule' | 'receipts'>('schedule');
  const [statusFilter, setStatusFilter] = useState<'all' | InstallmentStatus>(
    'all',
  );
  const [contractFilter, setContractFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const summary = useMemo(() => {
    const totalExpected = installments.reduce((s, i) => s + i.amount, 0);
    const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
    const totalOverdue = installments
      .filter((i) => i.status === 'overdue')
      .reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
    const totalPending = installments
      .filter((i) => i.status === 'pending' || i.status === 'partial')
      .reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
    return {totalExpected, totalCollected, totalOverdue, totalPending};
  }, [installments, payments]);

  const filteredInstallments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return installments
      .filter((i) => {
        if (statusFilter !== 'all' && i.status !== statusFilter) return false;
        if (contractFilter !== 'all' && i.contractId !== contractFilter)
          return false;
        if (!q) return true;
        const ct = contracts.find((c) => c.id === i.contractId);
        const cl = ct ? clients.find((c) => c.id === ct.clientId) : null;
        return (
          i.label.toLowerCase().includes(q) ||
          ct?.number.toLowerCase().includes(q) ||
          cl?.name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [installments, contracts, clients, statusFilter, contractFilter, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (contractFilter !== 'all' && p.contractId !== contractFilter)
        return false;
      if (!q) return true;
      const cl = clients.find((c) => c.id === p.clientId);
      const ct = contracts.find((c) => c.id === p.contractId);
      return (
        p.receiptNumber.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        cl?.name.toLowerCase().includes(q) ||
        ct?.number.toLowerCase().includes(q)
      );
    });
  }, [payments, contracts, clients, contractFilter, search]);

  const getContractNumber = (id: string) =>
    contracts.find((c) => c.id === id)?.number ?? '—';
  const getClientName = (contractId: string) => {
    const ct = contracts.find((c) => c.id === contractId);
    return ct ? clients.find((c) => c.id === ct.clientId)?.name ?? '—' : '—';
  };

  return (
    <div className="space-y-6">
      {/* Financial KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <div className="text-xs text-[var(--brand-muted)]">إجمالي المجدول</div>
          <div className="font-display font-bold text-xl mt-1.5 tabular-nums">
            {formatMoney(summary.totalExpected, settings.defaultCurrency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <div className="text-xs text-[var(--brand-muted)]">إجمالي المحصّل</div>
          <div className="font-display font-bold text-xl mt-1.5 text-emerald-800 tabular-nums">
            {formatMoney(summary.totalCollected, settings.defaultCurrency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <div className="text-xs text-[var(--brand-muted)]">أقساط مستقبلية</div>
          <div className="font-display font-bold text-xl mt-1.5 tabular-nums">
            {formatMoney(summary.totalPending, settings.defaultCurrency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <div className="text-xs text-[var(--brand-muted)]">متأخرات واجبة التحصيل</div>
          <div className="font-display font-bold text-xl mt-1.5 text-red-800 tabular-nums">
            {formatMoney(summary.totalOverdue, settings.defaultCurrency)}
          </div>
        </div>
      </div>

      {/* Sub-navigation & Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--brand-surface-muted)] border border-[var(--brand-border-subtle)]">
            <button
              type="button"
              onClick={() => setSubTab('schedule')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                subTab === 'schedule'
                  ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                  : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
              }`}
            >
              جدول الأقساط ({installments.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('receipts')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                subTab === 'receipts'
                  ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                  : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
              }`}
            >
              سندات القبض ({payments.length})
            </button>
          </div>

          <select
            value={contractFilter}
            onChange={(e) => setContractFilter(e.target.value)}
            className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-xs font-semibold text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none"
          >
            <option value="all">جميع العقود</option>
            {contracts.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.number}
              </option>
            ))}
          </select>

          {contractFilter !== 'all' && can('payments.create') && (
            <button
              type="button"
              onClick={() => regenerateInstallments(contractFilter)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>توليد جدول الأقساط</span>
            </button>
          )}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-[var(--brand-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالعقد، العميل، أو رقم السند..."
            className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] pr-9 pl-3 py-2 text-sm focus:border-[var(--brand-accent)] focus:outline-none"
          />
        </div>
      </div>

      {subTab === 'schedule' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {FILTER_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setStatusFilter(t.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === t.value
                    ? 'text-white'
                    : 'text-[var(--brand-muted)] hover:bg-[var(--brand-surface-muted)]'
                }`}
                style={
                  statusFilter === t.value
                    ? {backgroundColor: 'var(--brand-primary)'}
                    : undefined
                }
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
            {filteredInstallments.length === 0 ? (
              <div className="p-12 text-center text-sm text-[var(--brand-muted)]">
                لا توجد أقساط مطابقة للفلتر المحدد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-xs text-[var(--brand-muted)]">
                      <th className="py-3.5 px-5 text-right font-semibold">القسط</th>
                      <th className="py-3.5 px-4 text-right font-semibold">العقد / العميل</th>
                      <th className="py-3.5 px-4 text-right font-semibold">الاستحقاق</th>
                      <th className="py-3.5 px-4 text-left font-semibold">المبلغ</th>
                      <th className="py-3.5 px-4 text-left font-semibold">المدفوع</th>
                      <th className="py-3.5 px-4 text-right font-semibold">الحالة</th>
                      <th className="py-3.5 px-5 text-center font-semibold">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--brand-border-subtle)]">
                    {filteredInstallments.map((inst: InstallmentRecord) => {
                      const remaining = Math.max(0, inst.amount - inst.paidAmount);
                      const tone = INSTALLMENT_STATUS_TONES[inst.status];
                      return (
                        <tr
                          key={inst.id}
                          className="hover:bg-[var(--brand-canvas)]/55 transition-colors"
                        >
                          <td className="py-3.5 px-5 font-semibold text-[var(--brand-ink)]">
                            {inst.label}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-mono-num text-xs font-semibold">
                              {getContractNumber(inst.contractId)}
                            </div>
                            <div className="text-xs text-[var(--brand-muted)]">
                              {getClientName(inst.contractId)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                            {formatDateArabic(inst.dueDate)}
                          </td>
                          <td className="py-3.5 px-4 text-left tabular-nums font-medium whitespace-nowrap">
                            {formatMoney(inst.amount, inst.currency)}
                          </td>
                          <td className="py-3.5 px-4 text-left tabular-nums text-[var(--brand-muted)] whitespace-nowrap">
                            {formatMoney(inst.paidAmount, inst.currency)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className="text-xs font-semibold"
                              style={{color: tone.text}}
                            >
                              {INSTALLMENT_STATUS_LABELS[inst.status]}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-center">
                            {remaining > 0 && can('payments.create') ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onRecordPayment({
                                    contractId: inst.contractId,
                                    installmentId: inst.id,
                                    amount: remaining,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] cursor-pointer whitespace-nowrap"
                              >
                                <CreditCard className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                                <span>تحصيل</span>
                              </button>
                            ) : (
                              <span className="text-xs text-[var(--brand-muted)]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
          {filteredPayments.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--brand-muted)]">
              لا توجد سندات قبض مسجلة بعد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-xs text-[var(--brand-muted)]">
                    <th className="py-3.5 px-5 text-right font-semibold">رقم السند</th>
                    <th className="py-3.5 px-4 text-right font-semibold">العقد / العميل</th>
                    <th className="py-3.5 px-4 text-right font-semibold">التاريخ</th>
                    <th className="py-3.5 px-4 text-right font-semibold">طريقة الدفع</th>
                    <th className="py-3.5 px-4 text-left font-semibold">المبلغ</th>
                    <th className="py-3.5 px-5 text-center font-semibold">سند القبض</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--brand-border-subtle)]">
                  {filteredPayments.map((pay) => {
                    const client = clients.find((c) => c.id === pay.clientId);
                    return (
                      <tr
                        key={pay.id}
                        className="hover:bg-[var(--brand-canvas)]/55 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono-num font-bold">
                          {pay.receiptNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-mono-num text-xs font-semibold">
                            {getContractNumber(pay.contractId)}
                          </div>
                          <div className="text-xs text-[var(--brand-muted)]">
                            {client?.name ?? '—'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                          {formatDateArabic(pay.date)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[var(--brand-muted)] whitespace-nowrap">
                          {PAYMENT_METHOD_LABELS[pay.method]}
                          {pay.reference ? ` · ${pay.reference}` : ''}
                        </td>
                        <td className="py-3.5 px-4 text-left font-bold tabular-nums text-emerald-800 whitespace-nowrap">
                          {formatMoney(pay.amount, pay.currency)}
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button
                            type="button"
                            onClick={() => onPrintReceipt(pay)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--brand-border)] text-xs font-semibold hover:border-[var(--brand-accent)] cursor-pointer whitespace-nowrap"
                          >
                            <Printer className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                            <span>طباعة السند</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
