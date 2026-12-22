import React, {useState} from 'react';
import {Check, Minus, UserPlus} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {
  PERMISSION_MATRIX_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  hasPermission,
} from '../../services/permissions';
import {OperatorRole} from '../../types';

const INPUT_CLASS =
  'w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-sm focus:border-[var(--brand-accent)] focus:outline-none';

const ALL_ROLES: OperatorRole[] = ['owner', 'manager', 'agent', 'accountant'];

export const TeamAccessPanel: React.FC = () => {
  const {
    operators,
    activeOperator,
    isOwnerSession,
    addOperator,
    updateOperator,
    toggleOperatorActive,
    impersonateOperator,
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<OperatorRole>('agent');
  const [pin, setPin] = useState('5000');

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
            برمز PIN والعمل ضمن صلاحياته المحددة.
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
        <div className="px-5 py-4 border-b border-[var(--brand-border-subtle)]">
          <h3 className="font-display font-bold text-base">
            أعضاء الفريق والمشغّلون ({operators.length})
          </h3>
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
                      <div className="flex items-center justify-center gap-2">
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

      {/* Permissions Matrix */}
      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--brand-border-subtle)]">
          <h3 className="font-display font-bold text-base">
            مصفوفة الصلاحيات المعتمدة حسب الدور
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 text-[var(--brand-muted)]">
                <th className="py-3 px-5 text-right font-semibold">الصلاحية</th>
                {ALL_ROLES.map((r) => (
                  <th key={r} className="py-3 px-4 text-center font-semibold">
                    {ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-border-subtle)]">
              {PERMISSION_MATRIX_LABELS.map((row) => (
                <tr key={row.key}>
                  <td className="py-3 px-5 font-semibold text-[var(--brand-ink)]">
                    {row.label}
                  </td>
                  {ALL_ROLES.map((r) => (
                    <td key={r} className="py-3 px-4 text-center">
                      {hasPermission(r, row.check) ? (
                        <Check className="w-4 h-4 text-emerald-700 mx-auto" />
                      ) : (
                        <Minus className="w-4 h-4 text-[var(--brand-muted)]/40 mx-auto" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
