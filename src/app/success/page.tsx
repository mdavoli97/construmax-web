import Link from "next/link";
import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { findOrderReceipt, type OrderReceipt } from "@/lib/order-receipt";
import { getSiteSettings } from "@/lib/site-settings";
import { PaymentFollowUp } from "@/components/PaymentFollowUp";

export const dynamic = "force-dynamic";

function money(amount: number) {
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("es-UY", {
    timeZone: "America/Montevideo",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatDay(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }
  return formatWhen(value);
}

function deliveryLabel(order: OrderReceipt) {
  if (order.delivery_method === "pickup") return "Retiro en local";
  if (order.delivery_method === "delivery") return "Envío a domicilio";
  return order.delivery_method || "A coordinar";
}

function paymentLabel(method: string) {
  if (method === "card") return "Mercado Pago";
  if (method === "cash") return "Efectivo";
  if (method === "transfer") return "Transferencia";
  return method || "Pago";
}

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    pedido?: string;
    metodo?: string;
    payment?: string;
    ref?: string;
  }>;
}) {
  const params = await searchParams;
  const isOffline = params.metodo === "cash" || params.metodo === "transfer";
  const [order, settings] = await Promise.all([
    findOrderReceipt({
      orderId: params.pedido,
      paymentId: params.payment,
      externalReference: params.ref,
    }),
    getSiteSettings(),
  ]);

  const orderCode = order?.publicCode || "";
  const whatsappText = orderCode
    ? `Hola, tengo una consulta sobre el pedido ${orderCode}.`
    : "Hola, tengo una consulta sobre una compra que acabo de realizar.";
  const whatsappUrl = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isOffline ? "Pedido registrado" : "Compra confirmada"}
            </h1>
            {orderCode ? (
              <p className="mt-2 text-lg font-semibold text-gray-900">
                Pedido {orderCode}
              </p>
            ) : null}
            <p className="mt-2 text-gray-600">
              {isOffline
                ? "Quedó anotado. Coordinamos el pago por WhatsApp."
                : "El pago quedó registrado. Este es el detalle de tu compra."}
            </p>
          </div>

          {order ? (
            <div className="mt-8 space-y-6 text-sm text-gray-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Fecha
                  </p>
                  <p className="font-medium text-gray-900">
                    {formatWhen(order.created_at)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Pago
                  </p>
                  <p className="font-medium text-gray-900">
                    {paymentLabel(order.payment_method)}
                    {order.payment_status ? ` · ${order.payment_status}` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Cliente
                  </p>
                  <p className="font-medium text-gray-900">
                    {order.customer_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Entrega
                  </p>
                  <p className="font-medium text-gray-900">
                    {deliveryLabel(order)}
                  </p>
                  {order.delivery_date ? (
                    <p>{formatDay(order.delivery_date)}</p>
                  ) : null}
                  {order.preferred_time ? <p>{order.preferred_time}</p> : null}
                  {order.delivery_address ? <p>{order.delivery_address}</p> : null}
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-gray-900 mb-2">
                  Productos
                </h2>
                <ul className="divide-y divide-gray-100 border border-gray-200 rounded-lg">
                  {order.items.map((item, index) => (
                    <li
                      key={`${item.product_name}-${index}`}
                      className="flex items-start justify-between gap-4 px-4 py-3"
                    >
                      <span>
                        {item.quantity} × {item.product_name}
                      </span>
                      <span className="font-medium text-gray-900">
                        {money(item.total_price)}
                      </span>
                    </li>
                  ))}
                  {order.items.length === 0 && (
                    <li className="px-4 py-3 text-gray-500">
                      El detalle de productos se está confirmando.
                    </li>
                  )}
                </ul>
              </div>

              <dl className="space-y-2 border-t border-gray-200 pt-4">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{money(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>IVA</dt>
                  <dd>{money(order.tax)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Envío</dt>
                  <dd>
                    {order.shipping_cost > 0 ? money(order.shipping_cost) : "Sin costo"}
                  </dd>
                </div>
                <div className="flex justify-between text-base font-semibold text-gray-900">
                  <dt>Total</dt>
                  <dd>{money(order.total)}</dd>
                </div>
              </dl>
              <PaymentFollowUp
                orderRef={order.publicCode || String(order.id)}
                orderCode={order.publicCode}
                method={order.payment_method}
                deliveryMethod={order.delivery_method}
                status={order.status || "pending"}
                total={order.total}
              />
            </div>
          ) : (
            <p className="mt-6 text-center text-sm text-gray-600">
              Si el detalle no aparece enseguida, escribinos por WhatsApp con
              el número de pedido y lo revisamos.
            </p>
          )}

          <div className="mt-8 space-y-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-700 transition-colors block text-center"
            >
              Si tenés una consulta, escribinos por WhatsApp
            </a>
            <Link
              href="/cuenta/pedidos"
              className="w-full bg-orange-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-orange-700 transition-colors block text-center"
            >
              Ver mis pedidos
            </Link>
            <Link
              href="/productos"
              className="w-full border border-gray-300 text-gray-700 py-3 px-4 rounded-lg font-semibold hover:bg-gray-50 transition-colors block text-center"
            >
              Seguir comprando
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
