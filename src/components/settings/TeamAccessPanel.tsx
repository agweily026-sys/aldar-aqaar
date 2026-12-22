import React, {useMemo, useState} from 'react';
import {
  Check,
  Lock,
  Minus,
  RotateCcw,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {
  PERMISSION_GROUPS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  getRolePermissions,
  isOwnerOnlyPermission,
} from '../../services/permissions';
import {
  Operator,
  OperatorPermissionOverrides,
  OperatorRole,
  Permission,
} from '../../types';
import {Modal} from '../common/Modal';

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-sm focus:border-[var(--brand-accent)] focus:outline-none';

const ALL_ROLES: OperatorRole[] = ['owner', 'manager', 'agent', 'accountant'];

function countOverrides(overrides?: OperatorPermissionOverrides): {
  granted: number;
  revoked: number;
  total: number;
} {
  const granted = overrides?.grant?.length ?? 0;
  const revoked = overrides?.revoke?.length ?? 0;
  return {granted, revoked, total: granted + revoked};
}

function buildEffectiveDraft(
  operator: Operator,
  rolePermissions?: Partial<Record<OperatorRole, Permission[]>>,
): Set<Permission> {
  const base = getRolePermissions(operator.role, rolePermissions);
  const set = new Set<Permission>(base);
  for (const p of operator.customPermissions?.grant ?? []) {
    if (!isOwnerOnlyPermission(p)) set.add(p);
  }
  for (const p of operator.customPermissions?.revoke ?? []) {
    set.delete(p);
  }
  return set;
}

function computeOverridesFromDraft(
  roleBase: Permission[],
  draft: Set<Permission>,
): OperatorPermissionOverrides | undefined {
  const baseSet = new Set<Permission>(roleBase);
  const grant: Permission[] = [];
  const revoke: Permission[] = [];

  for (const p of draft) {
    if (!isOwnerOnlyPermission(p) && !baseSet.has(p)) {
      grant.push(p);
    }
  }
  for (const p of baseSet) {
    if (!isOwnerOnlyPermission(p) && !draft.has(p)) {
      revoke.push(p);
    }
  }

  if (grant.length === 0 && revoke.length === 0) return undefined;
  return {
    grant: grant.length > 0 ? grant : undefined,
    revoke: revoke.length > 0 ? revoke : undefined,
  };
}

export const TeamAccessPanel: React.FC = () => {
  const {
    operators,
    activeOperator,
    isOwnerSession,
    rolePermissions,
    addOperator,
    updateOperator,
    toggleOperatorActive,
    impersonateOperator,
    toggleRolePermission,
    resetRolePermissions,
    setOperatorPermissionOverrides,
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<OperatorRole>('agent');
  const [pin, setPin] = useState('5000');

  // Per-operator permissions modal state
  const [editingPermissionsFor, setEditingPermissionsFor] =
    useState<Operator | null>(null);
  const [draftPermissions, setDraftPermissions] = useState<Set<Permission>>(
    new Set(),
  );

  const hasCustomRoleMatrix = Boolean(
    rolePermissions && Object.keys(rolePermissions).length > 0,
  );

  const editingRoleBase = useMemo(() => {
    if (!editingPermissionsFor) return [];
    return getRolePermissions(editingPermissionsFor.role, rolePermissions);
  }, [editingPermissionsFor, rolePermissions]);

  const draftOverridesSummary = useMemo(() => {
    if (!editingPermissionsFor) return {granted: 0, revoked: 0, total: 0};
    return countOverrides(
      computeOverridesFromDraft(editingRoleBase, draftPermissions),
    );
  }, [editingPermissionsFor, editingRoleBase, draftPermissions]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    addOperator({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      title: title.trim() || ROLE_LABELS[role],
      role,
      pin: pin.trim() || '1234',
      active: true,
    });
    setName('');
    setEmail('');
    setPhone('');
    setTitle('');
    setRole('agent');
    setPin('5000');
  };

  const openMemberPermissions = (op: Operator) => {
    if (op.role === 'owner') return;
    setEditingPermissionsFor(op);
    setDraftPermissions(buildEffectiveDraft(op, rolePermissions));
  };

  const closeMemberPermissions = () => {
    setEditingPermissionsFor(null);
    setDraftPermissions(new Set());
  };

  const toggleDraftPermission = (permission: Permission) => {
    if (isOwnerOnlyPermission(permission)) return;
    setDraftPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) {
        next.delete(permission);
      } else {
        next.add(permission);
      }
      return next;
    });
  };

  const resetDraftToRoleDefaults = () => {
    if (!editingPermissionsFor) return;
    setDraftPermissions(new Set(editingRoleBase));
  };

  const saveMemberPermissions = () => {
    if (!editingPermissionsFor) return;
    const overrides = computeOverridesFromDraft(editingRoleBase, draftPermissions);
    setOperatorPermissionOverrides(editingPermissionsFor.id, overrides);
    closeMemberPermissions();
  };

  return (
    <div className="space-y-6">
      {/* Add Operator */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-4"
      >
        <div>
          <h3 className="font-display font-bold text-base">
            إضافة مشغّل جديد للفريق
          </h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5">
            لا يتطلب العمل على النظام حساب المالك؛ يمكن لكل عضو تسجيل الدخول
            برمز PIN والعمل ضمن الصلاحيات التي تحددها له.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="الاسم الكامل *"
            className={INPUT_CLASS}
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="البريد الإلكتروني الوظيفي *"
            className={INPUT_CLASS}
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="رقم الموبايل"
            className={INPUT_CLASS}
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="المسمى الوظيفي"
            className={INPUT_CLASS}
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as OperatorRole)}
            className={INPUT_CLASS}
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="رمز الدخول PIN"
            className={`${INPUT_CLASS} font-mono-num`}
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-[var(--brand-muted)]">
            {ROLE_DESCRIPTIONS[role]}
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            <UserPlus className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>إضافة عضو</span>
          </button>
        </div>
      </form>

      {/* Operators List */}
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--brand-border-subtle)] flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-base">
              أعضاء الفريق والمشغّلون ({operators.length})
            </h3>
            <p className="text-xs text-[var(--brand-muted)] mt-0.5">
              يمكنك تغيير دور أي عضو أو تخصيص صلاحياته الفردية باستثناء
              صلاحيات الإدارة الحصرية للمالك.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-xs text-[var(--brand-muted)]">
                <th className="py-3 px-5 text-right font-semibold">العضو</th>
                <th className="py-3 px-4 text-right font-semibold">الدور الوظيفي</th>
                <th className="py-3 px-4 text-right font-semibold">رمز الدخول</th>
                <th className="py-3 px-4 text-right font-semibold">الحالة</th>
                <th className="py-3 px-5 text-center font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-border-subtle)]">
              {operators.map((op) => {
                const isCurrent = op.id === activeOperator.id;
                const overrideStats = countOverrides(op.customPermissions);
                return (
                  <tr
                    key={op.id}
                    className={!op.active ? 'opacity-60 bg-[var(--brand-canvas)]/40' : ''}
                  >
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-[var(--brand-ink)]">
                        {op.name}
                        {isCurrent && (
                          <span
                            className="mr-2 text-[11px] font-semibold"
                            style={{color: 'var(--brand-accent)'}}
                          >
                            · الحساب النشط
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--brand-muted)]">
                        {op.email}
                      </div>
                      {op.role !== 'owner' && overrideStats.total > 0 && (
                        <div className="text-[11px] font-medium mt-1 text-[var(--brand-accent)] font-mono-num">
                          صلاحيات مخصصة
                          {overrideStats.granted > 0 &&
                            ` · +${overrideStats.granted} ممنوحة`}
                          {overrideStats.revoked > 0 &&
                            ` · -${overrideStats.revoked} ملغاة`}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={op.role}
                        onChange={(e) =>
                          updateOperator(op.id, {
                            role: e.target.value as OperatorRole,
                          })
                        }
                        className="rounded-lg border border-[var(--brand-border)] bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-[var(--brand-accent)] focus:outline-none"
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-[var(--brand-muted)]">
                      {op.pin}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {op.active ? (
                        <span className="text-emerald-800">نشط</span>
                      ) : (
                        <span className="text-red-700">موقوف</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        {op.role !== 'owner' && (
                          <button
                            type="button"
                            onClick={() => openMemberPermissions(op)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] cursor-pointer whitespace-nowrap transition-colors"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                            <span>تخصيص الصلاحيات</span>
                          </button>
                        )}
                        {isOwnerSession &&
                          activeOperator.role === 'owner' &&
                          op.active &&
                          !isCurrent && (
                            <button
                              type="button"
                              onClick={() => impersonateOperator(op.id)}
                              className="px-2.5 py-1 rounded-lg border border-[var(--brand-border)] text-xs font-semibold hover:border-[var(--brand-accent)] cursor-pointer whitespace-nowrap"
                            >
                              تجربة الحساب
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => toggleOperatorActive(op.id)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--brand-border)] text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-ink)] cursor-pointer whitespace-nowrap"
                        >
                          {op.active ? 'تعطيل' : 'تفعيل'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Permissions Matrix */}
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--brand-border-subtle)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base">
              مصفوفة الصلاحيات التفاعلية حسب الدور
            </h3>
            <p className="text-xs text-[var(--brand-muted)] mt-0.5">
              اضغط على أي خانة لتفعيل الصلاحية أو إيقافها لجميع أعضاء الدور فوراً.
              الصلاحيات الإدارية الحساسة تظل حصرية للمالك.
            </p>
          </div>
          <button
            type="button"
            onClick={resetRolePermissions}
            disabled={!hasCustomRoleMatrix}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الصلاحيات الافتراضية</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-[var(--brand-muted)]">
                <th className="py-3 px-5 text-right font-semibold min-w-[220px]">
                  الصلاحية
                </th>
                {ALL_ROLES.map((r) => (
                  <th
                    key={r}
                    className="py-3 px-4 text-center font-semibold whitespace-nowrap"
                  >
                    {ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-border-subtle)]">
              {PERMISSION_GROUPS.map((group) => (
                <React.Fragment key={group.id}>
                  <tr className="bg-[var(--brand-canvas)]/55">
                    <td
                      colSpan={ALL_ROLES.length + 1}
                      className="py-2 px-5 text-[11px] font-bold text-[var(--brand-muted)]"
                    >
                      {group.title}
                    </td>
                  </tr>
                  {group.items.map((item) => (
                    <tr
                      key={item.key}
                      className="hover:bg-[var(--brand-canvas)]/30 transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-[var(--brand-ink)]">
                        {item.label}
                      </td>
                      {ALL_ROLES.map((r) => {
                        const isOwnerCol = r === 'owner';
                        const isLocked = Boolean(item.ownerOnly) && !isOwnerCol;
                        const enabled = getRolePermissions(
                          r,
                          rolePermissions,
                        ).includes(item.key);

                        return (
                          <td key={r} className="py-2.5 px-4 text-center">
                            {isOwnerCol ? (
                              <span
                                className="inline-flex w-7 h-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"
                                title="صلاحية دائمة للمالك"
                              >
                                <Check className="w-4 h-4" />
                              </span>
                            ) : isLocked ? (
                              <span
                                className="inline-flex w-7 h-7 items-center justify-center rounded-lg text-[var(--brand-muted)]/55"
                                title="حصرية للمالك — محمية على مستوى الخادم"
                              >
                                <Lock className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleRolePermission(r, item.key)}
                                aria-pressed={enabled}
                                aria-label={`${enabled ? 'إلغاء' : 'منح'} صلاحية ${item.label} لدور ${ROLE_LABELS[r]}`}
                                title={
                                  enabled
                                    ? 'مفعّلة — اضغط لإيقافها'
                                    : 'موقوفة — اضغط لتفعيلها'
                                }
                                className={`inline-flex w-7 h-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                                  enabled
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-white border-[var(--brand-border)] text-[var(--brand-muted)]/50 hover:border-[var(--brand-accent)] hover:text-[var(--brand-ink)]'
                                }`}
                              >
                                {enabled ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <Minus className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Operator Permissions Modal */}
      <Modal
        open={Boolean(editingPermissionsFor)}
        onClose={closeMemberPermissions}
        title="تخصيص صلاحيات العضو"
        subtitle={
          editingPermissionsFor
            ? `${editingPermissionsFor.name} · ${ROLE_LABELS[editingPermissionsFor.role]}`
            : undefined
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeMemberPermissions}
              className="px-4 py-2 rounded-lg border border-[var(--brand-border)] text-sm font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-ink)] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={saveMemberPermissions}
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
              style={{backgroundColor: 'var(--brand-primary)'}}
            >
              حفظ الصلاحيات
            </button>
          </>
        }
      >
        {editingPermissionsFor && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg bg-[var(--brand-canvas)] border border-[var(--brand-border-subtle)] px-4 py-3">
              <div className="text-xs text-[var(--brand-muted)] space-y-0.5">
                <div className="font-semibold text-[var(--brand-ink)]">
                  الصلاحيات الفعّالة حالياً:{' '}
                  <span className="font-mono-num">{draftPermissions.size}</span>
                </div>
                <div className="font-mono-num">
                  {draftOverridesSummary.total === 0
                    ? 'مطابقة تماماً لافتراضي الدور.'
                    : `مخصصة عن افتراضي الدور · +${draftOverridesSummary.granted} ممنوحة · -${draftOverridesSummary.revoked} ملغاة`}
                </div>
              </div>
              <button
                type="button"
                onClick={resetDraftToRoleDefaults}
                disabled={draftOverridesSummary.total === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--brand-border)] bg-white text-xs font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة للوضع الافتراضي للدور</span>
              </button>
            </div>

            <div className="space-y-4">
              {PERMISSION_GROUPS.map((group) => {
                const isAdminGroup = group.items.every((i) => i.ownerOnly);
                return (
                  <div
                    key={group.id}
                    className="rounded-xl border border-[var(--brand-border-subtle)] overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-[var(--brand-canvas)]/70 border-b border-[var(--brand-border-subtle)] flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-[var(--brand-ink)]">
                        {group.title}
                      </h4>
                      {isAdminGroup && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--brand-muted)]">
                          <Lock className="w-3 h-3" />
                          <span>محمية على مستوى الخادم</span>
                        </span>
                      )}
                    </div>
                    <div className="divide-y divide-[var(--brand-border-subtle)]">
                      {group.items.map((item) => {
                        const locked = Boolean(item.ownerOnly);
                        const inRoleBase = editingRoleBase.includes(item.key);
                        const isEnabled = draftPermissions.has(item.key);
                        const isGrantedOverride =
                          !locked && isEnabled && !inRoleBase;
                        const isRevokedOverride =
                          !locked && !isEnabled && inRoleBase;

                        let sourceText = 'افتراضي الدور';
                        if (locked) {
                          sourceText = 'حصرية للمالك';
                        } else if (isGrantedOverride) {
                          sourceText = 'ممنوحة يدوياً';
                        } else if (isRevokedOverride) {
                          sourceText = 'ملغاة يدوياً';
                        }

                        return (
                          <div
                            key={item.key}
                            className="flex items-center justify-between gap-4 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[var(--brand-ink)]">
                                {item.label}
                              </div>
                              <div
                                className={`text-[11px] mt-0.5 ${
                                  isGrantedOverride
                                    ? 'text-emerald-700 font-semibold'
                                    : isRevokedOverride
                                      ? 'text-amber-700 font-semibold'
                                      : 'text-[var(--brand-muted)]'
                                }`}
                              >
                                {sourceText}
                              </div>
                            </div>

                            {locked ? (
                              <span
                                className="inline-flex w-8 h-8 items-center justify-center rounded-lg text-[var(--brand-muted)]/55 shrink-0"
                                title="حصرية للمالك"
                              >
                                <Lock className="w-4 h-4" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleDraftPermission(item.key)}
                                aria-pressed={isEnabled}
                                aria-label={`${isEnabled ? 'إلغاء' : 'منح'} ${item.label}`}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  isEnabled
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                    : 'bg-white border-[var(--brand-border)] text-[var(--brand-muted)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-ink)]'
                                }`}
                              >
                                {isEnabled ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>مسموح</span>
                                  </>
                                ) : (
                                  <>
                                    <Minus className="w-3.5 h-3.5" />
                                    <span>ممنوع</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
