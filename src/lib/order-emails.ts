import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { getSiteSettings } from "@/lib/site-settings";
import { getMercadoPagoBaseUrl } from "@/lib/mercadopago-base-url";
import { getStatusLabel, normalizeStatus } from "@/lib/order-fulfillment";
import {
  renderAdminEmail,
  renderCustomerEmail,
  type OrderEmailView,
} from "@/lib/order-email-layout";
import { codesForOrder } from "@/lib/order-codes";

export type OrderEmailEvent =
  | "received"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled"
  | "proof";

const BUCKET = "order-emails";

type ItemRow = {
  product_name: string | null;
  quantity: number | null;
  total_price: number | null;
};

type OrderRow = {
  id: number;
  created_at: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  document_type: string | null;
  document_number: string | null;
  payment_method: string | null;
  status: string | null;
  delivery_method: string | null;
  delivery_address: string | null;
  delivery_date: string | null;
  preferred_time: string | null;
  observations: string | null;
  subtotal: number | null;
  tax: number | null;
  shipping_cost: number | null;
  total: number | null;
  order_items: ItemRow[] | null;
};

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  );
}

function money(amount: number) {
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatWhen(iso: string | null) {
  const date = iso ? new Date(iso) : new Date();
  return date.toLocaleString("es-UY", {
    timeZone: "America/Montevideo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function methodLabel(method: string | null) {
  if (method === "card") return "Mercado Pago";
  if (method === "cash") return "Efectivo";
  if (method === "transfer") return "Transferencia bancaria";
  return method || "Pago";
}

export function eventForStatus(status: string): OrderEmailEvent | null {
  switch (normalizeStatus(status)) {
    case "confirmed":
      return "confirmed";
    case "in_transit":
    case "ready_for_pickup":
      return "dispatched";
    case "delivered":
      return "delivered";
    case "cancelled":
      return "cancelled";
    default:
      return null;
  }
}

async function sentEvents(orderId: number) {
  const supabase = adminClient();
  const { data } = await supabase.storage.getBucket(BUCKET);
  if (!data) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: false,
    });
    if (error && !/already exists/i.test(error.message)) {
      console.error("No se pudo preparar el registro de mails:", error.message);
    }
  }
  const { data: file, error } = await supabase.storage
    .from(BUCKET)
    .download(`${orderId}.json`);
  if (error || !file) return new Set<string>();
  try {
    const parsed = JSON.parse(await file.text()) as { sent?: string[] };
    return new Set(parsed.sent || []);
  } catch {
    return new Set<string>();
  }
}

async function remember(orderId: number, event: OrderEmailEvent, sent: Set<string>) {
  sent.add(event);
  const supabase = adminClient();
  await supabase.storage.from(BUCKET).upload(
    `${orderId}.json`,
    JSON.stringify({ sent: [...sent] }),
    { upsert: true, contentType: "application/json" }
  );
}

function formatDay(value: string | null) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }
  return formatWhen(value);
}

async function viewFor(order: OrderRow, event: OrderEmailEvent): Promise<OrderEmailView> {
  const settings = await getSiteSettings();
  const base = getMercadoPagoBaseUrl();
  const method = order.payment_method || "";
  const deliveryLines =
    order.delivery_method === "pickup"
      ? ["Retiro en local", settings.address].filter(Boolean)
      : ["Envío a domicilio", order.delivery_address || "A coordinar"];
  const day = formatDay(order.delivery_date);
  if (day) deliveryLines.push(day);
  if (order.preferred_time) deliveryLines.push(order.preferred_time);
  const bankLines = [
    settings.bankName ? `Banco: ${settings.bankName}` : "",
    settings.bankHolder ? `Titular: ${settings.bankHolder}` : "",
    settings.bankAccount ? `Cuenta: ${settings.bankAccount}` : "",
    settings.bankName || settings.bankAccount ? "Moneda: pesos uruguayos" : "",
    settings.bankNotes || "",
  ].filter(Boolean);
  const document = [order.document_type, order.document_number]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  const codes = await codesForOrder(order.id);
  const code = codes?.publicCode || "";
  const pedido = code || String(order.id);

  return {
    event,
    id: order.id,
    code,
    adminNumber: codes?.adminNumber || 0,
    when: formatWhen(order.created_at),
    customerName: order.customer_name || "Cliente",
    customerEmail: order.customer_email?.trim() || "",
    customerPhone: order.customer_phone?.trim() || "",
    document,
    paymentMethod: method,
    paymentLabel: methodLabel(method),
    statusLabel: getStatusLabel(order.status || "pending", order.delivery_method || "delivery"),
    deliveryMethod: order.delivery_method || "",
    deliveryLabel: order.delivery_method === "pickup" ? "Retiro en local" : "Envío a domicilio",
    deliveryLines,
    observations: order.observations?.trim() || "",
    items: (order.order_items || []).map((item) => ({
      name: item.product_name || "Producto",
      quantity: Number(item.quantity) || 0,
      total: money(Number(item.total_price) || 0),
    })),
    subtotal: money(Number(order.subtotal) || 0),
    tax: money(Number(order.tax) || 0),
    shipping:
      Number(order.shipping_cost) > 0
        ? money(Number(order.shipping_cost) || 0)
        : "Sin costo",
    total: money(Number(order.total) || 0),
    storeAddress: settings.address,
    storeHours: [settings.hoursWeekday, settings.hoursSaturday].filter(Boolean),
    bankLines,
    proofUrl: `${base}/success?pedido=${encodeURIComponent(pedido)}&metodo=transfer`,
    orderUrl: `${base}/success?pedido=${encodeURIComponent(pedido)}&metodo=${method || "cash"}`,
    adminUrl: `${base}/admin/ordenes`,
  };
}

export async function sendOrderEvent(orderId: number, event: OrderEmailEvent) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false };

  const sent = await sentEvents(orderId);
  if (sent.has(event)) return { sent: false, skipped: true };

  const supabase = adminClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `
      id, created_at, customer_name, customer_email, customer_phone,
      document_type, document_number, payment_method, status,
      delivery_method, delivery_address, delivery_date, preferred_time,
      observations, subtotal, tax, shipping_cost, total,
      order_items ( product_name, quantity, total_price )
    `
    )
    .eq("id", orderId)
    .maybeSingle();
  if (error || !data) {
    console.error("No se pudo cargar el pedido para el mail:", error?.message);
    return { sent: false };
  }

  const view = await viewFor(data as OrderRow, event);
  const customer = event === "proof" ? null : renderCustomerEmail(view);
  const admin = renderAdminEmail(view);
  const from =
    process.env.RESEND_FROM_EMAIL || "ConstruMax <onboarding@resend.dev>";
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  const resend = new Resend(apiKey);
  let deliveredOne = false;

  if (customer && view.customerEmail) {
    const result = await resend.emails.send({
      from,
      to: view.customerEmail,
      ...(adminEmails[0] ? { replyTo: adminEmails[0] } : {}),
      subject: customer.subject,
      html: customer.html,
      text: customer.text,
    });
    if (result.error) {
      console.error("Resend rechazó el mail al cliente:", result.error);
    } else {
      deliveredOne = true;
    }
  }

  if (adminEmails.length > 0) {
    const result = await resend.emails.send({
      from,
      to: adminEmails,
      ...(view.customerEmail ? { replyTo: view.customerEmail } : {}),
      subject: admin.subject,
      html: admin.html,
      text: admin.text,
    });
    if (result.error) {
      console.error("Resend rechazó el mail al admin:", result.error);
    } else {
      deliveredOne = true;
    }
  }

  if (deliveredOne) await remember(orderId, event, sent);
  return { sent: deliveredOne };
}
