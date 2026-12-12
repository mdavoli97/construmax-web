import { createClient } from "@supabase/supabase-js";
import { codesForOrder, resolveOrderId } from "@/lib/order-codes";

export type OrderReceiptItem = {
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type OrderReceipt = {
  id: number;
  publicCode: string;
  created_at: string;
  customer_name: string;
  delivery_method: string;
  delivery_date: string | null;
  delivery_address: string | null;
  preferred_time: string | null;
  payment_method: string;
  status: string;
  payment_status: string | null;
  subtotal: number;
  tax: number;
  shipping_cost: number;
  total: number;
  items: OrderReceiptItem[];
};

function admin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  );
}

function asNumber(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function mapOrder(order: Record<string, unknown>): OrderReceipt {
  const rawItems = Array.isArray(order.order_items) ? order.order_items : [];
  return {
    id: asNumber(order.id),
    publicCode: "",
    created_at: String(order.created_at || ""),
    customer_name: String(order.customer_name || ""),
    delivery_method: String(order.delivery_method || ""),
    delivery_date: order.delivery_date ? String(order.delivery_date) : null,
    delivery_address: order.delivery_address
      ? String(order.delivery_address)
      : null,
    preferred_time: order.preferred_time ? String(order.preferred_time) : null,
    payment_method: String(order.payment_method || ""),
    status: String(order.status || ""),
    payment_status: order.payment_status ? String(order.payment_status) : null,
    subtotal: asNumber(order.subtotal),
    tax: asNumber(order.tax),
    shipping_cost: asNumber(order.shipping_cost),
    total: asNumber(order.total),
    items: rawItems.map((item) => {
      const row = item as Record<string, unknown>;
      return {
        product_name: String(row.product_name || "Producto"),
        quantity: asNumber(row.quantity),
        unit_price: asNumber(row.unit_price),
        total_price: asNumber(row.total_price),
      };
    }),
  };
}

async function lookup(column: "id" | "payment_id" | "external_reference", value: string | number) {
  const { data, error } = await admin()
    .from("orders")
    .select(
      `
      id,
      created_at,
      customer_name,
      delivery_method,
      delivery_date,
      delivery_address,
      preferred_time,
      payment_method,
      status,
      payment_status,
      subtotal,
      tax,
      shipping_cost,
      total,
      order_items (
        product_name,
        quantity,
        unit_price,
        total_price
      )
    `
    )
    .eq(column, value)
    .maybeSingle();

  if (error || !data) return null;
  const receipt = mapOrder(data as Record<string, unknown>);
  try {
    const codes = await codesForOrder(receipt.id);
    receipt.publicCode = codes?.publicCode || "";
  } catch (codeError) {
    console.error("No se pudo leer el código del pedido:", codeError);
  }
  return receipt;
}

export async function findOrderReceipt(input: {
  orderId?: string | null;
  paymentId?: string | null;
  externalReference?: string | null;
}): Promise<OrderReceipt | null> {
  const paymentId = input.paymentId?.trim();
  if (paymentId && /^\d{1,20}$/.test(paymentId)) {
    const byPayment = await lookup("payment_id", paymentId);
    if (byPayment) return byPayment;
  }

  const reference = input.externalReference?.trim();
  if (reference && /^ORDER_\d+$/.test(reference)) {
    const byReference = await lookup("external_reference", reference);
    if (byReference) return byReference;
  }

  const orderId = input.orderId?.trim();
  if (orderId) {
    const resolved = await resolveOrderId(orderId);
    if (resolved) return lookup("id", resolved);
  }

  return null;
}
