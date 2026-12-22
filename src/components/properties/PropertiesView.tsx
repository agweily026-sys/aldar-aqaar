import React, {useMemo, useState} from 'react';
import {
  BedDouble,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Maximize2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_STATUS_TONES,
  PROPERTY_TYPE_LABELS,
  formatMoney,
  formatNumber,
} from '../../services/formatters';
import {PropertyRecord, PropertyStatus} from '../../types';
import {SafeImage} from '../common/SafeImage';

interface PropertiesViewProps {
  onAdd: () => void;
  onEdit: (property: PropertyRecord) => void;
  onOpenSheet: (property: PropertyRecord) => void;
}

const STATUS_TABS: Array<{value: 'all' | PropertyStatus; label: string}> = [
  {value: 'all', label: 'الكل'},
  {value: 'for_sale', label: 'للبيع'},
  {value: 'for_rent', label: 'للإيجار'},
  {value: 'reserved', label: 'محجوز'},
  {value: 'sold', label: 'مباع'},
  {value: 'rented', label: 'مؤجر'},
];

export const PropertiesView: React.FC<PropertiesViewProps> = ({
  onAdd,
  onEdit,
  onOpenSheet,
}) => {
  const {fieldSchemas} = useAgencySettings();
  const {can} = useAuth();
  const {properties, clients, deleteProperty} = useData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PropertyStatus>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleCustomFields = useMemo(
    () =>
      fieldSchemas.property
        .filter((f) => !f.builtIn && f.visible)
        .sort((a, b) => a.order - b.order)
        .slice(0, 2),
    [fieldSchemas.property],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        PROPERTY_TYPE_LABELS[p.type].toLowerCase().includes(q)
      );
    });
  }, [properties, search, statusFilter]);

  const getOwnerName = (ownerId: string | null) =>
    clients.find((c) => c.id === ownerId)?.name ?? 'غير محدد';

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Status Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--brand-surface-muted)] border border-[var(--brand-border-subtle)] overflow-x-auto max-w-full">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const count =
              tab.value === 'all'
                ? properties.length
                : properties.filter((p) => p.status === tab.value).length;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                    : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
                }`}
              >
                {tab.label}{' '}
                <span className="tabular-nums opacity-70">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Search & View Toggle */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[var(--brand-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم، الكود، أو الحي..."
              className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] pr-9 pl-3 py-2 text-sm text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center p-1 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
              }`}
              aria-label="عرض شبكي"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
              }`}
              aria-label="عرض جدول"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] py-16 px-6 text-center">
          <p className="font-display font-bold text-lg text-[var(--brand-ink)]">
            لا توجد عقارات مطابقة للبحث
          </p>
          <p className="text-sm text-[var(--brand-muted)] mt-1">
            جرّب تغيير فلتر الحالة أو أضف عقاراً جديداً إلى المحفظة.
          </p>
          {can('properties.create') && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white cursor-pointer"
              style={{backgroundColor: 'var(--brand-primary)'}}
            >
              <Plus className="w-4 h-4 text-[var(--brand-accent)]" />
              <span>إضافة أول عقار</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards — zero-pill metadata */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((property) => {
            const tone = PROPERTY_STATUS_TONES[property.status];
            return (
              <article
                key={property.id}
                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden flex flex-col hover:border-[var(--brand-accent)] transition-colors"
              >
                <div
                  className="aspect-[4/3] w-full overflow-hidden bg-[var(--brand-surface-muted)] cursor-pointer relative"
                  onClick={() => onOpenSheet(property)}
                >
                  <SafeImage
                    src={property.images[0]}
                    alt={property.title}
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {/* Clean unboxed metadata kicker */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className="font-semibold"
                      style={{color: tone.text}}
                    >
                      {PROPERTY_STATUS_LABELS[property.status]}
                    </span>
                    <span className="font-mono-num text-[var(--brand-muted)]">
                      {property.code}
                    </span>
                  </div>

                  <h3
                    className="font-display font-bold text-base text-[var(--brand-ink)] mt-2 line-clamp-1 cursor-pointer hover:underline"
                    onClick={() => onOpenSheet(property)}
                  >
                    {property.title}
                  </h3>

                  <p className="text-xs text-[var(--brand-muted)] mt-1">
                    {PROPERTY_TYPE_LABELS[property.type]} · {property.city}،{' '}
                    {property.district}
                  </p>

                  <div className="font-display font-bold text-xl text-[var(--brand-ink)] mt-4 tabular-nums">
                    {formatMoney(property.price, property.currency)}
                    {property.status === 'for_rent' || property.status === 'rented' ? (
                      <span className="text-xs font-normal text-[var(--brand-muted)] mr-1">
                        / سنوياً
                      </span>
                    ) : null}
                  </div>

                  {/* Specs line */}
                  <div className="flex items-center gap-4 text-xs text-[var(--brand-muted)] mt-3 pt-3 border-t border-[var(--brand-border-subtle)] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="w-3.5 h-3.5" />
                      {formatNumber(property.areaSqm)} م²
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="w-3.5 h-3.5" />
                      {property.rooms} غرف
                    </span>
                    <span className="truncate">
                      المالك: {getOwnerName(property.ownerId)}
                    </span>
                  </div>

                  {/* Optional Dynamic Fields Preview */}
                  {visibleCustomFields.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--brand-muted)] mt-2">
                      {visibleCustomFields.map((f) => {
                        const v = property.customFields[f.key];
                        if (v === undefined || v === '') return null;
                        return (
                          <span key={f.id}>
                            {f.label}:{' '}
                            <strong className="font-medium text-[var(--brand-ink)]">
                              {f.type === 'boolean' ? (v ? 'نعم' : 'لا') : String(v)}
                            </strong>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSheet(property)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                      style={{color: 'var(--brand-primary)'}}
                    >
                      <Eye className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                      <span>عرض البطاقة والطباعة</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {can('properties.edit') && (
                        <button
                          type="button"
                          onClick={() => onEdit(property)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] cursor-pointer"
                          title="تعديل"
                          aria-label="تعديل العقار"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {can('properties.delete') && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(
                              confirmDeleteId === property.id ? null : property.id,
                            )
                          }
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          title="حذف"
                          aria-label="حذف العقار"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {confirmDeleteId === property.id && (
                    <div className="mt-3 pt-3 border-t border-red-200 flex items-center justify-between gap-2 text-xs">
                      <span className="text-red-800 font-medium">
                        تأكيد حذف العقار نهائياً؟
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded border border-[var(--brand-border)] text-[var(--brand-ink)] cursor-pointer"
                        >
                          إلغاء
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteProperty(property.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-xs text-[var(--brand-muted)]">
                  <th className="py-3 px-4 text-right font-semibold">العقار</th>
                  <th className="py-3 px-4 text-right font-semibold">النوع / الحي</th>
                  <th className="py-3 px-4 text-right font-semibold">الحالة</th>
                  <th className="py-3 px-4 text-right font-semibold">المساحة</th>
                  <th className="py-3 px-4 text-left font-semibold">السعر</th>
                  <th className="py-3 px-4 text-center font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-border-subtle)]">
                {filtered.map((property) => (
                  <tr
                    key={property.id}
                    className="hover:bg-[var(--brand-canvas)]/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="w-12 h-10 rounded-md overflow-hidden shrink-0 bg-[var(--brand-surface-muted)]">
                          <SafeImage src={property.images[0]} alt={property.title} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--brand-ink)] truncate">
                            {property.title}
                          </div>
                          <div className="text-[11px] font-mono-num text-[var(--brand-muted)]">
                            {property.code}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--brand-muted)] whitespace-nowrap">
                      {PROPERTY_TYPE_LABELS[property.type]} · {property.district}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      {PROPERTY_STATUS_LABELS[property.status]}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                      {formatNumber(property.areaSqm)} م²
                    </td>
                    <td className="py-3 px-4 text-left font-semibold tabular-nums whitespace-nowrap">
                      {formatMoney(property.price, property.currency)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenSheet(property)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] cursor-pointer"
                          title="بطاقة العقار"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {can('properties.edit') && (
                          <button
                            type="button"
                            onClick={() => onEdit(property)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] cursor-pointer"
                            title="تعديل"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
