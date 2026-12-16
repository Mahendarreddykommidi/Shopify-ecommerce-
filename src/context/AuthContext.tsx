import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { listMerchantStores, upsertUserProfile } from '../services/firestoreService';
import { useAppStore } from '../store/useAppStore';
import type { Store } from '../types/commerce';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  stores: Store[];
  storesLoading: boolean;
  activeStore: Store | null;
  refreshStores: () => Promise<Store[]>;
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateUserDisplayName: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [stores, setStores] = useState<Store[]>([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const { activeStoreId, setActiveStoreId } = useAppStore();
  const inFlightStoresRef = useRef<{ uid: string; promise: Promise<Store[]> } | null>(null);

  const loadStores = useCallback(
    async (uid: string, force = false): Promise<Store[]> => {
      if (!force && inFlightStoresRef.current?.uid === uid) {
        return inFlightStoresRef.current.promise;
      }
      setStoresLoading(true);
      const request = (async (): Promise<Store[]> => {
        try {
          const list = await listMerchantStores(uid);
          setStores(list);
          const currentActiveStoreId = useAppStore.getState().activeStoreId;
          if (list.length > 0) {
            const exists = list.some((s) => s.id === currentActiveStoreId);
            if (!exists) setActiveStoreId(list[0].id);
          } else {
            setActiveStoreId(null);
          }
          return list;
        } catch (err) {
          console.error('Failed to load stores:', err);
          setStores([]);
          return [];
        }
      })();
      const entry = { uid, promise: request };
      inFlightStoresRef.current = entry;
      void request.finally(() => {
        if (inFlightStoresRef.current === entry) {
          inFlightStoresRef.current = null;
          setStoresLoading(false);
        }
      });
      return request;
    },
    [setActiveStoreId],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void upsertUserProfile(
          nextUser.uid,
          nextUser.email || '',
          nextUser.displayName || '',
          nextUser.photoURL || '',
        ).catch(() => {});
        await loadStores(nextUser.uid);
      } else {
        setStores([]);
        setStoresLoading(false);
      }
    });
    return unsubscribe;
  }, [loadStores]);

  const refreshStores = useCallback(async () => {
    if (!auth.currentUser) return [];
    return loadStores(auth.currentUser.uid, true);
  }, [loadStores]);

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  };

  const signInWithEmail = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return result.user;
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(result.user, { displayName: name.trim() });
    }
    await upsertUserProfile(result.user.uid, email.trim(), name.trim(), '').catch(() => {});
    return result.user;
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const updateUserDisplayName = async (name: string) => {
    if (!auth.currentUser) return;
    await updateProfile(auth.currentUser, { displayName: name.trim() });
    await upsertUserProfile(
      auth.currentUser.uid,
      auth.currentUser.email || '',
      name.trim(),
      auth.currentUser.photoURL || '',
    );
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setStores([]);
    setActiveStoreId(null);
  };

  const activeStore = stores.find((s) => s.id === activeStoreId) || stores[0] || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        stores,
        storesLoading,
        activeStore,
        refreshStores,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        requestPasswordReset,
        updateUserDisplayName,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
