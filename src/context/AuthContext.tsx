import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import { fetchUserProfile, fetchUserRoleDoc, registerUserProfile } from '../lib/api';
import type { SOBUser } from '../lib/types';
import { BOOTSTRAP_SUPER_ADMIN_EMAIL } from '../lib/format';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: SOBUser | null;
  authReady: boolean;
  needsRegistration: boolean;
  signInGoogle: () => Promise<void>;
  completeRegistration: (data: {
    name: string;
    phone?: string;
    address?: string;
    whatsappConsent: boolean;
    privacyAccepted: boolean;
  }) => Promise<SOBUser>;
  logOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<SOBUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const loadProfile = useCallback(async (user: FirebaseUser | null) => {
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const existing = await fetchUserProfile(user.uid);
      if (existing) {
        const roleDoc = await fetchUserRoleDoc(user.uid);
        const isBootstrap =
          user.email?.toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase() &&
          user.emailVerified;
        setProfile({
          ...existing,
          role: isBootstrap ? 'super_admin' : roleDoc || existing.role,
        });
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Failed loading user profile:', error);
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadProfile(user);
      setAuthReady(true);
    });
    return unsub;
  }, [loadProfile]);

  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const completeRegistration = useCallback(
    async (data: {
      name: string;
      phone?: string;
      address?: string;
      whatsappConsent: boolean;
      privacyAccepted: boolean;
    }) => {
      if (!auth.currentUser) {
        throw new Error('Silakan masuk terlebih dahulu dengan akun Google Anda.');
      }
      const created = await registerUserProfile({
        uid: auth.currentUser.uid,
        email: auth.currentUser.email || '',
        name: data.name,
        phone: data.phone,
        address: data.address,
        whatsappConsent: data.whatsappConsent,
        privacyAccepted: data.privacyAccepted,
      });
      setProfile(created);
      return created;
    },
    []
  );

  const logOut = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile(auth.currentUser);
  }, [loadProfile]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        needsRegistration: Boolean(firebaseUser && !profile),
        signInGoogle,
        completeRegistration,
        logOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
