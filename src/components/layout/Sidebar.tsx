import React from 'react';
import {
  Building2,
  ChevronLeft,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {ROLE_LABELS} from '../../services/permissions';
import {NavigationTab, Permission} from '../../types';
import {BrandLogo} from '../common/BrandLogo';

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavigationTab;
  label: string;
  icon: React.FC<{className?: string}>;
  permission?: Permission;
}> = [
  {id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard},
  {
    id: 'properties',
    label: 'العقارات',
    icon: Building2,
    permission: 'properties.view',
  },
  {
    id: 'clients',
    label: 'العملاء',
    icon: Users,
    permission: 'clients.view',
  },
  {
    id: 'contracts',
    label: 'العقود',
    icon: FileText,
    permission: 'contracts.view',
  },
  {
    id: 'payments',
    label: 'الدفعات والأقساط',
    icon: CreditCard,
    permission: 'payments.view',
  },
  {
    id: 'settings',
    label: 'الإعدادات والصلاحيات',
    icon: Settings,
    permission: 'settings.view',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const {settings} = useAgencySettings();
  const {activeOperator, operators, can, signInAsOperator, signOut} = useAuth();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.permission || can(item.permission),
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--brand-surface)] border-l border-[var(--brand-border)]">
      {/* Agency Identity */}
      <div className="px-5 py-5 border-b border-[var(--brand-border-subtle)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size="md" />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-[var(--brand-ink)] truncate">
              {settings.name}
            </div>
            <div className="text-[11px] text-[var(--brand-muted)] truncate mt-0.5">
              {settings.city} · رخصة {settings.licenseNumber}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:bg-[var(--brand-surface-muted)]"
          aria-label="إغلاق القائمة"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 flex flex-col gap-1" aria-label="القائمة الرئيسية">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`group w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-white'
                  : 'text-[var(--brand-ink)]/80 hover:bg-[var(--brand-surface-muted)] hover:text-[var(--brand-ink)]'
              }`}
              style={
                isActive
                  ? {backgroundColor: 'var(--brand-primary)'}
                  : undefined
              }
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive
                      ? 'text-[var(--brand-accent)]'
                      : 'text-[var(--brand-muted)] group-hover:text-[var(--brand-ink)]'
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {isActive && (
                <ChevronLeft className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Operator & Quick Switcher */}
      <div className="p-4 border-t border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/60">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--brand-ink)] truncate">
              {activeOperator.name}
            </div>
            <div className="text-[11px] text-[var(--brand-muted)] truncate">
              {ROLE_LABELS[activeOperator.role]}
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            title="تسجيل الخروج والتبديل"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-red-700 hover:bg-red-50 transition-colors shrink-0"
            aria-label="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <label className="block text-[11px] font-medium text-[var(--brand-muted)] mb-1">
          تبديل سريع للمشغّل
        </label>
        <select
          value={activeOperator.id}
          onChange={(e) => signInAsOperator(e.target.value)}
          className="w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-2 text-xs font-medium text-[var(--brand-ink)] focus:border-[var(--brand-accent)] focus:outline-none"
          aria-label="تبديل المشغل النشط"
        >
          {operators
            .filter((o) => o.active)
            .map((op) => (
              <option key={op.id} value={op.id}>
                {op.name} — {ROLE_LABELS[op.role]}
              </option>
            ))}
        </select>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-[#0f172a]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 right-0 w-[280px] max-w-[85vw] z-50 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
