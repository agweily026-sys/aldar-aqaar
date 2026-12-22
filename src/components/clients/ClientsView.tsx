import React, {useMemo, useState} from 'react';
import {Edit3, Mail, Phone, Search, Trash2} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {CLIENT_TYPE_LABELS} from '../../services/formatters';
import {ClientRecord, ClientType} from '../../types';
import {DynamicFieldValue} from '../common/DynamicFieldValue';

interface ClientsViewProps {
  onEdit: (client: ClientRecord) => void;
}

const FILTER_TABS: Array<{value: 'all' | ClientType; label: string}> = [
  {value: 'all', label: 'الكل'},
  {value: 'owner', label: 'الملاك'},
  {value: 'buyer', label: 'المشترون'},
  {value: 'tenant', label: 'المستأجرون'},
];

export const ClientsView: React.FC<ClientsViewProps> = ({onEdit}) => {
  const {settings, fieldSchemas} = useAgencySettings();
  const {can} = useAuth();
  const {clients, properties, contracts, deleteClient} = useData();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ClientType>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visibleCustomFields = useMemo(
    () =>
      fieldSchemas.client
        .filter((f) => !f.builtIn && f.visible)
        .sort((a, b) => a.order - b.order),
    [fieldSchemas.client],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.nationalId.toLowerCase().includes(q)
      );
    });
  }, [clients, search, typeFilter]);

  const selectedClient =
    filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const linkedProperties = useMemo(
    () =>
      selectedClient
        ? properties.filter((p) => p.ownerId === selectedClient.id)
        : [],
    [selectedClient, properties],
  );

  const linkedContracts = useMemo(
    () =>
      selectedClient
        ? contracts.filter(
            (ct) =>
              ct.clientId === selectedClient.id ||
              ct.ownerClientId === selectedClient.id,
          )
        : [],
    [selectedClient, contracts],
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--brand-surface-muted)] border border-[var(--brand-border-subtle)] overflow-x-auto">
          {FILTER_TABS.map((tab) => {
            const active = typeFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setTypeFilter(tab.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                    : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-[var(--brand-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم، الجوال، أو الهوية..."
            className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] pr-9 pl-3 py-2 text-sm focus:border-[var(--brand-accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Directory List */}
        <div className="lg:col-span-5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--brand-muted)]">
              لا يوجد عملاء مطابقون للبحث.
            </div>
          ) : (
            <div className="divide-y divide-[var(--brand-border-subtle)]">
              {filtered.map((client) => {
                const isSelected = selectedClient?.id === client.id;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => setSelectedId(client.id)}
                    className={`w-full text-right px-5 py-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brand-accent-soft)]/55'
                        : 'hover:bg-[var(--brand-canvas)]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[var(--brand-ink)] truncate">
                        {client.name}
                      </span>
                      <span className="text-[11px] font-mono-num text-[var(--brand-muted)] shrink-0">
                        {client.code}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--brand-muted)] mt-1 flex items-center gap-2">
                      <span>{CLIENT_TYPE_LABELS[client.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums" dir="ltr">
                        {client.phone}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Client Detail Profile */}
        <div className="lg:col-span-7 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6">
          {!selectedClient ? (
            <div className="py-12 text-center text-sm text-[var(--brand-muted)]">
              اختر عميلاً لعرض تفاصيل ملفه والعقود المرتبطة.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--brand-border-subtle)]">
                <div>
                  <p className="text-xs font-semibold" style={{color: 'var(--brand-accent)'}}>
                    {CLIENT_TYPE_LABELS[selectedClient.type]} ·{' '}
                    <span className="font-mono-num">{selectedClient.code}</span>
                  </p>
                  <h2 className="font-display font-bold text-xl text-[var(--brand-ink)] mt-1">
                    {selectedClient.name}
                  </h2>
                  <p className="text-xs text-[var(--brand-muted)] mt-1">
                    {selectedClient.city}
                    {selectedClient.address ? ` — ${selectedClient.address}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {can('clients.edit') && (
                    <button
                      type="button"
                      onClick={() => onEdit(selectedClient)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>
                  )}
                  {can('clients.delete') && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteClient(selectedClient.id);
                        setSelectedId(null);
                      }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                      aria-label="حذف العميل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Contact & IDs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-xs text-[var(--brand-muted)]">الجوال</div>
                  <div className="font-medium mt-1 inline-flex items-center gap-1.5 tabular-nums" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                    {selectedClient.phone}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--brand-muted)]">البريد الإلكتروني</div>
                  <div className="font-medium mt-1 inline-flex items-center gap-1.5 truncate max-w-full">
                    <Mail className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" />
                    <span className="truncate">{selectedClient.email || '—'}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--brand-muted)]">الهوية / السجل</div>
                  <div className="font-mono-num font-medium mt-1">
                    {selectedClient.nationalId || '—'}
                  </div>
                </div>
              </div>

              {/* Dynamic Custom Fields */}
              {visibleCustomFields.length > 0 && (
                <div className="pt-4 border-t border-[var(--brand-border-subtle)] grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {visibleCustomFields.map((field) => (
                    <div key={field.id}>
                      <div className="text-xs text-[var(--brand-muted)]">
                        {field.label}
                      </div>
                      <div className="text-sm font-semibold text-[var(--brand-ink)] mt-0.5">
                        <DynamicFieldValue
                          field={field}
                          value={selectedClient.customFields[field.key]}
                          currency={settings.defaultCurrency}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedClient.notes && (
                <div className="pt-4 border-t border-[var(--brand-border-subtle)]">
                  <div className="text-xs font-semibold text-[var(--brand-muted)] mb-1">
                    ملاحظات المستشار
                  </div>
                  <p className="text-sm text-[var(--brand-ink)]/85 leading-7">
                    {selectedClient.notes}
                  </p>
                </div>
              )}

              {/* Linked Properties & Contracts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[var(--brand-border-subtle)]">
                <div>
                  <h4 className="font-display font-bold text-sm text-[var(--brand-ink)] mb-2">
                    العقارات المملوكة ({linkedProperties.length})
                  </h4>
                  {linkedProperties.length === 0 ? (
                    <p className="text-xs text-[var(--brand-muted)]">
                      لا توجد عقارات مرتبطة كمالك.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {linkedProperties.map((p) => (
                        <li
                          key={p.id}
                          className="pb-2 border-b border-[var(--brand-border-subtle)] last:border-0"
                        >
                          <div className="font-semibold text-[var(--brand-ink)]">
                            {p.title}
                          </div>
                          <div className="text-[var(--brand-muted)] font-mono-num">
                            {p.code}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h4 className="font-display font-bold text-sm text-[var(--brand-ink)] mb-2">
                    العقود المرتبطة ({linkedContracts.length})
                  </h4>
                  {linkedContracts.length === 0 ? (
                    <p className="text-xs text-[var(--brand-muted)]">
                      لا توجد عقود مرتبطة بهذا العميل.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {linkedContracts.map((ct) => (
                        <li
                          key={ct.id}
                          className="pb-2 border-b border-[var(--brand-border-subtle)] last:border-0"
                        >
                          <div className="font-mono-num font-semibold text-[var(--brand-ink)]">
                            {ct.number}
                          </div>
                          <div className="text-[var(--brand-muted)]">
                            {ct.type === 'sale' ? 'عقد بيع' : 'عقد إيجار'} ·{' '}
                            {ct.status === 'active'
                              ? 'ساري'
                              : ct.status === 'draft'
                                ? 'مسودة'
                                : ct.status === 'completed'
                                  ? 'مكتمل'
                                  : 'ملغي'}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
