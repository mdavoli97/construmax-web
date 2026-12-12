"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCustomerAuth } from "@/contexts/CustomerAuthContext";
import { getSafeNextPath } from "@/lib/safe-next-path";

function EntrarPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"), "/cuenta");
  const { signIn, verifyCode, resendCode, user, loading: authLoading } =
    useCustomerAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const registroHref =
    nextPath !== "/cuenta"
      ? `/cuenta/registro?next=${encodeURIComponent(nextPath)}`
      : "/cuenta/registro";
  const recuperarHref =
    nextPath !== "/cuenta"
      ? `/cuenta/recuperar?next=${encodeURIComponent(nextPath)}`
      : "/cuenta/recuperar";

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(nextPath);
    }
  }, [authLoading, user, router, nextPath]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn({ email, password });

    if (result.needsVerification) {
      const resent = await resendCode(email);
      setLoading(false);
      setAwaitingCode(true);
      if (resent.error) {
        setNotice(
          "Tu cuenta todavía no está verificada. Si ya tenés el código, ingresalo."
        );
        setError(resent.error);
        return;
      }
      setNotice(
        "Tu cuenta todavía no está verificada. Te mandamos un código al mail."
      );
      return;
    }

    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.push(nextPath);
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const verified = await verifyCode({ email, code });
    if (verified.error) {
      setLoading(false);
      setError(verified.error);
      return;
    }
    const signedIn = await signIn({ email, password });
    setLoading(false);
    if (signedIn.error || signedIn.needsVerification) {
      setError(signedIn.error || "No se pudo iniciar la sesión");
      return;
    }
    router.push(nextPath);
  };

  const handleResend = async () => {
    setError("");
    setLoading(true);
    const result = await resendCode(email);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNotice("Te mandamos un código nuevo.");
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
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Entrar</h1>
          <p className="text-sm text-gray-600 mb-6">
            Iniciá sesión con tu cuenta de ConstruMax.
          </p>

          {awaitingCode ? (
            <form onSubmit={handleVerify} className="space-y-4">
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
              {error && <p className="text-sm text-red-600">{error}</p>}
              {notice && <p className="text-sm text-green-700">{notice}</p>}
              <Button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              >
                {loading ? "Verificando…" : "Verificar y entrar"}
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
          <form onSubmit={handleSubmit} className="space-y-4">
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
                  Contraseña *
                </label>
                <Link
                  href={recuperarHref}
                  className="text-sm font-medium text-orange-600 hover:text-orange-700"
                >
                  Olvidé mi contraseña
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white"
            >
              {loading ? "Ingresando…" : "Iniciar sesión"}
            </Button>
          </form>
          )}

          <p className="mt-6 text-sm text-center text-gray-600">
            ¿No tenés cuenta?{" "}
            <Link
              href={registroHref}
              className="font-medium text-orange-600 hover:text-orange-700"
            >
              Crear una cuenta
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function EntrarPage() {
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
      <EntrarPageContent />
    </Suspense>
  );
}
