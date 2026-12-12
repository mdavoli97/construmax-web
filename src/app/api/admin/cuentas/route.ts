import { NextRequest, NextResponse } from "next/server";
import { adminUnauthorized, requireAdmin } from "@/lib/admin-session";
import { listCustomerAccounts } from "@/lib/email-verification";

export async function GET(request: NextRequest) {
  if (!requireAdmin(request)) return adminUnauthorized();
  try {
    const accounts = await listCustomerAccounts();
    return NextResponse.json({ accounts });
  } catch (error) {
    console.error("No se pudieron listar las cuentas:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cuentas" },
      { status: 500 }
    );
  }
}
