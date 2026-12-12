import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Session, User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

export type CustomerAuthResult = {
  user: User | null;
  session: Session | null;
  error: string | null;
  needsVerification?: boolean;
};

export async function signUpCustomer(params: {
  email: string;
  password: string;
  fullName: string;
}): Promise<CustomerAuthResult> {
  const response = await fetch("/api/cuenta/registro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: params.email.trim(),
      password: params.password,
      fullName: params.fullName.trim(),
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return {
      user: null,
      session: null,
      error: body?.error || "No se pudo crear la cuenta",
    };
  }
  return {
    user: null,
    session: null,
    error: null,
    needsVerification: true,
  };
}

export async function verifyCustomerCode(params: {
  email: string;
  code: string;
}): Promise<{ error: string | null }> {
  const response = await fetch("/api/cuenta/verificar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: params.email.trim(),
      code: params.code.trim(),
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { error: body?.error || "No se pudo verificar el código" };
  }
  return { error: null };
}

export async function resendCustomerCode(
  email: string
): Promise<{ error: string | null }> {
  const response = await fetch("/api/cuenta/reenviar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim() }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { error: body?.error || "No se pudo reenviar el código" };
  }
  return { error: null };
}

export async function requestPasswordReset(
  email: string
): Promise<{ error: string | null }> {
  const response = await fetch("/api/cuenta/recuperar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim() }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { error: body?.error || "No se pudo mandar el código" };
  }
  return { error: null };
}

export async function confirmPasswordReset(params: {
  email: string;
  code: string;
  password: string;
}): Promise<{ error: string | null }> {
  const response = await fetch("/api/cuenta/recuperar/confirmar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: params.email.trim(),
      code: params.code.trim(),
      password: params.password,
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { error: body?.error || "No se pudo cambiar la contraseña" };
  }
  return { error: null };
}

export async function signInCustomer(params: {
  email: string;
  password: string;
}): Promise<CustomerAuthResult> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });

  const unconfirmed =
    error?.message?.toLowerCase().includes("email not confirmed") ||
    data.user?.app_metadata?.needs_email_code === true;

  if (unconfirmed) {
    if (data.session) await supabase.auth.signOut();
    return {
      user: null,
      session: null,
      error: null,
      needsVerification: true,
    };
  }

  return {
    user: data.user,
    session: data.session,
    error: error?.message ?? null,
  };
}

export async function deleteCustomerAccount(
  accessToken: string
): Promise<{ error: string | null }> {
  const response = await fetch("/api/cuenta", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { error: body?.error || "No se pudo borrar la cuenta" };
  }
  return { error: null };
}

export async function signOutCustomer(): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signOut();
  return { error: error?.message ?? null };
}

export async function getCustomerSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Valida el usuario cliente a partir del header Authorization: Bearer <access_token>.
 */
export async function getCustomerUserFromRequest(
  request: NextRequest
): Promise<User | null> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);

  if (error || !user?.email) return null;
  return user;
}
