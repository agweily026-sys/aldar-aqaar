import React from 'react';
import {Printer} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  PAYMENT_METHOD_LABELS,
  formatDateArabic,
  formatMoney,
} from '../../services/formatters';
import {PaymentRecord} from '../../types';
import {BrandLogo} from '../common/BrandLogo';
import {BrandStamp} from '../common/BrandStamp';
import {Modal} from '../common/Modal';

interface ReceiptPrintModalProps {
  open: boolean;
  onClose: () => void;
  payment: PaymentRecord | null;
}

export const ReceiptPrintModal: React.FC<ReceiptPrintModalProps> = ({
  open,
  onClose,
  payment,
}) => {
  const {settings} = useAgencySettings();
  const {operators} = useAuth();
  const {contracts, clients, properties, installments} = useData();

  if (!payment) return null;

  const contract = contracts.find((c) => c.id === payment.contractId);
  const client = clients.find((c) => c.id === payment.clientId);
  const property = contract
    ? properties.find((p) => p.id === contract.propertyId)
    : null;
  const installment = payment.installmentId
    ? installments.find((i) => i.id === payment.installmentId)
    : null;
  const receiver = operators.find((o) => o.id === payment.receivedByOperatorId);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="print"
      isPrintable
      title={`سند قبض رسمي — ${payment.receiptNumber}`}
      subtitle="جاهز للطباعة بهوية المكتب الرسمية والختم المعتمد"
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
            <span>طباعة سند القبض</span>
          </button>
        </>
      }
    >
      <div className="border border-[var(--brand-border)] rounded-xl p-6 sm:p-8 space-y-6 bg-white">
        {/* Brand Header */}
        <div
          className="flex items-start justify-between gap-4 pb-5 border-b-2"
          style={{borderColor: 'var(--brand-accent)'}}
        >
          <div className="flex items-center gap-3.5">
            <BrandLogo size="lg" />
            <div>
              <h2 className="font-display font-bold text-xl text-[var(--brand-ink)]">
                {settings.name}
              </h2>
              <p className="text-xs text-[var(--brand-muted)]">
                {settings.address}، {settings.city}
              </p>
              <p className="text-[11px] font-mono-num text-[var(--brand-muted)] mt-0.5">
                س.ت: {settings.commercialReg} · الرقم الضريبي: {settings.taxNumber}
              </p>
            </div>
          </div>

          <div className="text-left">
            <div
              className="font-display font-bold text-lg"
              style={{color: 'var(--brand-primary)'}}
            >
              سند قبض مالي
            </div>
            <div className="font-mono-num text-sm font-bold mt-0.5" style={{color: 'var(--brand-accent)'}}>
              {payment.receiptNumber}
            </div>
            <div className="text-xs text-[var(--brand-muted)] tabular-nums mt-0.5">
              التاريخ: {formatDateArabic(payment.date)}
            </div>
          </div>
        </div>

        {/* Highlight Amount */}
        <div className="rounded-lg bg-[var(--brand-canvas)] border border-[var(--brand-border-subtle)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--brand-muted)]">استلمنا من السادة /</div>
            <div className="font-display font-bold text-lg text-[var(--brand-ink)] mt-0.5">
              {client?.name ?? '—'}
            </div>
          </div>
          <div className="text-right sm:text-left">
            <div className="text-xs text-[var(--brand-muted)]">مبلغ وقدره</div>
            <div className="font-display font-bold text-2xl text-[var(--brand-ink)] tabular-nums mt-0.5">
              {formatMoney(payment.amount, payment.currency)}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
          <div className="border-b border-[var(--brand-border-subtle)] pb-2.5">
            <span className="text-xs text-[var(--brand-muted)] block">وذلك مقابل</span>
            <span className="font-semibold">
              {installment ? installment.label : 'دفعة من قيمة العقد'}{' '}
              {contract ? `— عقد رقم ${contract.number}` : ''}
            </span>
          </div>
          <div className="border-b border-[var(--brand-border-subtle)] pb-2.5">
            <span className="text-xs text-[var(--brand-muted)] block">العقار المرتبط</span>
            <span className="font-semibold">{property?.title ?? '—'}</span>
          </div>
          <div className="border-b border-[var(--brand-border-subtle)] pb-2.5">
            <span className="text-xs text-[var(--brand-muted)] block">طريقة الدفع</span>
            <span className="font-semibold">
              {PAYMENT_METHOD_LABELS[payment.method]}
            </span>
          </div>
          <div className="border-b border-[var(--brand-border-subtle)] pb-2.5">
            <span className="text-xs text-[var(--brand-muted)] block">رقم المرجع / الحوالة</span>
            <span className="font-mono-num font-semibold">
              {payment.reference || '—'}
            </span>
          </div>
        </div>

        {payment.notes && (
          <div className="text-xs text-[var(--brand-ink)]/85 bg-[var(--brand-canvas)]/60 rounded-lg p-3.5 border border-[var(--brand-border-subtle)]">
            <strong className="ml-1">ملاحظات:</strong>
            {payment.notes}
          </div>
        )}

        {/* Signature & Stamp */}
        <div className="pt-6 border-t border-[var(--brand-border)] grid grid-cols-3 gap-6 items-end">
          <div className="text-center">
            <div className="text-xs font-bold mb-8">توقيع المستلم (المكتب)</div>
            <div className="border-t border-[var(--brand-border)] pt-1.5 text-xs text-[var(--brand-muted)]">
              {receiver?.name ?? settings.signatoryName}
            </div>
          </div>
          <div className="flex justify-center">
            <BrandStamp />
          </div>
          <div className="text-center">
            <div className="text-xs font-bold mb-8">توقيع الدافع / المودع</div>
            <div className="border-t border-[var(--brand-border)] pt-1.5 text-xs text-[var(--brand-muted)]">
              {client?.name ?? '—'}
            </div>
          </div>
        </div>

        <p className="text-[10px] text-[var(--brand-muted)] text-center pt-3 border-t border-[var(--brand-border-subtle)]">
          {settings.receiptFooterNote}
        </p>
      </div>
    </Modal>
  );
};
