import React, {useMemo, useState} from 'react';
import {
  Copy,
  Edit3,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_TONES,
  CONTRACT_TYPE_LABELS,
  PAYMENT_FREQUENCY_LABELS,
  formatDateArabic,
  formatMoney,
} from '../../services/formatters';
import {ContractRecord, ContractStatus, ContractType} from '../../types';

interface ContractsViewProps {
  onEdit: (contract: ContractRecord) => void;
  onDuplicate: (source: ContractRecord) => void;
  onPrint: (contract: ContractRecord) => void;
}

const STATUS_TABS: Array<{value: 'all' | ContractStatus; label: string}> = [
  {value: 'all', label: 'الكل'},
  {value: 'active', label: 'سارية'},
  {value: 'draft', label: 'مسودات'},
  {value: 'completed', label: 'مكتملة'},
  {value: 'cancelled', label: 'ملغية'},
];

export const ContractsView: React.FC<ContractsViewProps> = ({
  onEdit,
  onDuplicate,
  onPrint,
}) => {
  const {can} = useAuth();
  const {contracts, properties, clients, installments, deleteContract} =
    useData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContractStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ContractType>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((ct) => {
      if (statusFilter !== 'all' && ct.status !== statusFilter) return false;
      if (typeFilter !== 'all' && ct.type !== typeFilter) return false;
      if (!q) return true;
      const prop = properties.find((p) => p.id === ct.propertyId);
      const cl = clients.find((c) => c.id === ct.clientId);
      return (
        ct.number.toLowerCase().includes(q) ||
        prop?.title.toLowerCase().includes(q) ||
        cl?.name.toLowerCase().includes(q)
      );
    });
  }, [contracts, properties, clients, search, statusFilter, typeFilter]);

  const getProperty = (id: string) => properties.find((p) => p.id === id);
  const getClient = (id: string) => clients.find((c) => c.id === id);
  const getParentNumber = (id: string | null) =>
    id ? contracts.find((c) => c.id === id)?.number ?? null : null;

  const getPaidRatio = (contractId: string, total: number) => {
    const paid = installments
      .filter((i) => i.contractId === contractId)
      .reduce((s, i) => s + i.paidAmount, 0);
    return {paid, pct: total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0};
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--brand-surface-muted)] border border-[var(--brand-border-subtle)] overflow-x-auto">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.value
                    ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                    : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ContractType)}
            className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-xs font-semibold text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none"
            aria-label="تصفية حسب نوع العقد"
          >
            <option value="all">جميع الأنواع</option>
            <option value="sale">عقود البيع</option>
            <option value="lease">عقود الإيجار</option>
          </select>
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-[var(--brand-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث برقم العقد، العقار، أو العميل..."
            className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] pr-9 pl-3 py-2 text-sm focus:border-[var(--brand-accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Contracts Table */}
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--brand-muted)]">
            لا توجد عقود مطابقة للفلاتر الحالية.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-xs text-[var(--brand-muted)]">
                  <th className="py-3.5 px-5 text-right font-semibold">رقم العقد والنوع</th>
                  <th className="py-3.5 px-4 text-right font-semibold">العقار والعميل</th>
                  <th className="py-3.5 px-4 text-right font-semibold">المدة / الجدولة</th>
                  <th className="py-3.5 px-4 text-left font-semibold">القيمة والتحصيل</th>
                  <th className="py-3.5 px-4 text-right font-semibold">الحالة</th>
                  <th className="py-3.5 px-5 text-center font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-border-subtle)]">
                {filtered.map((ct) => {
                  const prop = getProperty(ct.propertyId);
                  const cl = getClient(ct.clientId);
                  const parentNum = getParentNumber(ct.parentContractId);
                  const tone = CONTRACT_STATUS_TONES[ct.status];
                  const progress = getPaidRatio(ct.id, ct.totalAmount);

                  return (
                    <React.Fragment key={ct.id}>
                      <tr className="hover:bg-[var(--brand-canvas)]/55 transition-colors">
                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="font-mono-num font-bold text-[var(--brand-ink)]">
                            {ct.number}
                          </div>
                          <div className="text-xs text-[var(--brand-muted)] mt-0.5">
                            {CONTRACT_TYPE_LABELS[ct.type]}
                            {parentNum && (
                              <span className="mr-1.5 text-[var(--brand-accent)] font-medium">
                                · منسوخ من {parentNum}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-[var(--brand-ink)] line-clamp-1">
                            {prop?.title ?? 'عقار محذوف'}
                          </div>
                          <div className="text-xs text-[var(--brand-muted)] mt-0.5">
                            {cl?.name ?? 'عميل محذوف'}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs text-[var(--brand-muted)] whitespace-nowrap tabular-nums">
                          <div>
                            {formatDateArabic(ct.startDate)} —{' '}
                            {formatDateArabic(ct.endDate)}
                          </div>
                          <div className="mt-0.5">
                            {PAYMENT_FREQUENCY_LABELS[ct.paymentFrequency]} ·{' '}
                            {ct.installmentCount} دفعات
                          </div>
                        </td>
                        <td className="py-4 px-4 text-left whitespace-nowrap">
                          <div className="font-bold text-[var(--brand-ink)] tabular-nums">
                            {formatMoney(ct.totalAmount, ct.currency)}
                          </div>
                          <div className="text-[11px] text-[var(--brand-muted)] tabular-nums mt-0.5">
                            محصّل {progress.pct}% ({formatMoney(progress.paid, ct.currency)})
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className="text-xs font-semibold"
                            style={{color: tone.text}}
                          >
                            {CONTRACT_STATUS_LABELS[ct.status]}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-center gap-1.5">
                            {can('contracts.duplicate') && (
                              <button
                                type="button"
                                onClick={() => onDuplicate(ct)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] transition-colors whitespace-nowrap cursor-pointer"
                                title="نسخ العقد إلى مسودة جديدة مع تتبع الأصل"
                              >
                                <Copy className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                                <span>نسخ العقد</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onPrint(ct)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] cursor-pointer"
                              title="طباعة العقد الرسمي"
                              aria-label="طباعة العقد"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            {can('contracts.edit') && (
                              <button
                                type="button"
                                onClick={() => onEdit(ct)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] cursor-pointer"
                                title="تعديل"
                                aria-label="تعديل العقد"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            {can('contracts.delete') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteId(
                                    confirmDeleteId === ct.id ? null : ct.id,
                                  )
                                }
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                                title="حذف"
                                aria-label="حذف العقد"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {confirmDeleteId === ct.id && (
                        <tr className="bg-red-50/70">
                          <td colSpan={6} className="py-3 px-5">
                            <div className="flex items-center justify-between gap-4 text-xs">
                              <span className="font-semibold text-red-800">
                                سيؤدي حذف العقد {ct.number} إلى حذف جدول الأقساط
                                وسندات القبض المرتبطة به. هل أنت متأكد؟
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-3 py-1 rounded border border-[var(--brand-border)] bg-white text-[var(--brand-ink)] cursor-pointer"
                                >
                                  إلغاء
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteContract(ct.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                                >
                                  تأكيد الحذف
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
