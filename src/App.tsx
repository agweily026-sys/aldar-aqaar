import React, {useCallback, useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {LoginScreen} from './components/auth/LoginScreen';
import {ClientFormModal} from './components/clients/ClientFormModal';
import {ClientsView} from './components/clients/ClientsView';
import {ContractFormModal} from './components/contracts/ContractFormModal';
import {ContractPrintModal} from './components/contracts/ContractPrintModal';
import {ContractsView} from './components/contracts/ContractsView';
import {DashboardView} from './components/dashboard/DashboardView';
import {Sidebar} from './components/layout/Sidebar';
import {Topbar} from './components/layout/Topbar';
import {PaymentsView} from './components/payments/PaymentsView';
import {ReceiptPrintModal} from './components/payments/ReceiptPrintModal';
import {RecordPaymentModal} from './components/payments/RecordPaymentModal';
import {PropertiesView} from './components/properties/PropertiesView';
import {PropertyFormModal} from './components/properties/PropertyFormModal';
import {PropertySheetModal} from './components/properties/PropertySheetModal';
import {SettingsView} from './components/settings/SettingsView';
import {AppStoreProvider, useAppStore} from './context/AppStoreContext';
import {useAuth} from './context/AuthContext';
import {
  ROLE_DEFAULT_TAB,
  canAccessTab,
  parseTabFromLocation,
  resolveAllowedTab,
} from './services/permissions';
import {
  ClientRecord,
  ContractRecord,
  NavigationTab,
  PaymentRecord,
  PropertyRecord,
} from './types';

const AppShell: React.FC = () => {
  const {isLoading, toasts, dismissToast, notify} = useAppStore();
  const {isSignedIn, activeOperator, isOwnerSession, can} = useAuth();

  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Properties Modals
  const [propertyFormOpen, setPropertyFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyRecord | null>(
    null,
  );
  const [sheetProperty, setSheetProperty] = useState<PropertyRecord | null>(null);

  // Clients Modals
  const [clientFormOpen, setClientFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);

  // Contracts Modals
  const [contractFormOpen, setContractFormOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<ContractRecord | null>(
    null,
  );
  const [duplicatingContract, setDuplicatingContract] =
    useState<ContractRecord | null>(null);
  const [printingContract, setPrintingContract] =
    useState<ContractRecord | null>(null);

  // Payments Modals
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentPreset, setPaymentPreset] = useState<{
    contractId: string;
    installmentId: string;
    amount: number;
  } | null>(null);
  const [printingReceipt, setPrintingReceipt] = useState<PaymentRecord | null>(
    null,
  );

  // Central Route Guard: always enforce role-allowed tabs & rewrite URL if unauthorized
  const navigateGuarded = useCallback(
    (requested: NavigationTab, options?: {silent?: boolean}) => {
      if (!isSignedIn) return;
      const role = activeOperator.role;
      const isSettingsBlocked =
        requested === 'settings' && (!isOwnerSession || role !== 'owner');
      const allowed = !isSettingsBlocked && canAccessTab(role, requested);

      if (!allowed) {
        const fallback = ROLE_DEFAULT_TAB[role];
        setActiveTab(fallback);
        window.history.replaceState(null, '', `/${fallback}`);
        if (!options?.silent) {
          notify('تم توجيهك إلى صفحتك المصرّح بها وفق صلاحيات حسابك.', 'info');
        }
        return;
      }

      setActiveTab(requested);
      const nextPath = `/${requested}`;
      if (window.location.pathname !== nextPath || window.location.hash || window.location.search) {
        window.history.replaceState(null, '', nextPath);
      }
    },
    [isSignedIn, activeOperator.role, isOwnerSession, notify],
  );

  // On sign-in, operator change, or impersonation switch: enforce landing page / route guard
  useEffect(() => {
    if (!isSignedIn) {
      setPropertyFormOpen(false);
      setSheetProperty(null);
      setClientFormOpen(false);
      setContractFormOpen(false);
      setPrintingContract(null);
      setPaymentModalOpen(false);
      setPrintingReceipt(null);
      return;
    }

    const requested = parseTabFromLocation(window.location);
    const resolved = resolveAllowedTab(activeOperator.role, requested);
    const blocked = Boolean(requested && requested !== resolved);

    setActiveTab(resolved);
    window.history.replaceState(null, '', `/${resolved}`);
    if (blocked) {
      notify('تم توجيهك إلى صفحتك المصرّح بها وفق صلاحيات حسابك.', 'info');
    }
  }, [isSignedIn, activeOperator.id, activeOperator.role, notify]);

  // Listen for browser back/forward or manual hash edits
  useEffect(() => {
    if (!isSignedIn) return;
    const syncFromUrl = () => {
      const requested = parseTabFromLocation(window.location);
      navigateGuarded(requested ?? ROLE_DEFAULT_TAB[activeOperator.role]);
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, [isSignedIn, activeOperator.role, navigateGuarded]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--brand-canvas)]">
        <p className="text-sm font-medium text-[var(--brand-muted)]">
          جارٍ تهيئة النظام...
        </p>
      </div>
    );
  }

  // Strictly require authenticated PIN session before rendering any dashboard/settings UI
  if (!isSignedIn) {
    return <LoginScreen />;
  }

  const safeActiveTab = canAccessTab(activeOperator.role, activeTab)
    ? activeTab
    : ROLE_DEFAULT_TAB[activeOperator.role];

  const openNewProperty = () => {
    if (!can('properties.create')) return;
    setEditingProperty(null);
    setPropertyFormOpen(true);
  };

  const openNewClient = () => {
    if (!can('clients.create')) return;
    setEditingClient(null);
    setClientFormOpen(true);
  };

  const openNewContract = () => {
    if (!can('contracts.create')) return;
    setEditingContract(null);
    setDuplicatingContract(null);
    setContractFormOpen(true);
  };

  const openRecordPayment = (
    preset?: {contractId: string; installmentId: string; amount: number},
  ) => {
    if (!can('payments.create')) return;
    setPaymentPreset(preset ?? null);
    setPaymentModalOpen(true);
  };

  let primaryActionLabel: string | undefined;
  let onPrimaryAction: (() => void) | undefined;

  if (safeActiveTab === 'properties' && can('properties.create')) {
    primaryActionLabel = 'إضافة عقار';
    onPrimaryAction = openNewProperty;
  } else if (safeActiveTab === 'clients' && can('clients.create')) {
    primaryActionLabel = 'إضافة عميل';
    onPrimaryAction = openNewClient;
  } else if (safeActiveTab === 'contracts' && can('contracts.create')) {
    primaryActionLabel = 'إنشاء عقد';
    onPrimaryAction = openNewContract;
  } else if (safeActiveTab === 'payments' && can('payments.create')) {
    primaryActionLabel = 'تسجيل دفعة';
    onPrimaryAction = () => openRecordPayment();
  }

  return (
    <div className="min-h-screen flex bg-[var(--brand-canvas)] text-[var(--brand-ink)]">
      <Sidebar
        activeTab={safeActiveTab}
        onSelectTab={(tab) => navigateGuarded(tab)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          activeTab={safeActiveTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          primaryActionLabel={primaryActionLabel}
          onPrimaryAction={onPrimaryAction}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto no-print">
          {safeActiveTab === 'dashboard' && canAccessTab(activeOperator.role, 'dashboard') && (
            <DashboardView
              onNavigate={(tab) => navigateGuarded(tab)}
              onQuickAddProperty={openNewProperty}
              onQuickAddClient={openNewClient}
              onQuickAddContract={openNewContract}
              onQuickRecordPayment={() => openRecordPayment()}
            />
          )}

          {safeActiveTab === 'properties' && canAccessTab(activeOperator.role, 'properties') && (
            <PropertiesView
              onAdd={openNewProperty}
              onEdit={(prop) => {
                setEditingProperty(prop);
                setPropertyFormOpen(true);
              }}
              onOpenSheet={(prop) => setSheetProperty(prop)}
            />
          )}

          {safeActiveTab === 'clients' && canAccessTab(activeOperator.role, 'clients') && (
            <ClientsView
              onEdit={(cl) => {
                setEditingClient(cl);
                setClientFormOpen(true);
              }}
            />
          )}

          {safeActiveTab === 'contracts' && canAccessTab(activeOperator.role, 'contracts') && (
            <ContractsView
              onEdit={(ct) => {
                setDuplicatingContract(null);
                setEditingContract(ct);
                setContractFormOpen(true);
              }}
              onDuplicate={(ct) => {
                setEditingContract(null);
                setDuplicatingContract(ct);
                setContractFormOpen(true);
              }}
              onPrint={(ct) => setPrintingContract(ct)}
            />
          )}

          {safeActiveTab === 'payments' && canAccessTab(activeOperator.role, 'payments') && (
            <PaymentsView
              onRecordPayment={openRecordPayment}
              onPrintReceipt={(pay) => setPrintingReceipt(pay)}
            />
          )}

          {safeActiveTab === 'settings' &&
            isOwnerSession &&
            activeOperator.role === 'owner' && <SettingsView />}
        </main>
      </div>

      {/* Modals */}
      <PropertyFormModal
        open={propertyFormOpen}
        onClose={() => setPropertyFormOpen(false)}
        editing={editingProperty}
      />
      <PropertySheetModal
        open={Boolean(sheetProperty)}
        onClose={() => setSheetProperty(null)}
        property={sheetProperty}
      />
      <ClientFormModal
        open={clientFormOpen}
        onClose={() => setClientFormOpen(false)}
        editing={editingClient}
      />
      <ContractFormModal
        open={contractFormOpen}
        onClose={() => {
          setContractFormOpen(false);
          setDuplicatingContract(null);
          setEditingContract(null);
        }}
        editing={editingContract}
        duplicatingFrom={duplicatingContract}
      />
      <ContractPrintModal
        open={Boolean(printingContract)}
        onClose={() => setPrintingContract(null)}
        contract={printingContract}
      />
      <RecordPaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        preset={paymentPreset}
        onCreatedReceipt={(pay) => setPrintingReceipt(pay)}
      />
      <ReceiptPrintModal
        open={Boolean(printingReceipt)}
        onClose={() => setPrintingReceipt(null)}
        payment={printingReceipt}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-5 left-5 z-[60] flex flex-col gap-2 max-w-sm no-print"
          role="status"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
                toast.tone === 'error'
                  ? 'bg-red-900 text-white border-red-800'
                  : 'text-white border-white/10'
              }`}
              style={
                toast.tone === 'error'
                  ? undefined
                  : {backgroundColor: 'var(--brand-primary)'}
              }
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-white/70 hover:text-white cursor-pointer"
                aria-label="إخفاء الإشعار"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppStoreProvider>
      <AppShell />
    </AppStoreProvider>
  );
}
