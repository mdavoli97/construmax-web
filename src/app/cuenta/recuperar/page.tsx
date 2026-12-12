"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCustomerAuth } from "@/contexts/CustomerAuthContext";
import { getSafeNextPath } from "@/lib/safe-next-path";

function RecuperarPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"), "/cuenta");
  const {
    requestPasswordReset,
    confirmPasswordReset,
    signIn,
    user,
    loading: authLoading,
  } = useCustomerAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const entrarHref =
    nextPath !== "/cuenta"
      ? `/cuenta/entrar?next=${encodeURIComponent(nextPath)}`
      : "/cuenta/entrar";

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(nextPath);
    }
  }, [authLoading, user, router, nextPath]);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setAwaitingCode(true);
    setNotice(
      "Si esa cuenta existe, te mandamos un código a tu mail. Ingresalo para elegir una contraseña nueva."
    );
  };

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);
    const changed = await confirmPasswordReset({ email, code, password });
    if (changed.error) {
      setLoading(false);
      setError(changed.error);
      return;
    }

    const signedIn = await signIn({ email, password });
    setLoading(false);
    if (signedIn.error || signedIn.needsVerification) {
      setError(
        signedIn.error ||
          "La contraseña quedó cambiada. Entrá con la contraseña nueva."
      );
      return;
    }
    router.push(nextPath);
  };

  const handleResend = async () => {
    setError("");
    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNotice("Si esa cuenta existe, te mandamos un código nuevo.");
  };

  if (!authLoading && user) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-md mx-auto px-4">
          <div className="bg-white rounded-xl border border-gray-100 p-6 sm:p-8 shadow-sm h-40 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-md mx-auto px-4">
        <div className="bg-white rounded-xl border border-gray-100 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">
            Recuperar contraseña
          </h1>
          <p className="text-sm text-gray-600 mb-6">
            Te mandamos un código al mail para que elijas una contraseña nueva.
          </p>

          {awaitingCode ? (
            <form onSubmit={handleConfirm} className="space-y-4">
              <p className="text-sm text-gray-600">
                Escribí el código de 6 dígitos que te mandamos a {email}.
              </p>
              <div>
                <label
                  htmlFor="code"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Código *
                </label>
                <Input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                />
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Contraseña nueva *
                </label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
              <div>
                <label
                  htmlFor="confirm"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Confirmar contraseña *
                </label>
                <Input
                  id="confirm"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              {notice && <p className="text-sm text-green-700">{notice}</p>}
              <Button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              >
                {loading ? "Guardando…" : "Guardar y entrar"}
              </Button>
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="w-full text-sm font-medium text-orange-600 hover:text-orange-700"
              >
                Reenviar código
              </button>
            </form>
          ) : (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Email *
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              >
                {loading ? "Mandando código…" : "Mandar código"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-sm text-center text-gray-600">
            ¿Te acordaste?{" "}
            <Link
              href={entrarHref}
              className="font-medium text-orange-600 hover:text-orange-700"
            >
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RecuperarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 py-12">
          <div className="max-w-md mx-auto px-4">
            <div className="bg-white rounded-xl border border-gray-100 p-6 sm:p-8 shadow-sm h-64 animate-pulse" />
          </div>
        </div>
      }
    >
      <RecuperarPageContent />
    </Suspense>
  );
}
