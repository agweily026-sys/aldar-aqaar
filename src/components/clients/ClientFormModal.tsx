import React, {useEffect, useMemo, useState} from 'react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useData} from '../../context/DataContext';
import {CLIENT_TYPE_LABELS} from '../../services/formatters';
import {ClientRecord, ClientType, CustomFieldValues} from '../../types';
import {DynamicFieldInput} from '../common/DynamicFieldInput';
import {Modal} from '../common/Modal';

interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  editing: ClientRecord | null;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none';

export const ClientFormModal: React.FC<ClientFormModalProps> = ({
  open,
  onClose,
  editing,
}) => {
  const {settings, fieldSchemas} = useAgencySettings();
  const {saveClient} = useData();

  const [name, setName] = useState('');
  const [type, setType] = useState<ClientType>('buyer');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [city, setCity] = useState(settings.city);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [customFields, setCustomFields] = useState<CustomFieldValues>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setType(editing.type);
      setPhone(editing.phone);
      setEmail(editing.email);
      setNationalId(editing.nationalId);
      setCity(editing.city);
      setAddress(editing.address);
      setNotes(editing.notes);
      setCustomFields({...editing.customFields});
    } else {
      setName('');
      setType('buyer');
      setPhone('');
      setEmail('');
      setNationalId('');
      setCity(settings.city);
      setAddress('');
      setNotes('');
      setCustomFields({});
    }
  }, [open, editing, settings.city]);

  const builtInVisibility = useMemo(() => {
    const map = new Map<string, {label: string; required: boolean; visible: boolean}>();
    fieldSchemas.client
      .filter((f) => f.builtIn)
      .forEach((f) =>
        map.set(f.key, {label: f.label, required: f.required, visible: f.visible}),
      );
    return map;
  }, [fieldSchemas.client]);

  const isVisible = (key: string) => builtInVisibility.get(key)?.visible ?? true;
  const labelFor = (key: string, fallback: string) =>
    builtInVisibility.get(key)?.label ?? fallback;
  const isReq = (key: string, fallback = false) =>
    builtInVisibility.get(key)?.required ?? fallback;

  const customFieldDefs = useMemo(
    () =>
      fieldSchemas.client
        .filter((f) => !f.builtIn && f.visible)
        .sort((a, b) => a.order - b.order),
    [fieldSchemas.client],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveClient({
      id: editing?.id,
      code: editing?.code,
      name: name.trim(),
      type,
      phone: phone.trim(),
      email: email.trim(),
      nationalId: nationalId.trim(),
      city: city.trim() || settings.city,
      address: address.trim(),
      notes: notes.trim(),
      customFields,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? `تعديل بيانات العميل (${editing.code})` : 'إضافة عميل جديد'}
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
            form="client-form"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            {editing ? 'حفظ التعديلات' : 'إضافة العميل'}
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isVisible('name') && (
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('name', 'الاسم الكامل / اسم المنشأة')}
                {isReq('name', true) && ' *'}
              </label>
              <input
                type="text"
                required={isReq('name', true)}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          )}

          {isVisible('type') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('type', 'تصنيف العميل')}
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ClientType)}
                className={INPUT_CLASS}
              >
                {(Object.keys(CLIENT_TYPE_LABELS) as ClientType[]).map((k) => (
                  <option key={k} value={k}>
                    {CLIENT_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isVisible('phone') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('phone', 'رقم الجوال')}
                {isReq('phone', true) && ' *'}
              </label>
              <input
                type="tel"
                required={isReq('phone', true)}
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+20 10 XXXX XXXX"
                className={`${INPUT_CLASS} text-right tabular-nums`}
              />
            </div>
          )}

          {isVisible('email') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('email', 'البريد الإلكتروني')}
                {isReq('email') && ' *'}
              </label>
              <input
                type="email"
                required={isReq('email')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          )}

          {isVisible('nationalId') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('nationalId', 'رقم الهوية / السجل التجاري')}
                {isReq('nationalId') && ' *'}
              </label>
              <input
                type="text"
                required={isReq('nationalId')}
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                className={`${INPUT_CLASS} font-mono-num`}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المدينة
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              العنوان
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--brand-ink)]">
            ملاحظات ومتطلبات العميل
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        {customFieldDefs.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-[var(--brand-border-subtle)]">
            <h3 className="font-display font-bold text-sm text-[var(--brand-ink)]">
              حقول إضافية مخصصة
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customFieldDefs.map((field) => (
                <DynamicFieldInput
                  key={field.id}
                  field={field}
                  currency={settings.defaultCurrency}
                  value={customFields[field.key]}
                  onChange={(val) =>
                    setCustomFields((prev) => ({...prev, [field.key]: val}))
                  }
                />
              ))}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
