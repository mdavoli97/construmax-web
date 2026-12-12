import { getStatusLabel, normalizeStatus } from "@/lib/order-fulfillment";

type OrderNotice = {
  id: number | string;
  public_code?: string | null;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  delivery_method?: string | null;
};

function whatsappPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length <= 9) digits = `598${digits}`;
  return digits;
}

export async function notifyOrderStatusChange(
  order: OrderNotice,
  status: string
) {
  const label = getStatusLabel(status, order.delivery_method || "delivery");
  const name = order.customer_name || "";
  const text = statusMessage(name, order.public_code || String(order.id), status, label);
  const phone = order.customer_phone ? whatsappPhone(order.customer_phone) : "";
  const whatsappUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : null;

  return { emailSent: false, whatsappUrl, label };
}

function statusMessage(
  name: string,
  orderId: number | string,
  status: string,
  label: string
) {
  const hello = `Hola ${name}.`.trim();
  switch (normalizeStatus(status)) {
    case "payment_review":
      return `${hello} Recibimos el comprobante del pedido ${orderId}. Lo verificamos contra el ingreso en la cuenta. El pedido sigue pendiente hasta esa confirmación.`;
    case "confirmed":
      return `${hello} Confirmamos el pago del pedido ${orderId}. Empezamos a prepararlo.`;
    case "preparing":
      return `${hello} Estamos preparando tu pedido ${orderId}.`;
    case "in_transit":
      return `${hello} Tu pedido ${orderId} está en camino.`;
    case "ready_for_pickup":
      return `${hello} Tu pedido ${orderId} está listo para retirar en el local.`;
    case "delivered":
      return `${hello} Registramos la entrega del pedido ${orderId}. Gracias por tu compra.`;
    case "cancelled":
      return `${hello} El pedido ${orderId} fue cancelado. Si tenés una duda, escribinos.`;
    default:
      return `${hello} Tu pedido ${orderId} en ConstruMax ahora está: ${label}.`;
  }
}
