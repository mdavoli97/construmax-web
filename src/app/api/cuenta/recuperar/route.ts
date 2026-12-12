import { NextRequest, NextResponse } from "next/server";
import { requestPasswordReset } from "@/lib/email-verification";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Ingresá un email válido" },
        { status: 400 }
      );
    }

    const result = await requestPasswordReset(email);
    if ("error" in result && result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ sent: true });
  } catch (error) {
    console.error("No se pudo mandar el código de recuperación:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo mandar el código",
      },
      { status: 500 }
    );
  }
}
