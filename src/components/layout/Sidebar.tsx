import React from 'react';
import {
  Building2,
  ChevronLeft,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {useAgencySettings} from '../../context/AgencySettingsContext';
import {useAuth} from '../../context/AuthContext';
import {ROLE_LABELS} from '../../services/permissions';
import {NavigationTab} from '../../types';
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
}> = [
  {id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard},
  {id: 'properties', label: 'العقارات', icon: Building2},
  {id: 'clients', label: 'العملاء', icon: Users},
  {id: 'contracts', label: 'العقود', icon: FileText},
  {id: 'payments', label: 'الدفعات والأقساط', icon: CreditCard},
  {id: 'settings', label: 'الإعدادات والصلاحيات', icon: Settings},
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const {settings} = useAgencySettings();
  const {
    activeOperator,
    operators,
    isOwnerSession,
    isImpersonating,
    canViewTab,
    impersonateOperator,
    stopImpersonating,
    signOut,
  } = useAuth();

  // Strictly show ONLY tabs permitted for the active role
  const visibleItems = NAV_ITEMS.filter((item) => canViewTab(item.id));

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
              {settings.city} · ترخيص {settings.licenseNumber}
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
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 flex flex-col gap-1"
        aria-label="القائمة الرئيسية"
      >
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
              className={`group w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-[var(--brand-ink)]/80 hover:bg-[var(--brand-surface-muted)] hover:text-[var(--brand-ink)]'
              }`}
              style={
                isActive ? {backgroundColor: 'var(--brand-primary)'} : undefined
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

      {/* Active Operator Footer */}
      <div className="p-4 border-t border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/60 space-y-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[var(--brand-ink)] truncate">
            {activeOperator.name}
          </div>
          <div className="text-[11px] text-[var(--brand-muted)] truncate mt-0.5">
            {ROLE_LABELS[activeOperator.role]}
          </div>
        </div>

        {/* Owner-Only Quick Operator Switcher */}
        {isOwnerSession && (
          <div className="space-y-2 pt-2 border-t border-[var(--brand-border-subtle)]">
            <label
              htmlFor="owner-quick-switch"
              className="block text-[11px] font-medium text-[var(--brand-muted)]"
            >
              تبديل سريع للمشغّل
            </label>
            <select
              id="owner-quick-switch"
              value={activeOperator.id}
              onChange={(e) => impersonateOperator(e.target.value)}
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

            {isImpersonating && (
              <button
                type="button"
                onClick={stopImpersonating}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-ink)] hover:opacity-90 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                <span>العودة لحساب المالك</span>
              </button>
            )}
          </div>
        )}

        {/* Prominent Logout Button Visible to ALL Roles */}
        <button
          type="button"
          onClick={signOut}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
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
