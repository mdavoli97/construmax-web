import { createClient } from "@supabase/supabase-js";
import { normalizeStatus } from "@/lib/order-fulfillment";
import { sendOrderEvent } from "@/lib/order-emails";

const BUCKET = "payment-receipts";
const MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["application/pdf", "pdf"],
]);

function admin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  );
}

async function ensureBucket() {
  const supabase = admin();
  const { data } = await supabase.storage.getBucket(BUCKET);
  if (data) return;
  const { error } = await supabase.storage.createBucket(BUCKET, {
    public: false,
  });
  if (error && !/already exists/i.test(error.message)) {
    throw error;
  }
}

export async function savePaymentProof(input: {
  orderId: number;
  email: string;
  file: File;
}) {
  const email = input.email.trim().toLowerCase();
  if (!email || !input.file) {
    return { ok: false as const, error: "Faltan el email o el comprobante" };
  }
  const extension = ALLOWED.get(input.file.type);
  if (!extension) {
    return {
      ok: false as const,
      error: "Subí una imagen JPG, PNG, WEBP o un PDF",
    };
  }
  if (input.file.size > MAX_BYTES) {
    return { ok: false as const, error: "El archivo puede pesar hasta 5 MB" };
  }

  const supabase = admin();
  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id, status, payment_method, customer_email, customer_name, customer_phone, delivery_method"
    )
    .eq("id", input.orderId)
    .maybeSingle();

  if (error || !order) {
    return { ok: false as const, error: "No encontramos ese pedido" };
  }
  if ((order.customer_email || "").trim().toLowerCase() !== email) {
    return { ok: false as const, error: "El email no coincide con el pedido" };
  }
  if (order.payment_method !== "transfer") {
    return {
      ok: false as const,
      error: "Este pedido no se paga por transferencia",
    };
  }
  const status = normalizeStatus(order.status);
  if (
    status !== "pending" &&
    status !== "pending_payment" &&
    status !== "payment_failed" &&
    status !== "payment_review"
  ) {
    return { ok: false as const, error: "Este pedido ya no admite comprobante" };
  }

  await ensureBucket();
  const path = `${order.id}/comprobante.${extension}`;
  const bytes = Buffer.from(await input.file.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { upsert: true, contentType: input.file.type });
  if (uploadError) {
    console.error("Error subiendo comprobante:", uploadError);
    return { ok: false as const, error: "No se pudo guardar el comprobante" };
  }

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      status: "payment_review",
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id);
  if (updateError) {
    console.error("Error actualizando pedido:", updateError);
    return { ok: false as const, error: "No se pudo actualizar el pedido" };
  }

  if (status !== "payment_review") {
    try {
      await sendOrderEvent(order.id, "proof");
    } catch (notifyError) {
      console.error("No se pudo avisar el comprobante:", notifyError);
    }
  }

  return { ok: true as const };
}

export async function getPaymentProofUrl(orderId: number) {
  const supabase = admin();
  await ensureBucket();
  const { data: files, error } = await supabase.storage
    .from(BUCKET)
    .list(String(orderId));
  if (error || !files?.length) return null;
  const file = files.find((item) => item.name.startsWith("comprobante."));
  if (!file) return null;
  const { data, error: signError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(`${orderId}/${file.name}`, 60 * 20);
  if (signError || !data?.signedUrl) return null;
  return data.signedUrl;
}
