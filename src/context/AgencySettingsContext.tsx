import {useAppStore} from './AppStoreContext';

export function useAgencySettings() {
  const {
    db,
    updateSettings,
    addCustomField,
    updateField,
    deleteCustomField,
    reorderField,
    resetFieldSchema,
  } = useAppStore();

  return {
    settings: db.settings,
    fieldSchemas: db.fieldSchemas,
    updateSettings,
    addCustomField,
    updateField,
    deleteCustomField,
    reorderField,
    resetFieldSchema,
  };
}
