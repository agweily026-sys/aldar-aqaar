import {
  getAllowedTabsFromPermissions,
  getDefaultTabFromAllowed,
  resolveEffectivePermissions,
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
    toggleRolePermission,
    resetRolePermissions,
    setOperatorPermissionOverrides,
  } = useAppStore();

  const effectivePermissions = resolveEffectivePermissions(
    activeOperator,
    db.rolePermissions,
  );

  const can = (permission: Permission): boolean =>
    effectivePermissions.includes(permission);

  const allowedTabs = getAllowedTabsFromPermissions(
    activeOperator.role,
    effectivePermissions,
  );

  const canViewTab = (tab: NavigationTab): boolean => allowedTabs.includes(tab);

  const defaultTab = getDefaultTabFromAllowed(activeOperator.role, allowedTabs);

  return {
    isSignedIn,
    sessionOperator,
    activeOperator,
    isOwnerSession,
    isImpersonating,
    operators: db.operators,
    rolePermissions: db.rolePermissions,
    effectivePermissions,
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
    toggleRolePermission,
    resetRolePermissions,
    setOperatorPermissionOverrides,
  };
}
