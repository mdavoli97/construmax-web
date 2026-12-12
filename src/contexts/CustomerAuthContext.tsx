"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  confirmPasswordReset,
  requestPasswordReset,
  resendCustomerCode,
  signInCustomer,
  signOutCustomer,
  signUpCustomer,
  verifyCustomerCode,
} from "@/lib/customer-auth";

interface CustomerAuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
  }) => Promise<{ error: string | null; needsVerification?: boolean }>;
  signIn: (params: {
    email: string;
    password: string;
  }) => Promise<{ error: string | null; needsVerification?: boolean }>;
  verifyCode: (params: {
    email: string;
    code: string;
  }) => Promise<{ error: string | null }>;
  resendCode: (email: string) => Promise<{ error: string | null }>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  confirmPasswordReset: (params: {
    email: string;
    code: string;
    password: string;
  }) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(
  null
);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (params: {
    email: string;
    password: string;
    fullName: string;
  }) => {
    const result = await signUpCustomer(params);
    return {
      error: result.error,
      needsVerification: result.needsVerification,
    };
  };

  const signIn = async (params: { email: string; password: string }) => {
    const result = await signInCustomer(params);
    return {
      error: result.error,
      needsVerification: result.needsVerification,
    };
  };

  const verifyCode = async (params: { email: string; code: string }) => {
    return verifyCustomerCode(params);
  };

  const resendCode = async (email: string) => {
    return resendCustomerCode(email);
  };

  const requestReset = async (email: string) => {
    return requestPasswordReset(email);
  };

  const confirmReset = async (params: {
    email: string;
    code: string;
    password: string;
  }) => {
    return confirmPasswordReset(params);
  };

  const signOut = async () => {
    await signOutCustomer();
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        user,
        session,
        loading,
        signUp,
        signIn,
        verifyCode,
        resendCode,
        requestPasswordReset: requestReset,
        confirmPasswordReset: confirmReset,
        signOut,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error(
      "useCustomerAuth must be used within a CustomerAuthProvider"
    );
  }
  return ctx;
}
