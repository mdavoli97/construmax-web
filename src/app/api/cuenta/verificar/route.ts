import { NextRequest, NextResponse } from "next/server";
import { verifyEmailCode } from "@/lib/email-verification";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const code = typeof body.code === "string" ? body.code : "";
    if (!email || !code) {
      return NextResponse.json(
        { error: "Ingresá el email y el código" },
        { status: 400 }
      );
    }

    const result = await verifyEmailCode(email, code);
    if ("error" in result && result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error("No se pudo verificar el código:", error);
    return NextResponse.json(
      { error: "No se pudo verificar el código" },
      { status: 500 }
    );
  }
}
