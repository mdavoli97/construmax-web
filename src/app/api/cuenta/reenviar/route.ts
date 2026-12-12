import { NextRequest, NextResponse } from "next/server";
import {
  accountNeedsCode,
  findUserByEmail,
  issueVerificationCode,
} from "@/lib/email-verification";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!email) {
      return NextResponse.json(
        { error: "Ingresá el email" },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user || !accountNeedsCode(user)) {
      return NextResponse.json({ sent: true });
    }

    await issueVerificationCode(user);
    return NextResponse.json({ sent: true });
  } catch (error) {
    console.error("No se pudo reenviar el código:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo reenviar el código",
      },
      { status: 500 }
    );
  }
}
