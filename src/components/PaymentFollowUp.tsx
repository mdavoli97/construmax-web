"use client";

import { useState } from "react";
import { useSiteSettings } from "@/lib/use-site-settings";
import { formatUyMoney } from "@/lib/customer-orders";

export function PaymentFollowUp({
  orderRef,
  orderCode,
  method,
  deliveryMethod,
  status,
  total,
  presetEmail = "",
}: {
  orderRef: string;
  orderCode: string;
  method: string | null;
  deliveryMethod: string | null;
  status: string;
  total: number;
  presetEmail?: string;
}) {
  const settings = useSiteSettings();
  const [email, setEmail] = useState(presetEmail);
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(status === "payment_review");

  const waiting =
    status === "pending" ||
    status === "pending_payment" ||
    status === "payment_failed" ||
    status === "payment_review";
  if (!waiting || (method !== "transfer" && method !== "cash")) return null;

  const pickup = deliveryMethod === "pickup";
  const hasBank = Boolean(settings.bankName || settings.bankAccount);

  const submit = async () => {
    if (!file || !email.trim()) {
      setMessage("Completá el email del pedido y elegí el comprobante.");
      return;
    }
    setSending(true);
    setMessage("");
    try {
      const body = new FormData();
      body.set("email", email.trim());
      body.set("file", file);
      const response = await fetch(`/api/orders/${encodeURIComponent(orderRef)}/proof`, {
        method: "POST",
        body,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "No se pudo enviar el comprobante");
      }
      setDone(true);
      setMessage("Recibimos el comprobante. Lo verificamos contra la cuenta.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo enviar el comprobante"
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-8 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-gray-800 space-y-3">
      <h2 className="text-base font-semibold text-gray-900">
        {method === "transfer" ? "Pago por transferencia" : "Pago en efectivo"}
      </h2>
      <p>
        Pedido {orderCode}. Importe exacto:{" "}
        <strong>{formatUyMoney(total)}</strong>. El pedido queda pendiente
        hasta que registremos el cobro.
      </p>
      {method === "cash" ? (
        <p>
          {pickup
            ? "Pagás en efectivo al retirar en el local. Llevá el número de pedido."
            : "Pagás en efectivo al recibir el envío. No se deja la mercadería sin el cobro."}
        </p>
      ) : done ? (
        <p>
          Recibimos el comprobante. El pago se confirma cuando el dinero está
          acreditado en la cuenta, no solo con el archivo.
        </p>
      ) : (
        <>
          <p>
            Transferí ese importe y poné <strong>Pedido {orderCode}</strong> como
            referencia.
          </p>
          {hasBank ? (
            <ul className="space-y-1">
              {settings.bankName && <li>Banco: {settings.bankName}</li>}
              {settings.bankHolder && <li>Titular: {settings.bankHolder}</li>}
              {settings.bankAccount && <li>Cuenta: {settings.bankAccount}</li>}
              {settings.bankNotes && <li>{settings.bankNotes}</li>}
            </ul>
          ) : (
            <p>
              Los datos de la cuenta te los pasamos por WhatsApp. Mencioná el
              pedido {orderCode}.
            </p>
          )}
          <label className="block">
            <span className="font-medium">Email del pedido</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="font-medium">Comprobante (JPG, PNG o PDF)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm"
            />
          </label>
          <button
            type="button"
            onClick={submit}
            disabled={sending}
            className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {sending ? "Enviando..." : "Enviar comprobante"}
          </button>
        </>
      )}
      {message && <p>{message}</p>}
    </section>
  );
}
