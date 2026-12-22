import React from 'react';
import {Printer} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useData} from '../../context/DataContext';
import {
  CONTRACT_TYPE_LABELS,
  PAYMENT_FREQUENCY_LABELS,
  PROPERTY_TYPE_LABELS,
  formatDateArabic,
  formatMoney,
  formatNumber,
} from '../../services/formatters';
import {ContractRecord} from '../../types';
import {BrandLogo} from '../common/BrandLogo';
import {BrandStamp} from '../common/BrandStamp';
import {DynamicFieldValue} from '../common/DynamicFieldValue';
import {Modal} from '../common/Modal';

interface ContractPrintModalProps {
  open: boolean;
  onClose: () => void;
  contract: ContractRecord | null;
}

export const ContractPrintModal: React.FC<ContractPrintModalProps> = ({
  open,
  onClose,
  contract,
}) => {
  const {settings, fieldSchemas} = useAgencySettings();
  const {properties, clients, installments, contracts} = useData();

  if (!contract) return null;

  const property = properties.find((p) => p.id === contract.propertyId);
  const client = clients.find((c) => c.id === contract.clientId);
  const owner = clients.find((c) => c.id === contract.ownerClientId);
  const parentContract = contract.parentContractId
    ? contracts.find((c) => c.id === contract.parentContractId)
    : null;
  const contractInstallments = installments
    .filter((i) => i.contractId === contract.id)
    .sort((a, b) => a.sequence - b.sequence);
  const customFields = fieldSchemas.contract
    .filter((f) => !f.builtIn && f.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="print"
      isPrintable
      title={`طباعة العقد الرسمي — ${contract.number}`}
      subtitle="نسخة رسمية مهيأة للطباعة بحجم A4 مع الشعار والختم الرقمي"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--brand-border)] text-sm font-medium text-[var(--brand-ink)] cursor-pointer"
          >
            إغلاق
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            <Printer className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>طباعة العقد / PDF</span>
          </button>
        </>
      }
    >
      <div className="space-y-6 text-sm text-[var(--brand-ink)] leading-7">
        {/* Letterhead */}
        <div
          className="flex items-start justify-between gap-4 pb-5 border-b-2"
          style={{borderColor: 'var(--brand-accent)'}}
        >
          <div className="flex items-center gap-3.5">
            <BrandLogo size="lg" />
            <div>
              <h2 className="font-display font-bold text-xl">
                {settings.name}
              </h2>
              <p className="text-xs text-[var(--brand-muted)]">{settings.tagline}</p>
              <p className="text-[11px] font-mono-num text-[var(--brand-muted)] mt-1">
                س.ت: {settings.commercialReg} · رخصة وسيط: {settings.licenseNumber}
              </p>
            </div>
          </div>
          <div className="text-left text-xs text-[var(--brand-muted)] space-y-0.5">
            <div className="font-display font-bold text-sm text-[var(--brand-ink)]">
              {CONTRACT_TYPE_LABELS[contract.type]}
            </div>
            <div className="font-mono-num">رقم العقد: {contract.number}</div>
            {parentContract && (
              <div className="font-mono-num text-[11px]">
                مرجع الأصل: {parentContract.number}
              </div>
            )}
            <div className="tabular-nums">
              تاريخ البدء: {formatDateArabic(contract.startDate)}
            </div>
          </div>
        </div>

        {/* Parties */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
          <div className="p-4 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-canvas)]/60">
            <div className="text-xs font-bold mb-1" style={{color: 'var(--brand-accent)'}}>
              الطرف الأول (المالك / المؤجر / البائع)
            </div>
            <div className="font-bold">{owner?.name ?? settings.name}</div>
            <div className="text-xs text-[var(--brand-muted)] mt-1">
              الهوية / السجل: {owner?.nationalId ?? settings.commercialReg}
            </div>
            <div className="text-xs text-[var(--brand-muted)]" dir="ltr">
              {owner?.phone ?? settings.phone}
            </div>
          </div>

          <div className="p-4 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-canvas)]/60">
            <div className="text-xs font-bold mb-1" style={{color: 'var(--brand-accent)'}}>
              الطرف الثاني ({contract.type === 'sale' ? 'المشتري' : 'المستأجر'})
            </div>
            <div className="font-bold">{client?.name ?? '—'}</div>
            <div className="text-xs text-[var(--brand-muted)] mt-1">
              الهوية / السجل: {client?.nationalId ?? '—'}
            </div>
            <div className="text-xs text-[var(--brand-muted)]" dir="ltr">
              {client?.phone ?? '—'}
            </div>
          </div>
        </div>

        {/* Property & Financial Summary */}
        <div className="rounded-lg border border-[var(--brand-border)] p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 print-avoid-break">
          <div className="col-span-2">
            <div className="text-xs text-[var(--brand-muted)]">العقار محل العقد</div>
            <div className="font-bold mt-0.5">{property?.title ?? '—'}</div>
            <div className="text-xs text-[var(--brand-muted)]">
              {property
                ? `${PROPERTY_TYPE_LABELS[property.type]} · ${property.district} · ${formatNumber(property.areaSqm)} م²`
                : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--brand-muted)]">القيمة الإجمالية</div>
            <div className="font-bold text-base tabular-nums mt-0.5">
              {formatMoney(contract.totalAmount, contract.currency)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--brand-muted)]">المدة والسداد</div>
            <div className="font-semibold text-xs tabular-nums mt-1">
              {formatDateArabic(contract.startDate)} —{' '}
              {formatDateArabic(contract.endDate)}
            </div>
            <div className="text-xs text-[var(--brand-muted)]">
              {PAYMENT_FREQUENCY_LABELS[contract.paymentFrequency]}
            </div>
          </div>
        </div>

        {/* Dynamic Custom Fields */}
        {customFields.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-3 border-y border-[var(--brand-border-subtle)] print-avoid-break">
            {customFields.map((field) => (
              <div key={field.id}>
                <div className="text-xs text-[var(--brand-muted)]">{field.label}</div>
                <div className="font-semibold text-xs mt-0.5">
                  <DynamicFieldValue
                    field={field}
                    value={contract.customFields[field.key]}
                    currency={contract.currency}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Legal Clauses */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-base">الشروط والأحكام التعاقدية</h3>
          {contract.clauses.map((cls) => (
            <div key={cls.id} className="print-avoid-break">
              <div className="font-bold text-xs text-[var(--brand-ink)]">{cls.title}</div>
              <p className="text-xs text-[var(--brand-ink)]/85 leading-6 mt-0.5">
                {cls.body}
              </p>
            </div>
          ))}
        </div>

        {/* Installment Schedule */}
        {contractInstallments.length > 0 && (
          <div className="print-avoid-break">
            <h3 className="font-display font-bold text-base mb-2">
              جدول الدفعات والأقساط الملحق بالعقد
            </h3>
            <table className="w-full text-xs border border-[var(--brand-border)] rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-[var(--brand-canvas)] border-b border-[var(--brand-border)]">
                  <th className="py-2 px-3 text-right font-bold">البيان</th>
                  <th className="py-2 px-3 text-right font-bold">تاريخ الاستحقاق</th>
                  <th className="py-2 px-3 text-left font-bold">المبلغ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-border-subtle)]">
                {contractInstallments.map((inst) => (
                  <tr key={inst.id}>
                    <td className="py-2 px-3">{inst.label}</td>
                    <td className="py-2 px-3 tabular-nums">
                      {formatDateArabic(inst.dueDate)}
                    </td>
                    <td className="py-2 px-3 text-left font-semibold tabular-nums">
                      {formatMoney(inst.amount, inst.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signatures & Dynamic Stamp */}
        <div className="pt-6 border-t border-[var(--brand-border)] grid grid-cols-3 gap-6 items-end print-avoid-break">
          <div className="text-center">
            <div className="text-xs font-bold mb-10">توقيع الطرف الأول</div>
            <div className="border-t border-[var(--brand-border)] pt-1.5 text-[11px] text-[var(--brand-muted)]">
              {owner?.name ?? settings.signatoryName}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center">
            <BrandStamp />
          </div>

          <div className="text-center">
            <div className="text-xs font-bold mb-10">توقيع الطرف الثاني</div>
            <div className="border-t border-[var(--brand-border)] pt-1.5 text-[11px] text-[var(--brand-muted)]">
              {client?.name ?? '—'}
            </div>
          </div>
        </div>

        <p className="text-[10px] text-[var(--brand-muted)] text-center pt-3 border-t border-[var(--brand-border-subtle)]">
          {settings.contractFooterNote}
        </p>
      </div>
    </Modal>
  );
};
