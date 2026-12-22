import React, {useEffect, useMemo, useState} from 'react';
import {useData} from '../../context/DataContext';
import {
  PAYMENT_METHOD_LABELS,
  formatMoney,
  todayIso,
} from '../../services/formatters';
import {PaymentMethod, PaymentRecord} from '../../types';
import {Modal} from '../common/Modal';

interface RecordPaymentModalProps {
  open: boolean;
  onClose: () => void;
  preset?: {contractId: string; installmentId: string; amount: number} | null;
  onCreatedReceipt: (payment: PaymentRecord) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none';

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  open,
  onClose,
  preset,
  onCreatedReceipt,
}) => {
  const {contracts, installments, clients, recordPayment} = useData();
  const [contractId, setContractId] = useState('');
  const [installmentId, setInstallmentId] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState(todayIso());
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (preset) {
      setContractId(preset.contractId);
      setInstallmentId(preset.installmentId);
      setAmount(preset.amount);
    } else {
      const firstCt = contracts[0]?.id ?? '';
      setContractId(firstCt);
      setInstallmentId('');
      setAmount(0);
    }
    setDate(todayIso());
    setMethod('bank_transfer');
    setReference('');
    setNotes('');
  }, [open, preset, contracts]);

  const contractInstallments = useMemo(
    () =>
      installments
        .filter((i) => i.contractId === contractId && i.status !== 'paid')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [installments, contractId],
  );

  const selectedContract = contracts.find((c) => c.id === contractId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractId || amount <= 0) return;
    const receipt = recordPayment({
      contractId,
      installmentId: installmentId || null,
      amount: Number(amount),
      date,
      method,
      reference: reference.trim(),
      notes: notes.trim(),
    });
    onClose();
    if (receipt) onCreatedReceipt(receipt);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="تسجيل دفعة وإصدار سند قبض"
      subtitle="يتم تحديث حالة القسط (مدفوع جزئياً / مدفوع) تلقائياً"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--brand-border)] text-sm font-medium text-[var(--brand-ink)] cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            form="payment-form"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            تأكيد التحصيل وإصدار السند
          </button>
        </>
      }
    >
      <form id="payment-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--brand-ink)]">
            العقد *
          </label>
          <select
            required
            value={contractId}
            onChange={(e) => {
              setContractId(e.target.value);
              setInstallmentId('');
            }}
            className={INPUT_CLASS}
          >
            <option value="">اختر العقد...</option>
            {contracts.map((ct) => {
              const cl = clients.find((c) => c.id === ct.clientId);
              return (
                <option key={ct.id} value={ct.id}>
                  {ct.number} — {cl?.name ?? ''}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--brand-ink)]">
            القسط المستهدف (اتركه تلقائياً لتوزيع الدفعة على الأقدم)
          </label>
          <select
            value={installmentId}
            onChange={(e) => {
              const id = e.target.value;
              setInstallmentId(id);
              const inst = contractInstallments.find((i) => i.id === id);
              if (inst) {
                setAmount(Math.max(0, inst.amount - inst.paidAmount));
              }
            }}
            className={INPUT_CLASS}
          >
            <option value="">توزيع تلقائي على الأقساط الأقدم</option>
            {contractInstallments.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.label} — المتبقي{' '}
                {formatMoney(inst.amount - inst.paidAmount, inst.currency)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المبلغ المستلم ({selectedContract?.currency ?? 'EGP'}) *
            </label>
            <input
              type="number"
              min={1}
              required
              value={amount || ''}
              onChange={(e) => setAmount(Number(e.target.value))}
              className={`${INPUT_CLASS} tabular-nums font-semibold`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              تاريخ التحصيل
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              طريقة الدفع
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className={INPUT_CLASS}
            >
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((k) => (
                <option key={k} value={k}>
                  {PAYMENT_METHOD_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              رقم المرجع / الحوالة / الشيك
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="مثال: TRF-9981402"
              className={`${INPUT_CLASS} font-mono-num`}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--brand-ink)]">
            بيان السند وملاحظات المحاسب
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </form>
    </Modal>
  );
};
