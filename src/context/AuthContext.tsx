import {
  ROLE_ALLOWED_TABS,
  ROLE_DEFAULT_TAB,
  canAccessTab,
  hasPermission,
} from '../services/permissions';
import {NavigationTab, Permission} from '../types';
import {useAppStore} from './AppStoreContext';

export function useAuth() {
  const {
    db,
    isSignedIn,
    sessionOperator,
    activeOperator,
    isOwnerSession,
    isImpersonating,
    signInWithPin,
    impersonateOperator,
    stopImpersonating,
    signOut,
    addOperator,
    updateOperator,
    toggleOperatorActive,
  } = useAppStore();

  const can = (permission: Permission): boolean =>
    hasPermission(activeOperator.role, permission);

  const canViewTab = (tab: NavigationTab): boolean =>
    canAccessTab(activeOperator.role, tab);

  const allowedTabs = ROLE_ALLOWED_TABS[activeOperator.role];
  const defaultTab = ROLE_DEFAULT_TAB[activeOperator.role];

  return {
    isSignedIn,
    sessionOperator,
    activeOperator,
    isOwnerSession,
    isImpersonating,
    operators: db.operators,
    allowedTabs,
    defaultTab,
    can,
    canViewTab,
    signInWithPin,
    impersonateOperator,
    stopImpersonating,
    signOut,
    addOperator,
    updateOperator,
    toggleOperatorActive,
  };
}
