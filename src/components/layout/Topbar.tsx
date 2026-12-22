import React from 'react';
import {Menu, Plus} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {ROLE_LABELS} from '../../services/permissions';
import {NavigationTab} from '../../types';

interface TopbarProps {
  activeTab: NavigationTab;
  onOpenMobileMenu: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

const TAB_TITLES: Record<NavigationTab, string> = {
  dashboard: 'لوحة التحكم التنفيذية',
  properties: 'محفظة العقارات',
  clients: 'إدارة العملاء والعلاقات',
  contracts: 'العقود والاتفاقيات',
  payments: 'الدفعات وجدول الأقساط',
  settings: 'إعدادات المكتب والصلاحيات',
};

export const Topbar: React.FC<TopbarProps> = ({
  activeTab,
  onOpenMobileMenu,
  primaryActionLabel,
  onPrimaryAction,
}) => {
  const {activeOperator} = useAuth();

  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-[var(--brand-border)] bg-[var(--brand-surface)]/95 backdrop-blur-sm no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden w-10 h-10 rounded-lg border border-[var(--brand-border)] flex items-center justify-center text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] shrink-0"
          aria-label="فتح القائمة"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex items-center gap-2 text-sm">
          <h1 className="font-display font-bold text-base sm:text-lg text-[var(--brand-ink)] truncate whitespace-nowrap">
            {TAB_TITLES[activeTab]}
          </h1>
          <span
            className="hidden sm:inline text-[var(--brand-border)]"
            aria-hidden="true"
          >
            /
          </span>
          <span className="hidden sm:inline text-xs text-[var(--brand-muted)] whitespace-nowrap shrink-0">
            {activeOperator.name} · {ROLE_LABELS[activeOperator.role]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            <Plus className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>{primaryActionLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
};
