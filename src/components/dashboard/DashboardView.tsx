import React, {useMemo} from 'react';
import {
  ArrowUpLeft,
  Building2,
  CreditCard,
  FileText,
  UserPlus,
} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {useData} from '../../context/DataContext';
import {
  INSTALLMENT_STATUS_LABELS,
  PROPERTY_STATUS_LABELS,
  formatDateArabic,
  formatDateTimeArabic,
  formatMoney,
} from '../../services/formatters';
import {NavigationTab, PropertyStatus} from '../../types';

interface DashboardViewProps {
  onNavigate: (tab: NavigationTab) => void;
  onQuickAddProperty: () => void;
  onQuickAddClient: () => void;
  onQuickAddContract: () => void;
  onQuickRecordPayment: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onQuickAddProperty,
  onQuickAddClient,
  onQuickAddContract,
  onQuickRecordPayment,
}) => {
  const {settings} = useAgencySettings();
  const {can, canViewTab} = useAuth();
  const {properties, contracts, installments, payments, clients, activities} =
    useData();

  const stats = useMemo(() => {
    const totalProperties = properties.length;
    const forSale = properties.filter((p) => p.status === 'for_sale').length;
    const forRent = properties.filter((p) => p.status === 'for_rent').length;
    const activeContracts = contracts.filter((c) => c.status === 'active').length;

    const now = new Date();
    const collectedThisMonth = payments
      .filter((p) => {
        const d = new Date(`${p.date}T00:00:00`);
        return (
          !Number.isNaN(d.getTime()) &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .reduce((sum, p) => sum + p.amount, 0);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const collectedLast30 = payments
      .filter((p) => {
        const d = new Date(`${p.date}T00:00:00`);
        return !Number.isNaN(d.getTime()) && d >= thirtyDaysAgo;
      })
      .reduce((sum, p) => sum + p.amount, 0);

    const overdueInstallments = installments.filter(
      (i) => i.status === 'overdue',
    );
    const overdueTotal = overdueInstallments.reduce(
      (sum, i) => sum + Math.max(0, i.amount - i.paidAmount),
      0,
    );

    const portfolioValue = properties.reduce((sum, p) => sum + p.price, 0);

    return {
      totalProperties,
      forSale,
      forRent,
      activeContracts,
      collectedThisMonth:
        collectedThisMonth > 0 ? collectedThisMonth : collectedLast30,
      collectedLabel:
        collectedThisMonth > 0 ? 'المحصل هذا الشهر' : 'المحصل آخر 30 يوماً',
      overdueCount: overdueInstallments.length,
      overdueTotal,
      portfolioValue,
      overdueList: overdueInstallments.slice(0, 5),
    };
  }, [properties, contracts, installments, payments]);

  const statusBreakdown = useMemo(() => {
    const keys: PropertyStatus[] = [
      'for_sale',
      'for_rent',
      'reserved',
      'sold',
      'rented',
    ];
    return keys.map((key) => ({
      key,
      label: PROPERTY_STATUS_LABELS[key],
      count: properties.filter((p) => p.status === key).length,
      pct:
        properties.length > 0
          ? Math.round(
              (properties.filter((p) => p.status === key).length /
                properties.length) *
                100,
            )
          : 0,
    }));
  }, [properties]);

  const kpiCards = [
    {
      label: 'إجمالي العقارات',
      value: String(stats.totalProperties),
      sub: `قيمة المحفظة ${formatMoney(stats.portfolioValue, settings.defaultCurrency)}`,
      targetTab: 'properties' as NavigationTab,
    },
    {
      label: 'للبيع',
      value: String(stats.forSale),
      sub: 'وحدات متاحة للتملك',
      targetTab: 'properties' as NavigationTab,
    },
    {
      label: 'للإيجار',
      value: String(stats.forRent),
      sub: 'وحدات جاهزة للتأجير',
      targetTab: 'properties' as NavigationTab,
    },
    {
      label: 'العقود السارية',
      value: String(stats.activeContracts),
      sub: `من أصل ${contracts.length} عقد مسجل`,
      targetTab: 'contracts' as NavigationTab,
    },
    {
      label: stats.collectedLabel,
      value: formatMoney(stats.collectedThisMonth, settings.defaultCurrency),
      sub: `${payments.length} سند قبض مسجل`,
      targetTab: 'payments' as NavigationTab,
    },
    {
      label: 'دفعات متأخرة',
      value: formatMoney(stats.overdueTotal, settings.defaultCurrency),
      sub: `${stats.overdueCount} أقساط بحاجة للمتابعة`,
      targetTab: 'payments' as NavigationTab,
      alert: stats.overdueCount > 0,
    },
  ];

  const getContractNumber = (contractId: string) =>
    contracts.find((c) => c.id === contractId)?.number ?? '—';

  const getClientNameForContract = (contractId: string) => {
    const ct = contracts.find((c) => c.id === contractId);
    if (!ct) return '—';
    return clients.find((cl) => cl.id === ct.clientId)?.name ?? '—';
  };

  return (
    <div className="space-y-8">
      {/* Editorial Summary Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--brand-border)]">
        <div>
          <p className="text-xs font-medium text-[var(--brand-muted)]">
            نظرة عامة على عمليات {settings.name}
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--brand-ink)] mt-1">
            مؤشرات الأداء والتحصيل
          </h2>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {can('properties.create') && (
            <button
              type="button"
              onClick={onQuickAddProperty}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-ink)] hover:border-[var(--brand-accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>عقار جديد</span>
            </button>
          )}
          {can('clients.create') && (
            <button
              type="button"
              onClick={onQuickAddClient}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-ink)] hover:border-[var(--brand-accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>عميل جديد</span>
            </button>
          )}
          {can('contracts.create') && (
            <button
              type="button"
              onClick={onQuickAddContract}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-ink)] hover:border-[var(--brand-accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>إنشاء عقد</span>
            </button>
          )}
          {can('payments.create') && (
            <button
              type="button"
              onClick={onQuickRecordPayment}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
              style={{backgroundColor: 'var(--brand-primary)'}}
            >
              <CreditCard className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>تسجيل دفعة</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Grid (6 concise metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiCards.map((card) => {
          const allowed = canViewTab(card.targetTab);
          if (!allowed) {
            return (
              <div
                key={card.label}
                className="text-right rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--brand-muted)]">
                    {card.label}
                  </span>
                </div>
                <div
                  className={`font-display font-bold text-2xl sm:text-[26px] mt-2 tabular-nums ${
                    card.alert ? 'text-red-800' : 'text-[var(--brand-ink)]'
                  }`}
                >
                  {card.value}
                </div>
                <div className="text-xs text-[var(--brand-muted)] mt-1.5 tabular-nums">
                  {card.sub}
                </div>
              </div>
            );
          }

          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.targetTab)}
              className="text-right rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 hover:border-[var(--brand-accent)] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--brand-muted)]">
                  {card.label}
                </span>
                <ArrowUpLeft className="w-4 h-4 text-[var(--brand-muted)]/60 group-hover:text-[var(--brand-accent)] transition-colors" />
              </div>
              <div
                className={`font-display font-bold text-2xl sm:text-[26px] mt-2 tabular-nums ${
                  card.alert ? 'text-red-800' : 'text-[var(--brand-ink)]'
                }`}
              >
                {card.value}
              </div>
              <div className="text-xs text-[var(--brand-muted)] mt-1.5 tabular-nums">
                {card.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Two-Column Operational Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Overdue & Actionable Installments */}
        <section className="lg:col-span-7 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--brand-border-subtle)] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-[var(--brand-ink)]">
                الدفعات المتأخرة والمطلوب تحصيلها
              </h3>
              <p className="text-xs text-[var(--brand-muted)] mt-0.5">
                متابعة فورية للأقساط المستحقة والمتأخرة
              </p>
            </div>
            {canViewTab('payments') && (
              <button
                type="button"
                onClick={() => onNavigate('payments')}
                className="text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:underline"
                style={{color: 'var(--brand-accent)'}}
              >
                عرض الكل
              </button>
            )}
          </div>

          {stats.overdueList.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--brand-muted)]">
              لا توجد دفعات متأخرة حالياً — جميع الأقساط منتظمة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--brand-border-subtle)] text-xs text-[var(--brand-muted)] bg-[var(--brand-canvas)]/60">
                    <th className="py-3 px-5 text-right font-semibold">القسط / العقد</th>
                    <th className="py-3 px-4 text-right font-semibold">العميل</th>
                    <th className="py-3 px-4 text-right font-semibold">الاستحقاق</th>
                    <th className="py-3 px-5 text-left font-semibold">المتبقي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--brand-border-subtle)]">
                  {stats.overdueList.map((inst) => (
                    <tr
                      key={inst.id}
                      className="hover:bg-[var(--brand-canvas)]/70 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-[var(--brand-ink)]">
                          {inst.label}
                        </div>
                        <div className="text-xs text-[var(--brand-muted)] font-mono-num mt-0.5">
                          {getContractNumber(inst.contractId)} ·{' '}
                          <span className="text-red-700 font-sans">
                            {INSTALLMENT_STATUS_LABELS[inst.status]}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--brand-ink)]/85">
                        {getClientNameForContract(inst.contractId)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--brand-muted)] tabular-nums whitespace-nowrap">
                        {formatDateArabic(inst.dueDate)}
                      </td>
                      <td className="py-3.5 px-5 text-left font-semibold text-red-800 tabular-nums whitespace-nowrap">
                        {formatMoney(inst.amount - inst.paidAmount, inst.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Portfolio Distribution */}
        <section className="lg:col-span-5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <h3 className="font-display font-bold text-base text-[var(--brand-ink)]">
            توزيع حالات المحفظة
          </h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5 mb-5">
            نظرة تفصيلية على حالة العقارات المسجلة ({properties.length})
          </p>

          <div className="space-y-4">
            {statusBreakdown.map((item) => (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--brand-ink)]">
                    {item.label}
                  </span>
                  <span className="text-[var(--brand-muted)] tabular-nums">
                    {item.count} عقار · {item.pct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--brand-surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor:
                        item.key === 'for_sale'
                          ? 'var(--brand-accent)'
                          : item.key === 'for_rent'
                            ? 'var(--brand-primary)'
                            : item.key === 'reserved'
                              ? '#b45309'
                              : item.key === 'sold'
                                ? '#166534'
                                : '#64748b',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--brand-border-subtle)]">
          <h3 className="font-display font-bold text-base text-[var(--brand-ink)]">
            أحدث الأنشطة في المكتب
          </h3>
        </div>
        <div className="divide-y divide-[var(--brand-border-subtle)]">
          {activities.slice(0, 6).map((act) => (
            <div
              key={act.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
            >
              <div className="min-w-0">
                <span className="font-semibold text-[var(--brand-ink)]">
                  {act.operatorName}
                </span>
                <span className="text-[var(--brand-muted)] mx-2">—</span>
                <span className="text-[var(--brand-ink)]/85">{act.action}</span>
                {act.entityLabel && (
                  <span className="text-xs text-[var(--brand-muted)] mr-2">
                    ({act.entityLabel})
                  </span>
                )}
              </div>
              <span className="text-xs text-[var(--brand-muted)] tabular-nums shrink-0 whitespace-nowrap">
                {formatDateTimeArabic(act.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
