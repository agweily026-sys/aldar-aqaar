import {hasPermission} from '../services/permissions';
import {Permission} from '../types';
import {useAppStore} from './AppStoreContext';

export function useAuth() {
  const {
    db,
    isSignedIn,
    activeOperator,
    signInAsOperator,
    signInWithEmail,
    signOut,
    addOperator,
    updateOperator,
    toggleOperatorActive,
  } = useAppStore();

  const can = (permission: Permission): boolean =>
    hasPermission(activeOperator.role, permission);

  return {
    isSignedIn,
    activeOperator,
    operators: db.operators,
    can,
    signInAsOperator,
    signInWithEmail,
    signOut,
    addOperator,
    updateOperator,
    toggleOperatorActive,
  };
}
