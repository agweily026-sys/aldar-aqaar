import React from 'react';
import {Printer} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  formatMoney,
  formatNumber,
} from '../../services/formatters';
import {PropertyRecord} from '../../types';
import {BrandLogo} from '../common/BrandLogo';
import {DynamicFieldValue} from '../common/DynamicFieldValue';
import {Modal} from '../common/Modal';
import {SafeImage} from '../common/SafeImage';

interface PropertySheetModalProps {
  open: boolean;
  onClose: () => void;
  property: PropertyRecord | null;
}

export const PropertySheetModal: React.FC<PropertySheetModalProps> = ({
  open,
  onClose,
  property,
}) => {
  const {settings, fieldSchemas} = useAgencySettings();
  const {operators} = useAuth();
  const {clients} = useData();

  if (!property) return null;

  const owner = clients.find((c) => c.id === property.ownerId);
  const agent = operators.find((o) => o.id === property.assignedAgentId);
  const visibleCustomFields = fieldSchemas.property
    .filter((f) => !f.builtIn && f.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="print"
      isPrintable
      title={`بطاقة عرض العقار — ${property.code}`}
      subtitle="جاهزة للطباعة أو الحفظ كملف PDF لمشاركتها مع العملاء"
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
            <span>طباعة / حفظ PDF</span>
          </button>
        </>
      }
    >
      <div className="space-y-6 print:space-y-5">
        {/* Branded Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b-2" style={{borderColor: 'var(--brand-accent)'}}>
          <div className="flex items-center gap-3.5">
            <BrandLogo size="lg" />
            <div>
              <h2 className="font-display font-bold text-xl text-[var(--brand-ink)]">
                {settings.name}
              </h2>
              <p className="text-xs text-[var(--brand-muted)] mt-0.5">
                {settings.tagline}
              </p>
              <p className="text-[11px] text-[var(--brand-muted)] mt-1 font-mono-num">
                س.ت: {settings.commercialReg} · رخصة: {settings.licenseNumber}
              </p>
            </div>
          </div>
          <div className="text-left text-xs text-[var(--brand-muted)] space-y-0.5">
            <div className="font-mono-num font-semibold text-[var(--brand-ink)]">
              {property.code}
            </div>
            <div>{settings.phone}</div>
            <div>{settings.website}</div>
          </div>
        </div>

        {/* Hero Photo */}
        <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[var(--brand-border)]">
          <SafeImage src={property.images[0]} alt={property.title} />
        </div>

        {/* Title & Price Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--brand-border-subtle)]">
          <div>
            <p className="text-xs font-semibold" style={{color: 'var(--brand-accent)'}}>
              {PROPERTY_STATUS_LABELS[property.status]} ·{' '}
              {PROPERTY_TYPE_LABELS[property.type]}
            </p>
            <h1 className="font-display font-bold text-2xl text-[var(--brand-ink)] mt-1">
              {property.title}
            </h1>
            <p className="text-sm text-[var(--brand-muted)] mt-1">
              {property.city}، {property.district}
              {property.address ? ` — ${property.address}` : ''}
            </p>
          </div>
          <div className="text-right sm:text-left shrink-0">
            <div className="text-xs text-[var(--brand-muted)]">السعر المطلوب</div>
            <div className="font-display font-bold text-2xl text-[var(--brand-ink)] tabular-nums mt-0.5">
              {formatMoney(property.price, property.currency)}
            </div>
          </div>
        </div>

        {/* Core Specifications */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 px-5 rounded-xl bg-[var(--brand-canvas)] border border-[var(--brand-border-subtle)]">
          <div>
            <div className="text-xs text-[var(--brand-muted)]">المساحة الإجمالية</div>
            <div className="font-bold text-base tabular-nums mt-0.5">
              {formatNumber(property.areaSqm)} م²
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--brand-muted)]">عدد الغرف</div>
            <div className="font-bold text-base tabular-nums mt-0.5">
              {property.rooms}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--brand-muted)]">دورات المياه</div>
            <div className="font-bold text-base tabular-nums mt-0.5">
              {property.bathrooms}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--brand-muted)]">المالك</div>
            <div className="font-semibold text-sm mt-0.5 truncate">
              {owner?.name ?? '—'}
            </div>
          </div>
        </div>

        {/* Description */}
        {property.description && (
          <div>
            <h3 className="font-display font-bold text-sm text-[var(--brand-ink)] mb-2">
              نظرة عامة على العقار
            </h3>
            <p className="text-sm leading-7 text-[var(--brand-ink)]/85">
              {property.description}
            </p>
          </div>
        )}

        {/* Dynamic Custom Fields */}
        {visibleCustomFields.length > 0 && (
          <div>
            <h3 className="font-display font-bold text-sm text-[var(--brand-ink)] mb-3">
              المواصفات الإضافية
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 pt-3 border-t border-[var(--brand-border-subtle)]">
              {visibleCustomFields.map((field) => (
                <div key={field.id}>
                  <div className="text-xs text-[var(--brand-muted)]">{field.label}</div>
                  <div className="text-sm font-semibold text-[var(--brand-ink)] mt-0.5">
                    <DynamicFieldValue
                      field={field}
                      value={property.customFields[field.key]}
                      currency={property.currency}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Contact */}
        <div className="pt-5 border-t border-[var(--brand-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--brand-muted)]">
          <div>
            للمعاينة والاستفسار:{' '}
            <strong className="text-[var(--brand-ink)]">
              {agent?.name ?? settings.signatoryName}
            </strong>{' '}
            · {agent?.phone ?? settings.phone}
          </div>
          <div>
            {settings.address}، {settings.city}
          </div>
        </div>
      </div>
    </Modal>
  );
};
