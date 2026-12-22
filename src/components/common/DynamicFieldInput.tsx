import React from 'react';
import {CurrencyCode, FieldDefinition} from '../../types';
import {CURRENCY_META} from '../../services/formatters';

interface DynamicFieldInputProps {
  field: FieldDefinition;
  value: string | number | boolean | undefined;
  onChange: (value: string | number | boolean) => void;
  currency?: CurrencyCode;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-ink)] placeholder:text-[var(--brand-muted)]/70 focus:border-[var(--brand-accent)] focus:outline-none transition-colors';

export const DynamicFieldInput: React.FC<DynamicFieldInputProps> = ({
  field,
  value,
  onChange,
  currency = 'EGP',
}) => {
  const id = `dyn-${field.entity}-${field.key}`;

  if (field.type === 'boolean') {
    const checked = Boolean(value);
    return (
      <label
        htmlFor={id}
        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-canvas)]/50 px-3.5 py-2.5 cursor-pointer hover:border-[var(--brand-accent)]/60 transition-colors"
      >
        <span className="text-sm font-medium text-[var(--brand-ink)]">
          {field.label}
          {field.required && <span className="text-red-600 mr-1">*</span>}
        </span>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="w-4 h-4 rounded accent-[var(--brand-accent)] cursor-pointer"
        />
      </label>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-semibold text-[var(--brand-ink)]"
      >
        {field.label}
        {field.required && <span className="text-red-600 mr-1">*</span>}
      </label>

      {field.type === 'text' && (
        <input
          id={id}
          type="text"
          required={field.required}
          value={typeof value === 'string' ? value : ''}
          placeholder={field.placeholder || `أدخل ${field.label}`}
          onChange={(e) => onChange(e.target.value)}
          className={INPUT_CLASS}
        />
      )}

      {field.type === 'number' && (
        <input
          id={id}
          type="number"
          required={field.required}
          value={value === undefined || value === '' ? '' : Number(value)}
          placeholder={field.placeholder || '0'}
          onChange={(e) =>
            onChange(e.target.value === '' ? '' : Number(e.target.value))
          }
          className={`${INPUT_CLASS} tabular-nums`}
        />
      )}

      {field.type === 'currency' && (
        <div className="relative">
          <input
            id={id}
            type="number"
            min={0}
            required={field.required}
            value={value === undefined || value === '' ? '' : Number(value)}
            placeholder={field.placeholder || '0'}
            onChange={(e) =>
              onChange(e.target.value === '' ? '' : Number(e.target.value))
            }
            className={`${INPUT_CLASS} pl-12 tabular-nums`}
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--brand-muted)]">
            {CURRENCY_META[currency]?.symbol ?? currency}
          </span>
        </div>
      )}

      {field.type === 'date' && (
        <input
          id={id}
          type="date"
          required={field.required}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className={`${INPUT_CLASS} tabular-nums`}
        />
      )}

      {field.type === 'select' && (
        <select
          id={id}
          required={field.required}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className={INPUT_CLASS}
        >
          <option value="">اختر...</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
