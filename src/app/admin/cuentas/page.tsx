"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderFive } from "@/components/ui/loader";
import { Input } from "@/components/ui/input";
import { adminFetch } from "@/lib/admin-fetch";

interface Account {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  verified: boolean;
}

export default function CuentasPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    adminFetch("/api/admin/cuentas")
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok) {
          setError(body?.error || "No se pudieron cargar las cuentas");
          return;
        }
        setAccounts(body?.accounts || []);
      })
      .catch(() => setError("No se pudieron cargar las cuentas"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return accounts;
    return accounts.filter(
      (account) =>
        account.email.toLowerCase().includes(term) ||
        account.name.toLowerCase().includes(term)
    );
  }, [accounts, query]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderFive text="Cargando cuentas..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Cuentas creadas</h1>
        <p className="mt-1 text-sm text-gray-600">
          {accounts.length} {accounts.length === 1 ? "cuenta" : "cuentas"}
        </p>
      </div>

      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar por nombre o email"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-lg bg-white shadow">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Nombre
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Email
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Creada
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Estado
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {filtered.map((account) => (
              <tr key={account.id}>
                <td className="px-4 py-3 text-sm text-gray-900">
                  {account.name || "Sin nombre"}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {account.email}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {new Date(account.createdAt).toLocaleString("es-UY")}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      account.verified
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {account.verified ? "Verificada" : "Pendiente"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && !error && (
          <p className="px-4 py-8 text-center text-sm text-gray-500">
            No hay cuentas para mostrar.
          </p>
        )}
      </div>
    </div>
  );
}
