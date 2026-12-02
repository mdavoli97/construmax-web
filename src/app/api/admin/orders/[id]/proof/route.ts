import { NextRequest, NextResponse } from "next/server";
import { adminUnauthorized, requireAdmin } from "@/lib/admin-session";
import { getPaymentProofUrl } from "@/lib/payment-proof";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(request)) return adminUnauthorized();
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  }
  const url = await getPaymentProofUrl(orderId);
  if (!url) {
    return NextResponse.json(
      { error: "Este pedido no tiene comprobante" },
      { status: 404 }
    );
  }
  return NextResponse.json({ url });
}
