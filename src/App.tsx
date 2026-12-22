import React, {useState} from 'react';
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
  ClientRecord,
  ContractRecord,
  NavigationTab,
  PaymentRecord,
  PropertyRecord,
} from './types';

const AppShell: React.FC = () => {
  const {isLoading, toasts, dismissToast} = useAppStore();
  const {isSignedIn, can} = useAuth();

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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--brand-canvas)]">
        <p className="text-sm font-medium text-[var(--brand-muted)]">
          جارٍ تهيئة النظام...
        </p>
      </div>
    );
  }

  if (!isSignedIn) {
    return <LoginScreen />;
  }

  const openNewProperty = () => {
    setEditingProperty(null);
    setPropertyFormOpen(true);
  };

  const openNewClient = () => {
    setEditingClient(null);
    setClientFormOpen(true);
  };

  const openNewContract = () => {
    setEditingContract(null);
    setDuplicatingContract(null);
    setContractFormOpen(true);
  };

  const openRecordPayment = (
    preset?: {contractId: string; installmentId: string; amount: number},
  ) => {
    setPaymentPreset(preset ?? null);
    setPaymentModalOpen(true);
  };

  let primaryActionLabel: string | undefined;
  let onPrimaryAction: (() => void) | undefined;

  if (activeTab === 'properties' && can('properties.create')) {
    primaryActionLabel = 'إضافة عقار';
    onPrimaryAction = openNewProperty;
  } else if (activeTab === 'clients' && can('clients.create')) {
    primaryActionLabel = 'إضافة عميل';
    onPrimaryAction = openNewClient;
  } else if (activeTab === 'contracts' && can('contracts.create')) {
    primaryActionLabel = 'إنشاء عقد';
    onPrimaryAction = openNewContract;
  } else if (activeTab === 'payments' && can('payments.create')) {
    primaryActionLabel = 'تسجيل دفعة';
    onPrimaryAction = () => openRecordPayment();
  }

  return (
    <div className="min-h-screen flex bg-[var(--brand-canvas)] text-[var(--brand-ink)]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          primaryActionLabel={primaryActionLabel}
          onPrimaryAction={onPrimaryAction}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto no-print">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigate={setActiveTab}
              onQuickAddProperty={openNewProperty}
              onQuickAddClient={openNewClient}
              onQuickAddContract={openNewContract}
              onQuickRecordPayment={() => openRecordPayment()}
            />
          )}

          {activeTab === 'properties' && (
            <PropertiesView
              onAdd={openNewProperty}
              onEdit={(prop) => {
                setEditingProperty(prop);
                setPropertyFormOpen(true);
              }}
              onOpenSheet={(prop) => setSheetProperty(prop)}
            />
          )}

          {activeTab === 'clients' && (
            <ClientsView
              onEdit={(cl) => {
                setEditingClient(cl);
                setClientFormOpen(true);
              }}
            />
          )}

          {activeTab === 'contracts' && (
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

          {activeTab === 'payments' && (
            <PaymentsView
              onRecordPayment={openRecordPayment}
              onPrintReceipt={(pay) => setPrintingReceipt(pay)}
            />
          )}

          {activeTab === 'settings' && <SettingsView />}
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
