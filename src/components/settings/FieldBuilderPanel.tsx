import React, {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {DynamicFieldType, FieldEntity} from '../../types';

const ENTITY_LABELS: Record<FieldEntity, string> = {
  property: 'العقارات',
  client: 'العملاء',
  contract: 'العقود',
};

const TYPE_LABELS: Record<DynamicFieldType, string> = {
  text: 'نص قصير',
  number: 'رقم',
  currency: 'مبلغ مالي',
  select: 'قائمة منسدلة',
  boolean: 'نعم / لا',
  date: 'تاريخ',
};

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none';

export const FieldBuilderPanel: React.FC = () => {
  const {
    fieldSchemas,
    addCustomField,
    updateField,
    deleteCustomField,
    reorderField,
    resetFieldSchema,
  } = useAgencySettings();

  const [entity, setEntity] = useState<FieldEntity>('property');
  const [newLabel, setNewLabel] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newType, setNewType] = useState<DynamicFieldType>('text');
  const [newRequired, setNewRequired] = useState(false);
  const [newOptions, setNewOptions] = useState('');

  const fields = useMemo(
    () => [...fieldSchemas[entity]].sort((a, b) => a.order - b.order),
    [fieldSchemas, entity],
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const sanitizedKey =
      newKey
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_') ||
      `custom_${Date.now().toString(36)}`;

    addCustomField(entity, {
      key: sanitizedKey,
      label: newLabel.trim(),
      type: newType,
      required: newRequired,
      visible: true,
      options:
        newType === 'select'
          ? newOptions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    });

    setNewLabel('');
    setNewKey('');
    setNewType('text');
    setNewRequired(false);
    setNewOptions('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Entity Switcher */}
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-base text-[var(--brand-ink)]">
            منشئ النماذج والحقول الديناميكي
          </h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5">
            أضف حقولاً مخصصة، عدّل المسميات، أعد الترتيب، أو أخفِ الحقول غير
            الضرورية — تنعكس التغييرات فوراً في النماذج وبطاقات العرض.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--brand-surface-muted)] border border-[var(--brand-border-subtle)] shrink-0">
          {(['property', 'client', 'contract'] as FieldEntity[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setEntity(key)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                entity === key
                  ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                  : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
              }`}
            >
              {ENTITY_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      {/* Add Custom Field Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 space-y-4"
      >
        <h4 className="font-display font-bold text-sm text-[var(--brand-ink)]">
          إضافة حقل مخصص إلى نموذج {ENTITY_LABELS[entity]}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="تسمية الحقل (مثال: عمر العقار)"
            className={INPUT_CLASS}
          />
          <input
            type="text"
            dir="ltr"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="المعرف البرمجي (اختياري)"
            className={`${INPUT_CLASS} font-mono-num text-left`}
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as DynamicFieldType)}
            className={INPUT_CLASS}
          >
            {(Object.keys(TYPE_LABELS) as DynamicFieldType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            <Plus className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>إضافة الحقل</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {newType === 'select' ? (
            <input
              type="text"
              value={newOptions}
              onChange={(e) => setNewOptions(e.target.value)}
              placeholder="اكتب خيارات القائمة مفصولة بفاصلة: جديد, مجدد, تحت الإنشاء"
              className={`${INPUT_CLASS} flex-1`}
            />
          ) : (
            <span />
          )}

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--brand-ink)] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={newRequired}
              onChange={(e) => setNewRequired(e.target.checked)}
              className="w-4 h-4 accent-[var(--brand-accent)]"
            />
            <span>حقل إلزامي عند الحفظ</span>
          </label>
        </div>
      </form>

      {/* Fields List */}
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--brand-border-subtle)] flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--brand-muted)]">
            الحقول الحالية لنموذج {ENTITY_LABELS[entity]} ({fields.length})
          </span>
          <button
            type="button"
            onClick={() => resetFieldSchema(entity)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-ink)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>

        <div className="divide-y divide-[var(--brand-border-subtle)]">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className={`px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                !field.visible ? 'opacity-60 bg-[var(--brand-canvas)]/50' : ''
              }`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex flex-col gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => reorderField(entity, field.id, 'up')}
                    className="w-6 h-5 rounded flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] disabled:opacity-30 cursor-pointer"
                    aria-label="تحريك لأعلى"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === fields.length - 1}
                    onClick={() => reorderField(entity, field.id, 'down')}
                    className="w-6 h-5 rounded flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] disabled:opacity-30 cursor-pointer"
                    aria-label="تحريك لأسفل"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) =>
                      updateField(entity, field.id, {label: e.target.value})
                    }
                    className="w-full max-w-sm rounded-md border border-transparent hover:border-[var(--brand-border)] focus:border-[var(--brand-accent)] bg-transparent focus:bg-white px-2 py-1 text-sm font-semibold text-[var(--brand-ink)] focus:outline-none"
                    aria-label={`تعديل تسمية ${field.label}`}
                  />
                  <div className="text-[11px] text-[var(--brand-muted)] px-2 mt-0.5">
                    {TYPE_LABELS[field.type]} ·{' '}
                    <span className="font-mono-num">{field.key}</span> ·{' '}
                    {field.builtIn ? 'حقل أساسي' : 'حقل مخصص'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 pr-9 lg:pr-0">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) =>
                      updateField(entity, field.id, {required: e.target.checked})
                    }
                    className="w-3.5 h-3.5 accent-[var(--brand-accent)]"
                  />
                  <span>إلزامي</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    updateField(entity, field.id, {visible: !field.visible})
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--brand-border)] text-xs font-medium cursor-pointer hover:border-[var(--brand-accent)]"
                >
                  {field.visible ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-emerald-700" />
                      <span>ظاهر</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-[var(--brand-muted)]" />
                      <span>مخفي</span>
                    </>
                  )}
                </button>

                {!field.builtIn && (
                  <button
                    type="button"
                    onClick={() => deleteCustomField(entity, field.id)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="حذف الحقل المخصص"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
