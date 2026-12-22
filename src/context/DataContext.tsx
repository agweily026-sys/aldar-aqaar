import {useAppStore} from './AppStoreContext';

export function useData() {
  const {
    db,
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
  } = useAppStore();

  return {
    properties: db.properties,
    clients: db.clients,
    contracts: db.contracts,
    installments: db.installments,
    payments: db.payments,
    activities: db.activities,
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
  };
}
