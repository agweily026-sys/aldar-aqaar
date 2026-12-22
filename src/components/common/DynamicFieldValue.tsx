import React from 'react';
import {CurrencyCode, FieldDefinition} from '../../types';
import {formatDateArabic, formatMoney, formatNumber} from '../../services/formatters';

interface DynamicFieldValueProps {
  field: FieldDefinition;
  value: string | number | boolean | undefined;
  currency?: CurrencyCode;
}

export const DynamicFieldValue: React.FC<DynamicFieldValueProps> = ({
  field,
  value,
  currency = 'EGP',
}) => {
  if (value === undefined || value === null || value === '') {
    return <span className="text-[var(--brand-muted)]">—</span>;
  }

  if (field.type === 'boolean') {
    return <span>{value ? 'نعم' : 'لا'}</span>;
  }

  if (field.type === 'currency') {
    return <span className="tabular-nums">{formatMoney(Number(value), currency)}</span>;
  }

  if (field.type === 'number') {
    return <span className="tabular-nums">{formatNumber(Number(value))}</span>;
  }

  if (field.type === 'date') {
    return <span className="tabular-nums">{formatDateArabic(String(value))}</span>;
  }

  return <span>{String(value)}</span>;
};
