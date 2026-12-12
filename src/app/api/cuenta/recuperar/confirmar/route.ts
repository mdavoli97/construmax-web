import { NextRequest, NextResponse } from "next/server";
import { confirmPasswordReset } from "@/lib/email-verification";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const code = typeof body.code === "string" ? body.code : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !code || !password) {
      return NextResponse.json(
        { error: "Completá el código y la contraseña nueva" },
        { status: 400 }
      );
    }

    const result = await confirmPasswordReset({ email, code, password });
    if ("error" in result && result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ reset: true });
  } catch (error) {
    console.error("No se pudo cambiar la contraseña:", error);
    return NextResponse.json(
      { error: "No se pudo cambiar la contraseña" },
      { status: 500 }
    );
  }
}
