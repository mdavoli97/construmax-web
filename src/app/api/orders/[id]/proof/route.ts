import { NextRequest, NextResponse } from "next/server";
import { savePaymentProof } from "@/lib/payment-proof";
import { resolveOrderId } from "@/lib/order-codes";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const orderId = await resolveOrderId(decodeURIComponent(id));
    if (!orderId) {
      return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
    }

    const form = await request.formData();
    const file = form.get("file");
    const email = String(form.get("email") || "");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Falta el comprobante" },
        { status: 400 }
      );
    }

    const result = await savePaymentProof({ orderId, email, file });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error en comprobante:", error);
    return NextResponse.json(
      { error: "No se pudo recibir el comprobante" },
      { status: 500 }
    );
  }
}
