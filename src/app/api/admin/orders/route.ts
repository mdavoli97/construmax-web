import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminUnauthorized, requireAdmin } from "@/lib/admin-session";
import { getSiteSettings, SALES_CLOSED_MESSAGE } from "@/lib/site-settings";
import { sendOrderEvent } from "@/lib/order-emails";
import { normalizeCustomerEmail } from "@/lib/customer-email";
import { codesForOrder, withOrderCodes } from "@/lib/order-codes";

interface OrderItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function GET(request: NextRequest) {
  if (!requireAdmin(request)) return adminUnauthorized();
  try {
    const { data: orders, error } = await supabase
      .from("orders")
      .select(
        `
        *,
        order_items (
          id,
          product_id,
          product_name,
          quantity,
          unit_price,
          total_price
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching orders:", error);
      return NextResponse.json(
        { error: "Error al obtener las órdenes" },
        { status: 500 },
      );
    }

    const formattedOrders = await withOrderCodes(
      orders.map((order) => ({
        ...order,
        items: order.order_items || [],
      }))
    );

    return NextResponse.json(formattedOrders);
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const settings = await getSiteSettings();
    const body = await request.json();

    const {
      customer_name,
      customer_email,
      customer_phone,
      document_type,
      document_number,
      address,
      city,
      payment_method,
      delivery_method,
      delivery_date,
      delivery_address,
      contact_phone,
      preferred_time,
      observations,
      subtotal,
      tax,
      shipping_cost,
      total,
      items,
      // Campos de MercadoPago
      mercadopago_preference_id,
      external_reference,
    } = body;

    const allowedPayments = ["cash", "transfer", "card"];
    if (
      !customer_name ||
      !customer_email ||
      !allowedPayments.includes(payment_method) ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return NextResponse.json(
        { error: "Datos del pedido incompletos" },
        { status: 400 }
      );
    }

    if (payment_method === "cash" && delivery_method !== "pickup") {
      return NextResponse.json(
        { error: "El efectivo solo se puede pagar al retirar en el local" },
        { status: 400 }
      );
    }

    if (!settings.salesOpen) {
      return NextResponse.json(
        { error: SALES_CLOSED_MESSAGE },
        { status: 403 }
      );
    }

    // El checkout solo puede dejar el pedido pendiente. Confirmarlo es del admin.
    const status = payment_method === "card" ? "pending_payment" : "pending";

    // Crear la orden
    const orderData: Record<string, unknown> = {
      customer_name,
      customer_email: normalizeCustomerEmail(customer_email),
      customer_phone,
      document_type,
      document_number,
      address,
      city,
      payment_method,
      delivery_method,
      delivery_date,
      delivery_address,
      contact_phone,
      preferred_time,
      observations,
      subtotal,
      tax,
      shipping_cost,
      total,
      status,
    };

    // Agregar campos de MercadoPago si existen
    if (mercadopago_preference_id) {
      orderData.mercadopago_preference_id = mercadopago_preference_id;
    }
    if (external_reference) {
      orderData.external_reference = external_reference;
    }

    // La secuencia de Postgres quedó adelante de las pruebas borradas.
    // El próximo pedido vacío vuelve a empezar en 1.
    const { data: lastOrder } = await supabase
      .from("orders")
      .select("id")
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    orderData.id = (lastOrder?.id || 0) + 1;

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert(orderData)
      .select()
      .single();

    if (orderError) {
      console.error("Error creating order:", orderError);
      return NextResponse.json(
        { error: "Error al crear la orden", details: orderError },
        { status: 500 },
      );
    }

    if (items && items.length > 0) {
      const orderItems = items.map((item: OrderItem) => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) {
        console.error("Error creating order items:", itemsError);
        // Si falla crear los items, eliminar la orden
        await supabase.from("orders").delete().eq("id", order.id);
        return NextResponse.json(
          {
            error: "Error al crear los items de la orden",
            details: itemsError,
          },
          { status: 500 },
        );
      }
    }

    let publicCode: string | null = null;
    let adminNumber: number | null = null;
    try {
      const codes = await codesForOrder(order.id);
      publicCode = codes?.publicCode || null;
      adminNumber = codes?.adminNumber || null;
    } catch (codeError) {
      console.error("No se pudo asignar el código del pedido:", codeError);
    }

    if (payment_method !== "card") {
      try {
        await sendOrderEvent(order.id, "received");
      } catch (emailError) {
        console.error("No se pudo enviar la confirmación:", emailError);
      }
    }

    return NextResponse.json(
      {
        success: true,
        order: {
          ...order,
          public_code: publicCode,
          admin_number: adminNumber,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}
