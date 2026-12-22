import {
  NavigationTab,
  Operator,
  OperatorRole,
  Permission,
  SettingsSubTab,
} from '../types';

export const ROLE_LABELS: Record<OperatorRole, string> = {
  owner: 'المالك والمدير العام',
  manager: 'مدير العمليات',
  agent: 'مستشار عقاري',
  accountant: 'محاسب مالي',
};

export const ROLE_DESCRIPTIONS: Record<OperatorRole, string> = {
  owner: 'صلاحيات كاملة تشمل لوحة الإدارة والإعدادات والصلاحيات والتبديل السريع بين المشغّلين.',
  manager: 'الوصول إلى لوحة التحكم والعقود افتراضياً (قابل للتخصيص من المالك).',
  agent: 'الوصول إلى العقارات والعملاء والعقود افتراضياً (قابل للتخصيص من المالك).',
  accountant: 'الوصول إلى الدفعات والأقساط وسندات القبض افتراضياً (قابل للتخصيص من المالك).',
};

/**
 * Security-critical permissions enforced exclusively for `owner`
 * (aligned with Cloudflare Worker 403 Forbidden server guards).
 */
export const OWNER_ONLY_PERMISSIONS: Permission[] = [
  'settings.view',
  'settings.branding',
  'settings.fields',
  'team.manage',
  'org.reset',
];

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

export const TAB_REQUIRED_PERMISSION: Record<NavigationTab, Permission> = {
  dashboard: 'dashboard.view',
  properties: 'properties.view',
  clients: 'clients.view',
  contracts: 'contracts.view',
  payments: 'payments.view',
  settings: 'settings.view',
};

export function isOwnerOnlyPermission(permission: Permission): boolean {
  return OWNER_ONLY_PERMISSIONS.includes(permission);
}

/**
 * Returns the base permission list for a role, applying any owner-configured
 * role-level customizations from `rolePermissionsOverrides`.
 */
export function getRolePermissions(
  role: OperatorRole,
  rolePermissionsOverrides?: Partial<Record<OperatorRole, Permission[]>>,
): Permission[] {
  if (role === 'owner') return [...ROLE_PERMISSIONS.owner];
  const custom = rolePermissionsOverrides?.[role];
  const base = custom ? custom : ROLE_PERMISSIONS[role];
  // Never leak owner-only permissions onto non-owner roles
  return base.filter((p) => !isOwnerOnlyPermission(p));
}

/**
 * Computes the effective permissions for a specific operator:
 * Role Permissions + operator.customPermissions.grant - operator.customPermissions.revoke
 */
export function resolveEffectivePermissions(
  operator: Pick<Operator, 'role' | 'customPermissions'>,
  rolePermissionsOverrides?: Partial<Record<OperatorRole, Permission[]>>,
): Permission[] {
  if (operator.role === 'owner') return [...ROLE_PERMISSIONS.owner];

  const set = new Set<Permission>(
    getRolePermissions(operator.role, rolePermissionsOverrides),
  );
  const overrides = operator.customPermissions;
  if (overrides?.grant) {
    for (const perm of overrides.grant) {
      if (!isOwnerOnlyPermission(perm)) set.add(perm);
    }
  }
  if (overrides?.revoke) {
    for (const perm of overrides.revoke) {
      set.delete(perm);
    }
  }
  return Array.from(set);
}

export function getAllowedTabsFromPermissions(
  role: OperatorRole,
  permissions: Permission[],
): NavigationTab[] {
  if (role === 'owner') return [...ROLE_ALLOWED_TABS.owner];
  const order: NavigationTab[] = [
    'dashboard',
    'properties',
    'clients',
    'contracts',
    'payments',
  ];
  return order.filter((tab) =>
    permissions.includes(TAB_REQUIRED_PERMISSION[tab]),
  );
}

export function getDefaultTabFromAllowed(
  role: OperatorRole,
  allowedTabs: NavigationTab[],
): NavigationTab {
  const preferred = ROLE_DEFAULT_TAB[role];
  if (allowedTabs.includes(preferred)) return preferred;
  return allowedTabs[0] ?? preferred;
}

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
  allowedTabsOverride?: NavigationTab[],
): NavigationTab {
  const allowed = allowedTabsOverride ?? ROLE_ALLOWED_TABS[role];
  if (requested && allowed.includes(requested)) return requested;
  return getDefaultTabFromAllowed(role, allowed);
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

  const params = new URLSearchParams(loc.search);
  const queryTab = params.get('tab')?.toLowerCase();
  if (queryTab && validTabs.includes(queryTab as NavigationTab)) {
    return queryTab as NavigationTab;
  }

  const hashClean = loc.hash.replace(/^#\/?/, '').split(/[/?]/)[0]?.toLowerCase();
  if (hashClean) {
    if (
      hashClean === 'branding' ||
      hashClean === 'fields' ||
      hashClean === 'team' ||
      hashClean === 'storage'
    ) {
      return 'settings';
    }
    if (validTabs.includes(hashClean as NavigationTab)) {
      return hashClean as NavigationTab;
    }
  }

  const pathSeg = loc.pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase();
  if (pathSeg) {
    if (
      pathSeg === 'branding' ||
      pathSeg === 'fields' ||
      pathSeg === 'team' ||
      pathSeg === 'storage'
    ) {
      return 'settings';
    }
    if (validTabs.includes(pathSeg as NavigationTab)) {
      return pathSeg as NavigationTab;
    }
  }

  return null;
}

export interface PermissionGroupDefinition {
  id: string;
  title: string;
  items: Array<{key: Permission; label: string; ownerOnly?: boolean}>;
}

export const PERMISSION_GROUPS: PermissionGroupDefinition[] = [
  {
    id: 'dashboard',
    title: 'لوحة التحكم',
    items: [{key: 'dashboard.view', label: 'عرض لوحة التحكم والمؤشرات'}],
  },
  {
    id: 'properties',
    title: 'العقارات',
    items: [
      {key: 'properties.view', label: 'عرض قسم العقارات'},
      {key: 'properties.create', label: 'إضافة عقارات جديدة'},
      {key: 'properties.edit', label: 'تعديل بيانات العقارات'},
      {key: 'properties.delete', label: 'حذف العقارات'},
    ],
  },
  {
    id: 'clients',
    title: 'العملاء (CRM)',
    items: [
      {key: 'clients.view', label: 'عرض سجل العملاء'},
      {key: 'clients.create', label: 'إضافة عملاء جدد'},
      {key: 'clients.edit', label: 'تعديل بيانات العملاء'},
      {key: 'clients.delete', label: 'حذف العملاء'},
    ],
  },
  {
    id: 'contracts',
    title: 'العقود',
    items: [
      {key: 'contracts.view', label: 'عرض قسم العقود'},
      {key: 'contracts.create', label: 'إنشاء عقود جديدة'},
      {key: 'contracts.edit', label: 'تعديل العقود'},
      {key: 'contracts.duplicate', label: 'نسخ العقد'},
      {key: 'contracts.delete', label: 'حذف العقود'},
    ],
  },
  {
    id: 'payments',
    title: 'الدفعات والأقساط',
    items: [
      {key: 'payments.view', label: 'عرض الدفعات والأقساط'},
      {key: 'payments.create', label: 'تسجيل دفعات وتوليد جدول الأقساط'},
      {key: 'payments.receipt', label: 'إصدار وطباعة سندات القبض'},
    ],
  },
  {
    id: 'admin',
    title: 'صلاحيات الإدارة (حصرية للمالك)',
    items: [
      {key: 'settings.view', label: 'الإعدادات والصلاحيات', ownerOnly: true},
      {key: 'settings.branding', label: 'الهوية البيضاء', ownerOnly: true},
      {key: 'settings.fields', label: 'منشئ الحقول الديناميكي', ownerOnly: true},
      {key: 'team.manage', label: 'الفريق والصلاحيات', ownerOnly: true},
      {key: 'org.reset', label: 'التخزين والنسخ الاحتياطي', ownerOnly: true},
    ],
  },
];

export const PERMISSION_MATRIX_LABELS: Array<{
  key: string;
  label: string;
  check: Permission;
  ownerOnly?: boolean;
}> = PERMISSION_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    key: item.key,
    label: item.label,
    check: item.key,
    ownerOnly: item.ownerOnly,
  })),
);
