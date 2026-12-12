import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCustomerUserFromRequest } from "@/lib/customer-auth";

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCustomerUserFromRequest(request);
    if (!user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      return NextResponse.json(
        { error: "No se pudo borrar la cuenta" },
        { status: 500 }
      );
    }

    const admin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      console.error("No se pudo borrar la cuenta:", error);
      return NextResponse.json(
        { error: "No se pudo borrar la cuenta" },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("No se pudo borrar la cuenta:", error);
    return NextResponse.json(
      { error: "No se pudo borrar la cuenta" },
      { status: 500 }
    );
  }
}
