import React, {useEffect, useMemo, useState} from 'react';
import {Plus, Trash2} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  CURRENCY_META,
  PAYMENT_FREQUENCY_LABELS,
  addMonthsIso,
  generateId,
  todayIso,
} from '../../services/formatters';
import {
  ContractClause,
  ContractRecord,
  ContractStatus,
  ContractType,
  CurrencyCode,
  CustomFieldValues,
  PaymentFrequency,
} from '../../types';
import {DynamicFieldInput} from '../common/DynamicFieldInput';
import {Modal} from '../common/Modal';

interface ContractFormModalProps {
  open: boolean;
  onClose: () => void;
  editing: ContractRecord | null;
  duplicatingFrom: ContractRecord | null;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none';

const DEFAULT_CLAUSES: ContractClause[] = [
  {
    id: 'def-1',
    title: 'البند الأول: محل العقد والتسليم',
    body: 'يلتزم الطرف الأول بتسليم العقار الموضح بياناته أعلاه بحالته المعاينة خالياً من أي عوائق نظامية أو مالية.',
  },
  {
    id: 'def-2',
    title: 'البند الثاني: السداد والالتزامات المالية',
    body: 'يُسدد المبلغ الإجمالي وفق جدول الدفعات المرفق، ويُعد الإيصال الرسمي الصادر عن المكتب سنداً معتمداً للسداد.',
  },
];

export const ContractFormModal: React.FC<ContractFormModalProps> = ({
  open,
  onClose,
  editing,
  duplicatingFrom,
}) => {
  const {settings, fieldSchemas} = useAgencySettings();
  const {operators, activeOperator} = useAuth();
  const {properties, clients, contracts, saveContract} = useData();

  const [number, setNumber] = useState('');
  const [type, setType] = useState<ContractType>('lease');
  const [status, setStatus] = useState<ContractStatus>('active');
  const [propertyId, setPropertyId] = useState('');
  const [clientId, setClientId] = useState('');
  const [ownerClientId, setOwnerClientId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState(addMonthsIso(todayIso(), 12));
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [paymentFrequency, setPaymentFrequency] =
    useState<PaymentFrequency>('quarterly');
  const [installmentCount, setInstallmentCount] = useState<number>(4);
  const [clauses, setClauses] = useState<ContractClause[]>(DEFAULT_CLAUSES);
  const [notes, setNotes] = useState('');
  const [customFields, setCustomFields] = useState<CustomFieldValues>({});
  const [generateSchedule, setGenerateSchedule] = useState(true);

  useEffect(() => {
    if (!open) return;
    const nextSeq = String(contracts.length + 1).padStart(3, '0');
    const generatedNum = `CT-${new Date().getFullYear()}-${nextSeq}`;

    if (duplicatingFrom) {
      // One-click duplicate into a new draft contract linked to parentContractId
      setNumber(`${generatedNum}-COPY`);
      setType(duplicatingFrom.type);
      setStatus('draft');
      setPropertyId(duplicatingFrom.propertyId);
      setClientId(duplicatingFrom.clientId);
      setOwnerClientId(duplicatingFrom.ownerClientId ?? '');
      setAgentId(duplicatingFrom.agentId ?? activeOperator.id);
      setStartDate(todayIso());
      setEndDate(addMonthsIso(todayIso(), 12));
      setTotalAmount(duplicatingFrom.totalAmount);
      setDepositAmount(duplicatingFrom.depositAmount);
      setCurrency(duplicatingFrom.currency);
      setPaymentFrequency(duplicatingFrom.paymentFrequency);
      setInstallmentCount(duplicatingFrom.installmentCount);
      setClauses(
        duplicatingFrom.clauses.map((c) => ({...c, id: generateId('cls')})),
      );
      setNotes(
        `نسخة مطابقة من العقد ${duplicatingFrom.number}. ${duplicatingFrom.notes}`.trim(),
      );
      setCustomFields({...duplicatingFrom.customFields});
      setGenerateSchedule(true);
    } else if (editing) {
      setNumber(editing.number);
      setType(editing.type);
      setStatus(editing.status);
      setPropertyId(editing.propertyId);
      setClientId(editing.clientId);
      setOwnerClientId(editing.ownerClientId ?? '');
      setAgentId(editing.agentId ?? activeOperator.id);
      setStartDate(editing.startDate);
      setEndDate(editing.endDate);
      setTotalAmount(editing.totalAmount);
      setDepositAmount(editing.depositAmount);
      setCurrency(editing.currency);
      setPaymentFrequency(editing.paymentFrequency);
      setInstallmentCount(editing.installmentCount);
      setClauses(editing.clauses.map((c) => ({...c})));
      setNotes(editing.notes);
      setCustomFields({...editing.customFields});
      setGenerateSchedule(false);
    } else {
      const defaultProp = properties[0];
      setNumber(generatedNum);
      setType('lease');
      setStatus('active');
      setPropertyId(defaultProp?.id ?? '');
      setClientId(clients[0]?.id ?? '');
      setOwnerClientId(defaultProp?.ownerId ?? '');
      setAgentId(activeOperator.id);
      setStartDate(todayIso());
      setEndDate(addMonthsIso(todayIso(), 12));
      setTotalAmount(defaultProp?.price ?? 0);
      setDepositAmount(0);
      setCurrency(defaultProp?.currency ?? settings.defaultCurrency);
      setPaymentFrequency('quarterly');
      setInstallmentCount(4);
      setClauses(DEFAULT_CLAUSES.map((c) => ({...c, id: generateId('cls')})));
      setNotes('');
      setCustomFields({});
      setGenerateSchedule(true);
    }
  }, [
    open,
    editing,
    duplicatingFrom,
    contracts.length,
    properties,
    clients,
    activeOperator.id,
    settings.defaultCurrency,
  ]);

  const customFieldDefs = useMemo(
    () =>
      fieldSchemas.contract
        .filter((f) => !f.builtIn && f.visible)
        .sort((a, b) => a.order - b.order),
    [fieldSchemas.contract],
  );

  const handlePropertyChange = (propId: string) => {
    setPropertyId(propId);
    const prop = properties.find((p) => p.id === propId);
    if (prop && !editing && !duplicatingFrom) {
      setTotalAmount(prop.price);
      setCurrency(prop.currency);
      if (prop.ownerId) setOwnerClientId(prop.ownerId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveContract(
      {
        id: editing?.id,
        number: number.trim(),
        type,
        status,
        propertyId,
        clientId,
        ownerClientId: ownerClientId || null,
        agentId: agentId || null,
        parentContractId: duplicatingFrom
          ? duplicatingFrom.id
          : editing?.parentContractId ?? null,
        startDate,
        endDate,
        totalAmount: Number(totalAmount) || 0,
        depositAmount: Number(depositAmount) || 0,
        currency,
        paymentFrequency,
        installmentCount: Math.max(1, Number(installmentCount) || 1),
        clauses: clauses.filter((c) => c.title.trim() || c.body.trim()),
        notes: notes.trim(),
        customFields,
      },
      {generateSchedule},
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={
        duplicatingFrom
          ? `نسخ العقد (${duplicatingFrom.number}) إلى عقد جديد`
          : editing
            ? `تعديل العقد (${editing.number})`
            : 'إنشاء عقد جديد'
      }
      subtitle={
        duplicatingFrom
          ? `سيُحفظ هذا العقد مع ربطه بالعقد الأصلي (${duplicatingFrom.number}) لتسهيل تتبع التجديدات والصفقات المشابهة.`
          : 'يمكنك تعديل البنود القانونية وتوليد جدول الأقساط تلقائياً عند الحفظ.'
      }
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
            form="contract-form"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            {duplicatingFrom
              ? 'حفظ النسخة الجديدة'
              : editing
                ? 'حفظ التعديلات'
                : 'اعتماد العقد'}
          </button>
        </>
      }
    >
      <form id="contract-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              رقم العقد *
            </label>
            <input
              type="text"
              required
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              className={`${INPUT_CLASS} font-mono-num`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              نوع العقد
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ContractType)}
              className={INPUT_CLASS}
            >
              {(Object.keys(CONTRACT_TYPE_LABELS) as ContractType[]).map((k) => (
                <option key={k} value={k}>
                  {CONTRACT_TYPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              حالة العقد
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContractStatus)}
              className={INPUT_CLASS}
            >
              {(Object.keys(CONTRACT_STATUS_LABELS) as ContractStatus[]).map(
                (k) => (
                  <option key={k} value={k}>
                    {CONTRACT_STATUS_LABELS[k]}
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              العقار محل العقد *
            </label>
            <select
              required
              value={propertyId}
              onChange={(e) => handlePropertyChange(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">اختر العقار...</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المشتري / المستأجر *
            </label>
            <select
              required
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">اختر العميل...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المالك (الطرف الأول)
            </label>
            <select
              value={ownerClientId}
              onChange={(e) => setOwnerClientId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">المكتب / غير محدد</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              تاريخ البداية
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              تاريخ النهاية
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              القيمة الإجمالية *
            </label>
            <input
              type="number"
              min={0}
              required
              value={totalAmount || ''}
              onChange={(e) => setTotalAmount(Number(e.target.value))}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              الدفعة المقدمة / العربون
            </label>
            <input
              type="number"
              min={0}
              value={depositAmount || ''}
              onChange={(e) => setDepositAmount(Number(e.target.value))}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              العملة
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className={INPUT_CLASS}
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                <option key={c} value={c}>
                  {CURRENCY_META[c].label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              دورية السداد
            </label>
            <select
              value={paymentFrequency}
              onChange={(e) =>
                setPaymentFrequency(e.target.value as PaymentFrequency)
              }
              className={INPUT_CLASS}
            >
              {(Object.keys(PAYMENT_FREQUENCY_LABELS) as PaymentFrequency[]).map(
                (k) => (
                  <option key={k} value={k}>
                    {PAYMENT_FREQUENCY_LABELS[k]}
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              عدد الأقساط
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={installmentCount}
              onChange={(e) => setInstallmentCount(Number(e.target.value))}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المستشار المسؤول
            </label>
            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className={INPUT_CLASS}
            >
              {operators
                .filter((o) => o.active)
                .map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[var(--brand-ink)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={generateSchedule}
            onChange={(e) => setGenerateSchedule(e.target.checked)}
            className="w-4 h-4 accent-[var(--brand-accent)]"
          />
          <span>
            {editing
              ? 'إعادة توليد جدول الأقساط من القيمة الجديدة (سيستبدل الجدول غير المدفوع)'
              : 'توليد جدول الأقساط والدفعات تلقائياً فور حفظ العقد'}
          </span>
        </label>

        {/* Customizable Legal Clauses */}
        <div className="space-y-3 pt-4 border-t border-[var(--brand-border-subtle)]">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[var(--brand-ink)]">
              بنود وشروط العقد
            </h3>
            <button
              type="button"
              onClick={() =>
                setClauses((prev) => [
                  ...prev,
                  {
                    id: generateId('cls'),
                    title: `البند رقم ${prev.length + 1}`,
                    body: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
              style={{color: 'var(--brand-accent)'}}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة بند</span>
            </button>
          </div>

          <div className="space-y-3">
            {clauses.map((clause) => (
              <div
                key={clause.id}
                className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-canvas)]/50 p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={clause.title}
                    onChange={(e) =>
                      setClauses((prev) =>
                        prev.map((c) =>
                          c.id === clause.id ? {...c, title: e.target.value} : c,
                        ),
                      )
                    }
                    placeholder="عنوان البند"
                    className="flex-1 rounded-md border border-[var(--brand-border)] bg-white px-3 py-1.5 text-xs font-bold focus:border-[var(--brand-accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setClauses((prev) => prev.filter((c) => c.id !== clause.id))
                    }
                    className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--brand-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="حذف البند"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={clause.body}
                  onChange={(e) =>
                    setClauses((prev) =>
                      prev.map((c) =>
                        c.id === clause.id ? {...c, body: e.target.value} : c,
                      ),
                    )
                  }
                  placeholder="نص البند القانوني..."
                  className="w-full rounded-md border border-[var(--brand-border)] bg-white px-3 py-2 text-xs leading-6 focus:border-[var(--brand-accent)] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Custom Fields */}
        {customFieldDefs.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-[var(--brand-border-subtle)]">
            <h3 className="font-display font-bold text-sm text-[var(--brand-ink)]">
              حقول إضافية مخصصة للعقد
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customFieldDefs.map((field) => (
                <DynamicFieldInput
                  key={field.id}
                  field={field}
                  currency={currency}
                  value={customFields[field.key]}
                  onChange={(val) =>
                    setCustomFields((prev) => ({...prev, [field.key]: val}))
                  }
                />
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--brand-ink)]">
            ملاحظات إضافية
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
