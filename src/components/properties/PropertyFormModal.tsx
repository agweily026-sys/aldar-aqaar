import React, {useEffect, useMemo, useState} from 'react';
import {Trash2, Upload} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  CURRENCY_META,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from '../../services/formatters';
import {
  CurrencyCode,
  CustomFieldValues,
  PropertyRecord,
  PropertyStatus,
  PropertyType,
} from '../../types';
import {DynamicFieldInput} from '../common/DynamicFieldInput';
import {Modal} from '../common/Modal';
import {SafeImage} from '../common/SafeImage';

interface PropertyFormModalProps {
  open: boolean;
  onClose: () => void;
  editing: PropertyRecord | null;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none';

export const PropertyFormModal: React.FC<PropertyFormModalProps> = ({
  open,
  onClose,
  editing,
}) => {
  const {settings, fieldSchemas} = useAgencySettings();
  const {operators} = useAuth();
  const {clients, saveProperty} = useData();

  const [title, setTitle] = useState('');
  const [type, setType] = useState<PropertyType>('villa');
  const [status, setStatus] = useState<PropertyStatus>('for_sale');
  const [price, setPrice] = useState<number>(0);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [areaSqm, setAreaSqm] = useState<number>(0);
  const [rooms, setRooms] = useState<number>(0);
  const [bathrooms, setBathrooms] = useState<number>(0);
  const [city, setCity] = useState(settings.city);
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [ownerId, setOwnerId] = useState<string>('');
  const [assignedAgentId, setAssignedAgentId] = useState<string>('');
  const [images, setImages] = useState<string[]>([]);
  const [customFields, setCustomFields] = useState<CustomFieldValues>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setType(editing.type);
      setStatus(editing.status);
      setPrice(editing.price);
      setCurrency(editing.currency);
      setAreaSqm(editing.areaSqm);
      setRooms(editing.rooms);
      setBathrooms(editing.bathrooms);
      setCity(editing.city);
      setDistrict(editing.district);
      setAddress(editing.address);
      setDescription(editing.description);
      setOwnerId(editing.ownerId ?? '');
      setAssignedAgentId(editing.assignedAgentId ?? '');
      setImages(editing.images);
      setCustomFields({...editing.customFields});
    } else {
      setTitle('');
      setType('villa');
      setStatus('for_sale');
      setPrice(0);
      setCurrency(settings.defaultCurrency);
      setAreaSqm(0);
      setRooms(4);
      setBathrooms(4);
      setCity(settings.city);
      setDistrict('');
      setAddress('');
      setDescription('');
      setOwnerId('');
      setAssignedAgentId(operators.find((o) => o.active)?.id ?? '');
      setImages([]);
      setCustomFields({});
    }
  }, [open, editing, settings.defaultCurrency, settings.city, operators]);

  const builtInVisibility = useMemo(() => {
    const map = new Map<string, {label: string; required: boolean; visible: boolean}>();
    fieldSchemas.property
      .filter((f) => f.builtIn)
      .forEach((f) =>
        map.set(f.key, {label: f.label, required: f.required, visible: f.visible}),
      );
    return map;
  }, [fieldSchemas.property]);

  const customFieldDefs = useMemo(
    () =>
      fieldSchemas.property
        .filter((f) => !f.builtIn && f.visible)
        .sort((a, b) => a.order - b.order),
    [fieldSchemas.property],
  );

  const isVisible = (key: string) => builtInVisibility.get(key)?.visible ?? true;
  const labelFor = (key: string, fallback: string) =>
    builtInVisibility.get(key)?.label ?? fallback;
  const isReq = (key: string, fallback = false) =>
    builtInVisibility.get(key)?.required ?? fallback;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveProperty({
      id: editing?.id,
      code: editing?.code,
      title: title.trim(),
      type,
      status,
      price: Number(price) || 0,
      currency,
      areaSqm: Number(areaSqm) || 0,
      rooms: Number(rooms) || 0,
      bathrooms: Number(bathrooms) || 0,
      city: city.trim() || settings.city,
      district: district.trim(),
      address: address.trim(),
      description: description.trim(),
      ownerId: ownerId || null,
      assignedAgentId: assignedAgentId || null,
      images,
      featured: editing?.featured ?? false,
      customFields,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={editing ? `تعديل العقار (${editing.code})` : 'إضافة عقار جديد'}
      subtitle="يتم عرض الحقول الديناميكية وفق إعدادات منشئ الحقول"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--brand-border)] text-sm font-medium text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            form="property-form"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            {editing ? 'حفظ التعديلات' : 'إضافة العقار'}
          </button>
        </>
      }
    >
      <form id="property-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isVisible('title') && (
            <div className="md:col-span-2 lg:col-span-3 space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('title', 'اسم العقار')} *
              </label>
              <input
                type="text"
                required={isReq('title', true)}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: فيلا مستقلة فاخرة — التجمع الخامس"
                className={INPUT_CLASS}
              />
            </div>
          )}

          {isVisible('type') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('type', 'نوع العقار')}
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PropertyType)}
                className={INPUT_CLASS}
              >
                {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((k) => (
                  <option key={k} value={k}>
                    {PROPERTY_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isVisible('status') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('status', 'الحالة التسويقية')}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className={INPUT_CLASS}
              >
                {(Object.keys(PROPERTY_STATUS_LABELS) as PropertyStatus[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {PROPERTY_STATUS_LABELS[k]}
                    </option>
                  ),
                )}
              </select>
            </div>
          )}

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
                  {CURRENCY_META[c].label} ({CURRENCY_META[c].symbol})
                </option>
              ))}
            </select>
          </div>

          {isVisible('price') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('price', 'السعر')}
              </label>
              <input
                type="number"
                min={0}
                required={isReq('price', true)}
                value={price || ''}
                onChange={(e) => setPrice(Number(e.target.value))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          )}

          {isVisible('areaSqm') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('areaSqm', 'المساحة (م²)')}
              </label>
              <input
                type="number"
                min={0}
                required={isReq('areaSqm', true)}
                value={areaSqm || ''}
                onChange={(e) => setAreaSqm(Number(e.target.value))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          )}

          {isVisible('rooms') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('rooms', 'عدد الغرف')}
              </label>
              <input
                type="number"
                min={0}
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          )}

          {isVisible('bathrooms') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('bathrooms', 'دورات المياه')}
              </label>
              <input
                type="number"
                min={0}
                value={bathrooms}
                onChange={(e) => setBathrooms(Number(e.target.value))}
                className={`${INPUT_CLASS} tabular-nums`}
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

          {isVisible('district') && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--brand-ink)]">
                {labelFor('district', 'الحي')}
              </label>
              <input
                type="text"
                required={isReq('district', true)}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              العنوان التفصيلي
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المالك المرتبط
            </label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">غير محدد</option>
              {clients.map((cl) => (
                <option key={cl.id} value={cl.id}>
                  {cl.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--brand-ink)]">
              المستشار المسؤول
            </label>
            <select
              value={assignedAgentId}
              onChange={(e) => setAssignedAgentId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">غير محدد</option>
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

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--brand-ink)]">
            الوصف التفصيلي للعقار
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        {/* Multi-image upload */}
        <div className="space-y-3 pt-4 border-t border-[var(--brand-border-subtle)]">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display font-bold text-sm text-[var(--brand-ink)]">
              معرض الصور ({images.length})
            </h3>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-canvas)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>رفع صور العقار</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((src, idx) => (
                <div
                  key={`${idx}-${src.slice(0, 16)}`}
                  className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[var(--brand-border)] group"
                >
                  <SafeImage src={src} alt={`صورة ${idx + 1}`} />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-2 left-2 w-7 h-7 rounded-md bg-white/90 text-red-700 flex items-center justify-center shadow-sm hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                    aria-label="حذف الصورة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Custom Fields */}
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
      </form>
    </Modal>
  );
};
