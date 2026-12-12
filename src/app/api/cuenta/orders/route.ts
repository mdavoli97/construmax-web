import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCustomerUserFromRequest } from "@/lib/customer-auth";
import { normalizeCustomerEmail } from "@/lib/customer-email";
import { withOrderCodes } from "@/lib/order-codes";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  try {
    const user = await getCustomerUserFromRequest(request);
    if (!user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const email = normalizeCustomerEmail(user.email);

    const query = supabaseAdmin
      .from("orders")
      .select(
        `
        id,
        customer_name,
        customer_email,
        customer_phone,
        payment_method,
        delivery_method,
        delivery_date,
        delivery_address,
        subtotal,
        tax,
        shipping_cost,
        total,
        status,
        payment_status,
        payment_id,
        external_reference,
        created_at,
        updated_at,
        order_items (
          id,
          product_id,
          product_name,
          quantity,
          unit_price,
          total_price
        )
      `
      )
      .ilike("customer_email", email)
      .order("created_at", { ascending: false });

    const { data: orders, error } = await query;

    if (error) {
      console.error("Error fetching customer orders:", error);
      return NextResponse.json(
        { error: "Error al obtener los pedidos" },
        { status: 500 }
      );
    }

    const formatted = await withOrderCodes(
      (orders || [])
        .filter(
          (order) => normalizeCustomerEmail(order.customer_email || "") === email
        )
        .map((order) => ({
          ...order,
          items: order.order_items || [],
          order_items: undefined,
        }))
    );

    return NextResponse.json({
      orders: formatted.map((order) => ({
        ...order,
        admin_number: undefined,
      })),
    });
  } catch (error) {
    console.error("Error /api/cuenta/orders:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
