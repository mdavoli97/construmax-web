import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  ALLOWED_ORDER_STATUSES,
  canTransitionStatus,
  normalizeStatus,
} from "@/lib/order-fulfillment";
import { adminUnauthorized, requireAdmin } from "@/lib/admin-session";
import { notifyOrderStatusChange } from "@/lib/order-notify";
import { eventForStatus, sendOrderEvent } from "@/lib/order-emails";
import { codesForOrder } from "@/lib/order-codes";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(request)) return adminUnauthorized();
  try {
    const body = await request.json();
    const status = typeof body.status === "string" ? body.status.trim() : "";
    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    if (!status || !(ALLOWED_ORDER_STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json(
        { error: "Estado de orden inválido" },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("orders")
      .select(
        "id, status, delivery_method, customer_name, customer_email, customer_phone"
      )
      .eq("id", orderId)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Orden no encontrada" },
        { status: 404 }
      );
    }

    const deliveryMethod = existing.delivery_method || "delivery";
    if (!canTransitionStatus(existing.status, status, deliveryMethod)) {
      return NextResponse.json(
        {
          error: `Transición no permitida: ${normalizeStatus(
            existing.status
          )} → ${normalizeStatus(status)}`,
        },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("orders")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .select()
      .single();

    if (error) {
      console.error("Error updating order:", error);
      return NextResponse.json(
        { error: "Error al actualizar la orden" },
        { status: 500 }
      );
    }

    const event = eventForStatus(status);
    if (
      event &&
      normalizeStatus(existing.status) !== normalizeStatus(status)
    ) {
      try {
        await sendOrderEvent(Number(existing.id), event);
      } catch (emailError) {
        console.error("No se pudo enviar el mail del pedido:", emailError);
      }
    }

    let publicCode: string | null = null;
    try {
      publicCode = (await codesForOrder(Number(existing.id)))?.publicCode || null;
    } catch (codeError) {
      console.error("No se pudo leer el código del pedido:", codeError);
    }

    const notification = await notifyOrderStatusChange(
      {
        id: existing.id,
        public_code: publicCode,
        customer_name: existing.customer_name,
        customer_email: existing.customer_email,
        customer_phone: existing.customer_phone,
        delivery_method: existing.delivery_method,
      },
      status
    );

    return NextResponse.json({ success: true, order: data, notification });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
