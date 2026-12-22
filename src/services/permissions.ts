import {OperatorRole, Permission} from '../types';

export const ROLE_LABELS: Record<OperatorRole, string> = {
  owner: 'المالك والمدير العام',
  manager: 'مدير العمليات',
  agent: 'مستشار عقاري',
  accountant: 'محاسب مالي',
};

export const ROLE_DESCRIPTIONS: Record<OperatorRole, string> = {
  owner: 'صلاحيات كاملة تشمل الإعدادات، الهوية البيضاء، منشئ الحقول، وإدارة الفريق.',
  manager: 'إدارة كاملة للعقارات والعملاء والعقود والدفعات دون إعدادات الهوية أو حذف البيانات.',
  agent: 'إضافة وتعديل العقارات، إدارة العملاء، وصياغة مسودات العقود ونسخها.',
  accountant: 'الاطلاع على العقود، تسجيل الدفعات، إصدار سندات القبض، ومتابعة المتأخرات.',
};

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
  ],
  agent: [
    'dashboard.view',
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
    'dashboard.view',
    'properties.view',
    'clients.view',
    'contracts.view',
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

export const PERMISSION_MATRIX_LABELS: Array<{
  key: string;
  label: string;
  check: Permission;
}> = [
  {key: 'properties_rw', label: 'إضافة وتعديل العقارات', check: 'properties.create'},
  {key: 'properties_del', label: 'حذف العقارات', check: 'properties.delete'},
  {key: 'clients_rw', label: 'إدارة سجل العملاء', check: 'clients.create'},
  {key: 'contracts_rw', label: 'إنشاء ونسخ العقود', check: 'contracts.create'},
  {key: 'contracts_del', label: 'حذف العقود', check: 'contracts.delete'},
  {key: 'payments_rw', label: 'تسجيل الدفعات والسندات', check: 'payments.create'},
  {key: 'settings_brand', label: 'الهوية البيضاء ومنشئ الحقول', check: 'settings.branding'},
  {key: 'team', label: 'إدارة الفريق والصلاحيات', check: 'team.manage'},
];
