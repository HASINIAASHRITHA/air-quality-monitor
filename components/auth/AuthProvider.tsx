"use client";

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from "firebase/firestore";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getFirebaseAuth, getFirestoreDb } from "@/lib/firebase";

export type UserRole = "Student" | "Faculty" | "Operator";

export type UserProfile = {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  campus: string;
  createdAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
};

type SignUpInput = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function upsertFirestoreProfile(
  firebaseUser: User,
  overrides?: { displayName?: string; role?: UserRole }
): Promise<UserProfile> {
  const db = getFirestoreDb();
  const userRef = doc(db, "users", firebaseUser.uid);

  const fallbackProfile: UserProfile = {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? "",
    displayName:
      overrides?.displayName ||
      firebaseUser.displayName ||
      firebaseUser.email?.split("@")[0] ||
      "Campus User",
    role: overrides?.role ?? "Student",
    campus: "KIET Campus",
  };

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as Partial<UserProfile>;
      const merged: UserProfile = {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? existing.email ?? "",
        displayName:
          overrides?.displayName ||
          existing.displayName ||
          fallbackProfile.displayName,
        role: overrides?.role ?? existing.role ?? "Student",
        campus: existing.campus ?? "KIET Campus",
        createdAt: existing.createdAt ?? null,
        lastLoginAt: existing.lastLoginAt ?? null,
      };

      await setDoc(
        userRef,
        {
          email: merged.email,
          displayName: merged.displayName,
          role: merged.role,
          campus: merged.campus,
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
      return merged;
    }

    await setDoc(userRef, {
      ...fallbackProfile,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
    return fallbackProfile;
  } catch {
    return fallbackProfile;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const synced = await upsertFirestoreProfile(nextUser);
        setProfile(synced);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const synced = await upsertFirestoreProfile(cred.user);
    setProfile(synced);
  }, []);

  const signUp = useCallback(
    async ({ name, email, password, role }: SignUpInput) => {
      const auth = getFirebaseAuth();
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const trimmedName = name.trim();
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName });
      }
      const synced = await upsertFirestoreProfile(cred.user, {
        displayName: trimmedName || undefined,
        role,
      });
      setProfile(synced);
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    const synced = await upsertFirestoreProfile(cred.user);
    setProfile(synced);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const auth = getFirebaseAuth();
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOutUser = useCallback(async () => {
    const auth = getFirebaseAuth();
    await signOut(auth);
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      resetPassword,
      signOutUser,
    }),
    [user, profile, loading, signIn, signUp, signInWithGoogle, resetPassword, signOutUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
