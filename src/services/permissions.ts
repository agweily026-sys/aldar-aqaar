import {NavigationTab, OperatorRole, Permission, SettingsSubTab} from '../types';

export const ROLE_LABELS: Record<OperatorRole, string> = {
  owner: 'المالك والمدير العام',
  manager: 'مدير العمليات',
  agent: 'مستشار عقاري',
  accountant: 'محاسب مالي',
};

export const ROLE_DESCRIPTIONS: Record<OperatorRole, string> = {
  owner: 'صلاحيات كاملة تشمل لوحة الإدارة والإعدادات والصلاحيات والتبديل السريع بين المشغّلين.',
  manager: 'الوصول إلى لوحة التحكم والعقود فقط (بدون الإعدادات أو التبديل السريع).',
  agent: 'الوصول إلى العقارات والعملاء والعقود فقط.',
  accountant: 'الوصول إلى الدفعات والأقساط وسندات القبض فقط.',
};

/**
 * Strict navigation tabs allowed per role.
 * - owner (1000): الإدارة كاملة + الإعدادات والصلاحيات
 * - manager (2000): لوحة التحكم / العقود فقط
 * - agent (3000): العقارات / العملاء / العقود فقط
 * - accountant (4000): الدفعات والأقساط فقط
 */
export const ROLE_ALLOWED_TABS: Record<OperatorRole, NavigationTab[]> = {
  owner: [
    'dashboard',
    'properties',
    'clients',
    'contracts',
    'payments',
    'settings',
  ],
  manager: ['dashboard', 'contracts'],
  agent: ['properties', 'clients', 'contracts'],
  accountant: ['payments'],
};

/**
 * Default landing page immediately after PIN verification.
 */
export const ROLE_DEFAULT_TAB: Record<OperatorRole, NavigationTab> = {
  owner: 'dashboard',
  manager: 'dashboard',
  agent: 'properties',
  accountant: 'payments',
};

export const OWNER_ONLY_SETTINGS_SUBTABS: SettingsSubTab[] = [
  'branding',
  'fields',
  'team',
  'storage',
];

export const ROLE_PERMISSIONS: Record<OperatorRole, Permission[]> = {
  owner: [
    'dashboard.view',
    'properties.view',
    'properties.create',
    'properties.edit',
    'properties.delete',
    'clients.view',
    'clients.create',
    'clients.edit',
    'clients.delete',
    'contracts.view',
    'contracts.create',
    'contracts.edit',
    'contracts.delete',
    'contracts.duplicate',
    'payments.view',
    'payments.create',
    'payments.receipt',
    'settings.view',
    'settings.branding',
    'settings.fields',
    'team.manage',
    'org.reset',
  ],
  manager: [
    'dashboard.view',
    'contracts.view',
    'contracts.create',
    'contracts.edit',
    'contracts.delete',
    'contracts.duplicate',
  ],
  agent: [
    'properties.view',
    'properties.create',
    'properties.edit',
    'clients.view',
    'clients.create',
    'clients.edit',
    'contracts.view',
    'contracts.create',
    'contracts.edit',
    'contracts.duplicate',
  ],
  accountant: [
    'payments.view',
    'payments.create',
    'payments.receipt',
  ],
};

export function hasPermission(
  role: OperatorRole,
  permission: Permission,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAccessTab(role: OperatorRole, tab: NavigationTab): boolean {
  return ROLE_ALLOWED_TABS[role].includes(tab);
}

export function resolveAllowedTab(
  role: OperatorRole,
  requested: NavigationTab | null | undefined,
): NavigationTab {
  if (requested && canAccessTab(role, requested)) return requested;
  return ROLE_DEFAULT_TAB[role];
}

export function parseTabFromLocation(loc: Location): NavigationTab | null {
  const validTabs: NavigationTab[] = [
    'dashboard',
    'properties',
    'clients',
    'contracts',
    'payments',
    'settings',
  ];

  // 1) Check query string (?tab=settings)
  const params = new URLSearchParams(loc.search);
  const queryTab = params.get('tab')?.toLowerCase();
  if (queryTab && validTabs.includes(queryTab as NavigationTab)) {
    return queryTab as NavigationTab;
  }

  // 2) Check hash (#settings or #/settings/branding)
  const hashClean = loc.hash.replace(/^#\/?/, '').split(/[/?]/)[0]?.toLowerCase();
  if (hashClean) {
    if (hashClean === 'branding' || hashClean === 'fields' || hashClean === 'team' || hashClean === 'storage') {
      return 'settings';
    }
    if (validTabs.includes(hashClean as NavigationTab)) {
      return hashClean as NavigationTab;
    }
  }

  // 3) Check pathname (/settings or /settings/team)
  const pathSeg = loc.pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase();
  if (pathSeg) {
    if (pathSeg === 'branding' || pathSeg === 'fields' || pathSeg === 'team' || pathSeg === 'storage') {
      return 'settings';
    }
    if (validTabs.includes(pathSeg as NavigationTab)) {
      return pathSeg as NavigationTab;
    }
  }

  return null;
}

export const PERMISSION_MATRIX_LABELS: Array<{
  key: string;
  label: string;
  check: Permission;
}> = [
  {key: 'dashboard', label: 'لوحة التحكم', check: 'dashboard.view'},
  {key: 'properties_rw', label: 'إضافة وتعديل العقارات', check: 'properties.create'},
  {key: 'properties_del', label: 'حذف العقارات', check: 'properties.delete'},
  {key: 'clients_rw', label: 'إدارة سجل العملاء', check: 'clients.create'},
  {key: 'contracts_rw', label: 'إنشاء ونسخ العقود', check: 'contracts.create'},
  {key: 'contracts_del', label: 'حذف العقود', check: 'contracts.delete'},
  {key: 'payments_rw', label: 'تسجيل الدفعات والسندات', check: 'payments.create'},
  {key: 'settings_brand', label: 'الهوية البيضاء ومنشئ الحقول', check: 'settings.branding'},
  {key: 'team', label: 'إدارة الفريق والصلاحيات', check: 'team.manage'},
  {key: 'storage', label: 'التخزين والنسخ الاحتياطي', check: 'org.reset'},
];
