import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ActivityLogRecord,
  AgencySettings,
  AppDatabase,
  ClientRecord,
  ContractRecord,
  FieldDefinition,
  FieldEntity,
  InstallmentRecord,
  Operator,
  PaymentMethod,
  PaymentRecord,
  PropertyRecord,
} from '../types';
import {
  buildInstallmentSchedule,
  computeInstallmentStatus,
  darkenHex,
  generateId,
  hexToRgba,
  todayIso,
} from '../services/formatters';
import {DEFAULT_FIELD_SCHEMAS, createSeedDatabase} from '../services/seedData';
import {storageAdapter} from '../services/storageAdapter';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface AppStoreValue {
  db: AppDatabase;
  isLoading: boolean;
  isSignedIn: boolean;
  activeOperator: Operator;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  // Auth / Team
  signInAsOperator: (operatorId: string, pin?: string) => boolean;
  signInWithEmail: (email: string, pin: string) => {ok: boolean; error?: string};
  signOut: () => void;
  addOperator: (input: Omit<Operator, 'id' | 'createdAt'>) => void;
  updateOperator: (id: string, patch: Partial<Operator>) => void;
  toggleOperatorActive: (id: string) => void;
  // Settings / White Label
  updateSettings: (patch: Partial<AgencySettings>) => void;
  // Field Builder
  addCustomField: (
    entity: FieldEntity,
    field: Omit<FieldDefinition, 'id' | 'entity' | 'builtIn' | 'order'>,
  ) => void;
  updateField: (
    entity: FieldEntity,
    fieldId: string,
    patch: Partial<FieldDefinition>,
  ) => void;
  deleteCustomField: (entity: FieldEntity, fieldId: string) => void;
  reorderField: (
    entity: FieldEntity,
    fieldId: string,
    direction: 'up' | 'down',
  ) => void;
  resetFieldSchema: (entity: FieldEntity) => void;
  // Properties
  saveProperty: (
    input: Omit<PropertyRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      code?: string;
    },
  ) => PropertyRecord;
  deleteProperty: (id: string) => void;
  // Clients
  saveClient: (
    input: Omit<ClientRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      code?: string;
    },
  ) => ClientRecord;
  deleteClient: (id: string) => void;
  // Contracts
  saveContract: (
    input: Omit<ContractRecord, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
    options?: {generateSchedule?: boolean},
  ) => ContractRecord;
  deleteContract: (id: string) => void;
  regenerateInstallments: (contractId: string) => void;
  // Payments
  recordPayment: (input: {
    contractId: string;
    installmentId: string | null;
    amount: number;
    date: string;
    method: PaymentMethod;
    reference: string;
    notes: string;
  }) => PaymentRecord;
  // Database utilities
  exportDatabaseJson: () => string;
  importDatabaseJson: (raw: string) => Promise<void>;
  resetDatabase: () => Promise<void>;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

function makeActivity(
  operator: Operator,
  action: string,
  entity: ActivityLogRecord['entity'],
  entityLabel: string,
): ActivityLogRecord {
  return {
    id: generateId('act'),
    timestamp: new Date().toISOString(),
    operatorId: operator.id,
    operatorName: operator.name,
    action,
    entity,
    entityLabel,
  };
}

function applyPaletteToRoot(settings: AgencySettings): void {
  const root = document.documentElement;
  const {primary, accent, canvas, surface, ink, border} = settings.palette;
  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--brand-primary-hover', darkenHex(primary, 0.12));
  root.style.setProperty('--brand-accent', accent);
  root.style.setProperty('--brand-accent-hover', darkenHex(accent, 0.12));
  root.style.setProperty('--brand-accent-soft', hexToRgba(accent, 0.13));
  root.style.setProperty('--brand-canvas', canvas);
  root.style.setProperty('--brand-surface', surface);
  root.style.setProperty('--brand-ink', ink);
  root.style.setProperty('--brand-border', border);
  document.title = `${settings.name} — نظام إدارة المكتب العقاري`;
}

export const AppStoreProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const [isLoading, setIsLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      const id = generateId('tst');
      setToasts((prev) => [...prev.slice(-3), {id, text, tone}]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let mounted = true;
    storageAdapter.load().then((loaded) => {
      if (!mounted) return;
      // Re-evaluate installment overdue status based on current date
      const refreshedInstallments = loaded.installments.map((inst) => ({
        ...inst,
        status: computeInstallmentStatus(
          inst.amount,
          inst.paidAmount,
          inst.dueDate,
        ),
      }));
      setDb({...loaded, installments: refreshedInstallments});
      setIsLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    applyPaletteToRoot(db.settings);
  }, [db.settings]);

  const commit = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      void storageAdapter.save(next);
      return next;
    });
  }, []);

  const activeOperator = useMemo(() => {
    const found = db.operators.find(
      (o) => o.id === db.activeOperatorId && o.active,
    );
    return found ?? db.operators.find((o) => o.active) ?? db.operators[0];
  }, [db.operators, db.activeOperatorId]);

  const signInAsOperator = useCallback(
    (operatorId: string, pin?: string): boolean => {
      const target = db.operators.find((o) => o.id === operatorId && o.active);
      if (!target) return false;
      if (pin !== undefined && target.pin !== pin) return false;
      commit((prev) => ({
        ...prev,
        activeOperatorId: target.id,
        operators: prev.operators.map((op) =>
          op.id === target.id
            ? {...op, lastActiveAt: new Date().toISOString()}
            : op,
        ),
      }));
      setIsSignedIn(true);
      notify(`تم الدخول بحساب ${target.name}`, 'info');
      return true;
    },
    [db.operators, commit, notify],
  );

  const signInWithEmail = useCallback(
    (email: string, pin: string): {ok: boolean; error?: string} => {
      const normalized = email.trim().toLowerCase();
      const target = db.operators.find(
        (o) => o.email.toLowerCase() === normalized,
      );
      if (!target) {
        return {ok: false, error: 'البريد الإلكتروني غير مسجل في فريق العمل.'};
      }
      if (!target.active) {
        return {ok: false, error: 'هذا الحساب موقوف حالياً، تواصل مع المدير العام.'};
      }
      if (target.pin !== pin.trim()) {
        return {ok: false, error: 'رمز الدخول غير صحيح.'};
      }
      commit((prev) => ({
        ...prev,
        activeOperatorId: target.id,
        operators: prev.operators.map((op) =>
          op.id === target.id
            ? {...op, lastActiveAt: new Date().toISOString()}
            : op,
        ),
      }));
      setIsSignedIn(true);
      notify(`أهلاً بك، ${target.name}`);
      return {ok: true};
    },
    [db.operators, commit, notify],
  );

  const signOut = useCallback(() => {
    setIsSignedIn(false);
  }, []);

  const addOperator = useCallback(
    (input: Omit<Operator, 'id' | 'createdAt'>) => {
      const newOp: Operator = {
        ...input,
        id: generateId('op'),
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        operators: [...prev.operators, newOp],
        activities: [
          makeActivity(
            activeOperator,
            `إضافة مشغل جديد: ${newOp.name}`,
            'team',
            newOp.title,
          ),
          ...prev.activities,
        ].slice(0, 60),
      }));
      notify(`تمت إضافة المشغل ${newOp.name}`);
    },
    [commit, activeOperator, notify],
  );

  const updateOperator = useCallback(
    (id: string, patch: Partial<Operator>) => {
      commit((prev) => ({
        ...prev,
        operators: prev.operators.map((op) =>
          op.id === id ? {...op, ...patch} : op,
        ),
      }));
      notify('تم تحديث بيانات المشغل والصلاحيات');
    },
    [commit, notify],
  );

  const toggleOperatorActive = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.operators.find((o) => o.id === id);
        if (!target) return prev;
        const activeOwners = prev.operators.filter(
          (o) => o.role === 'owner' && o.active,
        );
        if (target.role === 'owner' && target.active && activeOwners.length <= 1) {
          notify('لا يمكن تعطيل حساب المالك الوحيد النشط.', 'error');
          return prev;
        }
        const nextActive = !target.active;
        const nextOps = prev.operators.map((o) =>
          o.id === id ? {...o, active: nextActive} : o,
        );
        let nextActiveId = prev.activeOperatorId;
        if (!nextActive && prev.activeOperatorId === id) {
          nextActiveId = nextOps.find((o) => o.active)?.id ?? id;
        }
        notify(
          nextActive
            ? `تم تفعيل حساب ${target.name}`
            : `تم إيقاف حساب ${target.name}`,
        );
        return {
          ...prev,
          activeOperatorId: nextActiveId,
          operators: nextOps,
          activities: [
            makeActivity(
              activeOperator,
              nextActive
                ? `تفعيل حساب المشغل ${target.name}`
                : `تعطيل حساب المشغل ${target.name}`,
              'team',
              target.name,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
    },
    [commit, activeOperator, notify],
  );

  const updateSettings = useCallback(
    (patch: Partial<AgencySettings>) => {
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
          palette: patch.palette
            ? {...prev.settings.palette, ...patch.palette}
            : prev.settings.palette,
          updatedAt: new Date().toISOString(),
        },
        activities: [
          makeActivity(
            activeOperator,
            'تحديث إعدادات الهوية البيضاء والبيانات الرسمية للمكتب',
            'settings',
            patch.name ?? prev.settings.name,
          ),
          ...prev.activities,
        ].slice(0, 60),
      }));
      notify('تم حفظ إعدادات الهوية بنجاح');
    },
    [commit, activeOperator, notify],
  );

  const addCustomField = useCallback(
    (
      entity: FieldEntity,
      field: Omit<FieldDefinition, 'id' | 'entity' | 'builtIn' | 'order'>,
    ) => {
      commit((prev) => {
        const current = prev.fieldSchemas[entity];
        const maxOrder = current.reduce((m, f) => Math.max(m, f.order), 0);
        const newField: FieldDefinition = {
          ...field,
          id: generateId('fld'),
          entity,
          builtIn: false,
          order: maxOrder + 1,
        };
        return {
          ...prev,
          fieldSchemas: {
            ...prev.fieldSchemas,
            [entity]: [...current, newField],
          },
          activities: [
            makeActivity(
              activeOperator,
              `إضافة حقل مخصص جديد: ${newField.label}`,
              'settings',
              entity === 'property'
                ? 'نموذج العقارات'
                : entity === 'client'
                  ? 'نموذج العملاء'
                  : 'نموذج العقود',
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify(`تمت إضافة الحقل "${field.label}" بنجاح`);
    },
    [commit, activeOperator, notify],
  );

  const updateField = useCallback(
    (
      entity: FieldEntity,
      fieldId: string,
      patch: Partial<FieldDefinition>,
    ) => {
      commit((prev) => ({
        ...prev,
        fieldSchemas: {
          ...prev.fieldSchemas,
          [entity]: prev.fieldSchemas[entity].map((f) =>
            f.id === fieldId ? {...f, ...patch} : f,
          ),
        },
      }));
    },
    [commit],
  );

  const deleteCustomField = useCallback(
    (entity: FieldEntity, fieldId: string) => {
      commit((prev) => {
        const target = prev.fieldSchemas[entity].find((f) => f.id === fieldId);
        if (!target || target.builtIn) return prev;
        return {
          ...prev,
          fieldSchemas: {
            ...prev.fieldSchemas,
            [entity]: prev.fieldSchemas[entity].filter((f) => f.id !== fieldId),
          },
        };
      });
      notify('تم حذف الحقل المخصص');
    },
    [commit, notify],
  );

  const reorderField = useCallback(
    (entity: FieldEntity, fieldId: string, direction: 'up' | 'down') => {
      commit((prev) => {
        const sorted = [...prev.fieldSchemas[entity]].sort(
          (a, b) => a.order - b.order,
        );
        const index = sorted.findIndex((f) => f.id === fieldId);
        if (index < 0) return prev;
        const swapIndex = direction === 'up' ? index - 1 : index + 1;
        if (swapIndex < 0 || swapIndex >= sorted.length) return prev;
        const temp = sorted[index];
        sorted[index] = sorted[swapIndex];
        sorted[swapIndex] = temp;
        const reindexed = sorted.map((f, i) => ({...f, order: i + 1}));
        return {
          ...prev,
          fieldSchemas: {
            ...prev.fieldSchemas,
            [entity]: reindexed,
          },
        };
      });
    },
    [commit],
  );

  const resetFieldSchema = useCallback(
    (entity: FieldEntity) => {
      commit((prev) => ({
        ...prev,
        fieldSchemas: {
          ...prev.fieldSchemas,
          [entity]: structuredClone(DEFAULT_FIELD_SCHEMAS[entity]),
        },
      }));
      notify('تمت استعادة الحقول الافتراضية للنموذج');
    },
    [commit, notify],
  );

  const saveProperty = useCallback(
    (
      input: Omit<PropertyRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'> & {
        id?: string;
        code?: string;
      },
    ): PropertyRecord => {
      const now = new Date().toISOString();
      let saved!: PropertyRecord;
      commit((prev) => {
        if (input.id) {
          const existing = prev.properties.find((p) => p.id === input.id);
          if (existing) {
            saved = {
              ...existing,
              ...input,
              id: existing.id,
              code: input.code || existing.code,
              createdAt: existing.createdAt,
              updatedAt: now,
            };
            return {
              ...prev,
              properties: prev.properties.map((p) =>
                p.id === saved.id ? saved : p,
              ),
              activities: [
                makeActivity(
                  activeOperator,
                  `تحديث بيانات العقار ${saved.code}`,
                  'property',
                  saved.title,
                ),
                ...prev.activities,
              ].slice(0, 60),
            };
          }
        }
        const seq = prev.properties.length + 1;
        saved = {
          ...input,
          id: generateId('pr'),
          code:
            input.code ||
            `PR-${new Date().getFullYear()}-${String(seq).padStart(2, '0')}`,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          properties: [saved, ...prev.properties],
          activities: [
            makeActivity(
              activeOperator,
              `إضافة عقار جديد (${saved.code})`,
              'property',
              saved.title,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify(input.id ? 'تم تحديث بيانات العقار' : 'تمت إضافة العقار بنجاح');
      return saved;
    },
    [commit, activeOperator, notify],
  );

  const deleteProperty = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.properties.find((p) => p.id === id);
        if (!target) return prev;
        return {
          ...prev,
          properties: prev.properties.filter((p) => p.id !== id),
          activities: [
            makeActivity(
              activeOperator,
              `حذف العقار ${target.code}`,
              'property',
              target.title,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify('تم حذف العقار من المحفظة');
    },
    [commit, activeOperator, notify],
  );

  const saveClient = useCallback(
    (
      input: Omit<ClientRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'> & {
        id?: string;
        code?: string;
      },
    ): ClientRecord => {
      const now = new Date().toISOString();
      let saved!: ClientRecord;
      commit((prev) => {
        if (input.id) {
          const existing = prev.clients.find((c) => c.id === input.id);
          if (existing) {
            saved = {
              ...existing,
              ...input,
              id: existing.id,
              code: input.code || existing.code,
              createdAt: existing.createdAt,
              updatedAt: now,
            };
            return {
              ...prev,
              clients: prev.clients.map((c) =>
                c.id === saved.id ? saved : c,
              ),
              activities: [
                makeActivity(
                  activeOperator,
                  `تحديث ملف العميل ${saved.code}`,
                  'client',
                  saved.name,
                ),
                ...prev.activities,
              ].slice(0, 60),
            };
          }
        }
        const nextNum = 101 + prev.clients.length;
        saved = {
          ...input,
          id: generateId('cl'),
          code: input.code || `CL-${nextNum}`,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          clients: [saved, ...prev.clients],
          activities: [
            makeActivity(
              activeOperator,
              `تسجيل عميل جديد (${saved.code})`,
              'client',
              saved.name,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify(input.id ? 'تم تحديث بيانات العميل' : 'تمت إضافة العميل بنجاح');
      return saved;
    },
    [commit, activeOperator, notify],
  );

  const deleteClient = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.clients.find((c) => c.id === id);
        if (!target) return prev;
        return {
          ...prev,
          clients: prev.clients.filter((c) => c.id !== id),
          activities: [
            makeActivity(
              activeOperator,
              `حذف ملف العميل ${target.code}`,
              'client',
              target.name,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify('تم حذف العميل');
    },
    [commit, activeOperator, notify],
  );

  const saveContract = useCallback(
    (
      input: Omit<ContractRecord, 'id' | 'createdAt' | 'updatedAt'> & {
        id?: string;
      },
      options?: {generateSchedule?: boolean},
    ): ContractRecord => {
      const now = new Date().toISOString();
      let saved!: ContractRecord;
      commit((prev) => {
        const isUpdate = Boolean(
          input.id && prev.contracts.some((c) => c.id === input.id),
        );
        if (isUpdate && input.id) {
          const existing = prev.contracts.find((c) => c.id === input.id)!;
          saved = {
            ...existing,
            ...input,
            id: existing.id,
            createdAt: existing.createdAt,
            updatedAt: now,
          };
          const nextContracts = prev.contracts.map((c) =>
            c.id === saved.id ? saved : c,
          );
          const nextInstallments = options?.generateSchedule
            ? [
                ...prev.installments.filter((i) => i.contractId !== saved.id),
                ...buildInstallmentSchedule({
                  contractId: saved.id,
                  totalAmount: saved.totalAmount,
                  depositAmount: saved.depositAmount,
                  currency: saved.currency,
                  startDate: saved.startDate,
                  frequency: saved.paymentFrequency,
                  count: saved.installmentCount,
                }),
              ]
            : prev.installments;
          return {
            ...prev,
            contracts: nextContracts,
            installments: nextInstallments,
            activities: [
              makeActivity(
                activeOperator,
                `تعديل العقد رقم ${saved.number}`,
                'contract',
                saved.number,
              ),
              ...prev.activities,
            ].slice(0, 60),
          };
        }

        const newId = generateId('ct');
        saved = {
          ...input,
          id: newId,
          createdAt: now,
          updatedAt: now,
        };
        const generated =
          options?.generateSchedule !== false
            ? buildInstallmentSchedule({
                contractId: saved.id,
                totalAmount: saved.totalAmount,
                depositAmount: saved.depositAmount,
                currency: saved.currency,
                startDate: saved.startDate,
                frequency: saved.paymentFrequency,
                count: saved.installmentCount,
              })
            : [];

        const actionText = saved.parentContractId
          ? `نسخ عقد جديد (${saved.number}) كمسودة/تجديد`
          : `إنشاء عقد جديد (${saved.number})`;

        return {
          ...prev,
          contracts: [saved, ...prev.contracts],
          installments: [...prev.installments, ...generated],
          activities: [
            makeActivity(activeOperator, actionText, 'contract', saved.number),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify(
        input.parentContractId && !input.id
          ? `تم نسخ العقد بنجاح برقم ${input.number}`
          : input.id
            ? 'تم تحديث بيانات العقد'
            : `تم إنشاء العقد ${input.number} وجدولة الدفعات`,
      );
      return saved;
    },
    [commit, activeOperator, notify],
  );

  const deleteContract = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.contracts.find((c) => c.id === id);
        if (!target) return prev;
        return {
          ...prev,
          contracts: prev.contracts.filter((c) => c.id !== id),
          installments: prev.installments.filter((i) => i.contractId !== id),
          payments: prev.payments.filter((p) => p.contractId !== id),
          activities: [
            makeActivity(
              activeOperator,
              `حذف العقد ${target.number}`,
              'contract',
              target.number,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify('تم حذف العقد وجدول الأقساط المرتبط به');
    },
    [commit, activeOperator, notify],
  );

  const regenerateInstallments = useCallback(
    (contractId: string) => {
      commit((prev) => {
        const contract = prev.contracts.find((c) => c.id === contractId);
        if (!contract) return prev;
        const schedule = buildInstallmentSchedule({
          contractId: contract.id,
          totalAmount: contract.totalAmount,
          depositAmount: contract.depositAmount,
          currency: contract.currency,
          startDate: contract.startDate,
          frequency: contract.paymentFrequency,
          count: contract.installmentCount,
        });
        return {
          ...prev,
          installments: [
            ...prev.installments.filter((i) => i.contractId !== contractId),
            ...schedule,
          ],
          activities: [
            makeActivity(
              activeOperator,
              `إعادة توليد جدول الأقساط للعقد ${contract.number}`,
              'payment',
              contract.number,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify('تم توليد جدول الأقساط تلقائياً من العقد');
    },
    [commit, activeOperator, notify],
  );

  const recordPayment = useCallback(
    (input: {
      contractId: string;
      installmentId: string | null;
      amount: number;
      date: string;
      method: PaymentMethod;
      reference: string;
      notes: string;
    }): PaymentRecord => {
      const now = new Date().toISOString();
      let created!: PaymentRecord;
      commit((prev) => {
        const contract = prev.contracts.find((c) => c.id === input.contractId);
        if (!contract) return prev;
        const receiptNum = `RC-${new Date().getFullYear()}-${String(prev.payments.length + 1).padStart(3, '0')}`;
        created = {
          id: generateId('pay'),
          receiptNumber: receiptNum,
          contractId: input.contractId,
          installmentId: input.installmentId,
          clientId: contract.clientId,
          amount: Math.max(0, input.amount),
          currency: contract.currency,
          date: input.date || todayIso(),
          method: input.method,
          reference: input.reference,
          receivedByOperatorId: activeOperator.id,
          notes: input.notes,
          createdAt: now,
        };

        let nextInstallments: InstallmentRecord[] = prev.installments;
        if (input.installmentId) {
          nextInstallments = prev.installments.map((inst) => {
            if (inst.id !== input.installmentId) return inst;
            const nextPaid = Math.min(inst.amount, inst.paidAmount + created.amount);
            return {
              ...inst,
              paidAmount: nextPaid,
              status: computeInstallmentStatus(
                inst.amount,
                nextPaid,
                inst.dueDate,
              ),
            };
          });
        } else {
          // Apply payment sequentially across oldest unpaid installments of the contract
          let remainingToApply = created.amount;
          const orderedIds = prev.installments
            .filter((i) => i.contractId === contract.id && i.status !== 'paid')
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .map((i) => i.id);
          const appliedMap = new Map<string, number>();
          for (const iid of orderedIds) {
            if (remainingToApply <= 0) break;
            const inst = prev.installments.find((i) => i.id === iid)!;
            const due = Math.max(0, inst.amount - inst.paidAmount);
            const take = Math.min(due, remainingToApply);
            appliedMap.set(iid, take);
            remainingToApply -= take;
          }
          nextInstallments = prev.installments.map((inst) => {
            const add = appliedMap.get(inst.id);
            if (!add) return inst;
            const nextPaid = inst.paidAmount + add;
            return {
              ...inst,
              paidAmount: nextPaid,
              status: computeInstallmentStatus(
                inst.amount,
                nextPaid,
                inst.dueDate,
              ),
            };
          });
        }

        return {
          ...prev,
          installments: nextInstallments,
          payments: [created, ...prev.payments],
          activities: [
            makeActivity(
              activeOperator,
              `تسجيل دفعة وإصدار سند قبض ${created.receiptNumber}`,
              'payment',
              contract.number,
            ),
            ...prev.activities,
          ].slice(0, 60),
        };
      });
      notify(`تم تسجيل الدفعة وإصدار السند بنجاح`);
      return created;
    },
    [commit, activeOperator, notify],
  );

  const exportDatabaseJson = useCallback(() => {
    return storageAdapter.exportJson(db);
  }, [db]);

  const importDatabaseJson = useCallback(
    async (raw: string) => {
      const imported = await storageAdapter.importJson(raw);
      setDb(imported);
      notify('تم استيراد النسخة الاحتياطية بنجاح');
    },
    [notify],
  );

  const resetDatabase = useCallback(async () => {
    const seed = await storageAdapter.reset();
    setDb(seed);
    notify('تمت استعادة البيانات التجريبية الافتراضية');
  }, [notify]);

  const value = useMemo<AppStoreValue>(
    () => ({
      db,
      isLoading,
      isSignedIn,
      activeOperator,
      toasts,
      notify,
      dismissToast,
      signInAsOperator,
      signInWithEmail,
      signOut,
      addOperator,
      updateOperator,
      toggleOperatorActive,
      updateSettings,
      addCustomField,
      updateField,
      deleteCustomField,
      reorderField,
      resetFieldSchema,
      saveProperty,
      deleteProperty,
      saveClient,
      deleteClient,
      saveContract,
      deleteContract,
      regenerateInstallments,
      recordPayment,
      exportDatabaseJson,
      importDatabaseJson,
      resetDatabase,
    }),
    [
      db,
      isLoading,
      isSignedIn,
      activeOperator,
      toasts,
      notify,
      dismissToast,
      signInAsOperator,
      signInWithEmail,
      signOut,
      addOperator,
      updateOperator,
      toggleOperatorActive,
      updateSettings,
      addCustomField,
      updateField,
      deleteCustomField,
      reorderField,
      resetFieldSchema,
      saveProperty,
      deleteProperty,
      saveClient,
      deleteClient,
      saveContract,
      deleteContract,
      regenerateInstallments,
      recordPayment,
      exportDatabaseJson,
      importDatabaseJson,
      resetDatabase,
    ],
  );

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
};

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
