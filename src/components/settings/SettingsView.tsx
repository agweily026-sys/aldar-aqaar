import React, {useState} from 'react';
import {Database, Palette, ShieldCheck, SlidersHorizontal} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {SettingsSubTab} from '../../types';
import {FieldBuilderPanel} from './FieldBuilderPanel';
import {StorageInfoPanel} from './StorageInfoPanel';
import {TeamAccessPanel} from './TeamAccessPanel';
import {WhiteLabelPanel} from './WhiteLabelPanel';

const TABS: Array<{
  id: SettingsSubTab;
  label: string;
  icon: React.FC<{className?: string}>;
}> = [
  {id: 'branding', label: 'الهوية البيضاء', icon: Palette},
  {id: 'fields', label: 'منشئ الحقول الديناميكي', icon: SlidersHorizontal},
  {id: 'team', label: 'الفريق والصلاحيات', icon: ShieldCheck},
  {id: 'storage', label: 'التخزين والنسخ الاحتياطي', icon: Database},
];

export const SettingsView: React.FC = () => {
  const {can, isOwnerSession, activeOperator} = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<SettingsSubTab>('branding');

  if (!isOwnerSession || activeOperator.role !== 'owner' || !can('settings.view')) {
    return (
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-12 text-center">
        <h2 className="font-display font-bold text-lg text-[var(--brand-ink)]">
          وصول مقيّد بالصلاحيات (403 Forbidden)
        </h2>
        <p className="text-sm text-[var(--brand-muted)] mt-2">
          تقتصر إعدادات الهوية البيضاء ومنشئ الحقول وإدارة الفريق والتخزين على
          المالك والمدير العام فقط.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--brand-surface-muted)] border border-[var(--brand-border-subtle)] overflow-x-auto max-w-full">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-xs'
                  : 'text-[var(--brand-muted)] hover:text-[var(--brand-ink)]'
              }`}
            >
              <Icon className="w-4 h-4 text-[var(--brand-accent)]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeSubTab === 'branding' && <WhiteLabelPanel />}
      {activeSubTab === 'fields' && <FieldBuilderPanel />}
      {activeSubTab === 'team' && <TeamAccessPanel />}
      {activeSubTab === 'storage' && <StorageInfoPanel />}
    </div>
  );
};
