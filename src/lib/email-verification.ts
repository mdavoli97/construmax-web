import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { createClient, type User } from "@supabase/supabase-js";
import { Resend } from "resend";

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_WAIT_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

type CodePurpose = "verify" | "reset";

type CodeMeta = {
  needs_email_code?: boolean;
  email_code_hash?: string;
  email_code_expires?: number;
  email_code_attempts?: number;
  email_code_sent_at?: number;
  reset_code_hash?: string;
  reset_code_expires?: number;
  reset_code_attempts?: number;
  reset_code_sent_at?: number;
};

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Falta la configuración de Supabase");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function codeSecret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  );
}

function hashCode(email: string, code: string, purpose: CodePurpose) {
  return createHmac("sha256", codeSecret())
    .update(`${purpose}:${email.trim().toLowerCase()}:${code}`)
    .digest("hex");
}

function hashesMatch(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function metaOf(user: User): CodeMeta {
  return (user.app_metadata || {}) as CodeMeta;
}

export function accountNeedsCode(user: User) {
  const flag = metaOf(user).needs_email_code;
  if (flag === true) return true;
  if (flag === false) return false;
  return !user.email_confirmed_at;
}

export async function findUserByEmail(email: string) {
  const admin = adminClient();
  const target = email.trim().toLowerCase();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const found = data.users.find(
      (user) => user.email?.trim().toLowerCase() === target
    );
    if (found) return found;
    if (data.users.length < 200) return null;
  }
  return null;
}

export async function listCustomerAccounts() {
  const admin = adminClient();
  const users: User[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  return users
    .map((user) => ({
      id: user.id,
      email: user.email || "",
      name:
        (typeof user.user_metadata?.full_name === "string" &&
          user.user_metadata.full_name) ||
        (typeof user.user_metadata?.name === "string" &&
          user.user_metadata.name) ||
        "",
      createdAt: user.created_at,
      verified: metaOf(user).needs_email_code !== true,
    }))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

async function sendCodeEmail(
  email: string,
  name: string,
  code: string,
  purpose: CodePurpose
) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("No está configurado el envío de mails");
  }
  const from =
    process.env.RESEND_FROM_EMAIL || "ConstruMax <onboarding@resend.dev>";
  const greeting = name.trim() ? `Hola ${name.trim()},` : "Hola,";
  const subject =
    purpose === "reset"
      ? "Tu código para recuperar la contraseña"
      : "Tu código de ConstruMax";
  const action =
    purpose === "reset"
      ? "Usá este código para elegir una contraseña nueva:"
      : "Usá este código para verificar tu cuenta:";
  const ignore =
    purpose === "reset"
      ? "Si no pediste cambiar la contraseña, ignorá este mail."
      : "Si no creaste esta cuenta, ignorá este mail.";
  const resend = new Resend(apiKey);
  const result = await resend.emails.send({
    from,
    to: email,
    subject,
    text: `${greeting}\n\n${action.replace(":", "")} ${code}.\nVence en 15 minutos.\n\n${ignore}`,
    html: `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:28px 24px;">
          <tr><td style="font-size:20px;font-weight:700;color:#111827;">ConstruMax</td></tr>
          <tr><td style="padding-top:16px;font-size:15px;line-height:1.5;color:#374151;">${greeting}</td></tr>
          <tr><td style="padding-top:8px;font-size:15px;line-height:1.5;color:#374151;">${action}</td></tr>
          <tr><td style="padding-top:18px;font-size:32px;letter-spacing:8px;font-weight:700;color:#9a3412;">${code}</td></tr>
          <tr><td style="padding-top:18px;font-size:13px;line-height:1.5;color:#6b7280;">Vence en 15 minutos. ${ignore}</td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  });
  if (result.error) {
    console.error("Resend rechazó el código:", result.error);
    throw new Error(
      "No pudimos enviar el código a ese email. Revisá que esté bien escrito."
    );
  }
}

function accountName(user: User) {
  return (
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    ""
  );
}

function waitMessage(sentAt: number) {
  if (!sentAt || Date.now() - sentAt >= RESEND_WAIT_MS) return null;
  const wait = Math.ceil((RESEND_WAIT_MS - (Date.now() - sentAt)) / 1000);
  return `Esperá ${wait} segundos para pedir otro código`;
}

export async function issueVerificationCode(user: User, force = false) {
  const email = user.email?.trim().toLowerCase();
  if (!email) throw new Error("La cuenta no tiene email");

  const meta = metaOf(user);
  if (!force) {
    const wait = waitMessage(Number(meta.email_code_sent_at) || 0);
    if (wait) throw new Error(wait);
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const admin = adminClient();
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    app_metadata: {
      ...user.app_metadata,
      needs_email_code: true,
      email_code_hash: hashCode(email, code, "verify"),
      email_code_expires: Date.now() + CODE_TTL_MS,
      email_code_attempts: 0,
      email_code_sent_at: Date.now(),
    },
  });
  if (error) throw error;

  await sendCodeEmail(email, accountName(user), code, "verify");
}

export async function createPendingAccount(params: {
  email: string;
  password: string;
  fullName: string;
}) {
  const email = params.email.trim().toLowerCase();
  const existing = await findUserByEmail(email);
  if (existing) {
    if (!accountNeedsCode(existing)) {
      return { error: "Ese email ya tiene una cuenta", status: 409 as const };
    }
    await issueVerificationCode(existing);
    return { needsVerification: true as const, email };
  }

  const admin = adminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: params.password,
    email_confirm: false,
    user_metadata: {
      full_name: params.fullName.trim(),
      name: params.fullName.trim(),
    },
    app_metadata: { needs_email_code: true },
  });
  if (error || !data.user) {
    return {
      error: error?.message || "No se pudo crear la cuenta",
      status: 400 as const,
    };
  }

  await issueVerificationCode(data.user, true);
  return { needsVerification: true as const, email };
}

export async function verifyEmailCode(email: string, code: string) {
  const user = await findUserByEmail(email);
  if (!user) {
    return { error: "No encontramos esa cuenta", status: 404 as const };
  }
  if (!accountNeedsCode(user)) {
    return { verified: true as const };
  }

  const meta = metaOf(user);
  const attempts = Number(meta.email_code_attempts) || 0;
  if (attempts >= MAX_ATTEMPTS) {
    return {
      error: "Pedí un código nuevo. Este ya no sirve.",
      status: 429 as const,
    };
  }
  if (!meta.email_code_hash || !meta.email_code_expires) {
    return { error: "Pedí un código nuevo", status: 400 as const };
  }
  if (Date.now() > Number(meta.email_code_expires)) {
    return { error: "El código venció. Pedí uno nuevo.", status: 400 as const };
  }

  const normalized = code.replace(/\D/g, "");
  const matches =
    normalized.length === 6 &&
    hashesMatch(meta.email_code_hash, hashCode(email, normalized, "verify"));

  const admin = adminClient();
  if (!matches) {
    await admin.auth.admin.updateUserById(user.id, {
      app_metadata: {
        ...user.app_metadata,
        email_code_attempts: attempts + 1,
      },
    });
    return { error: "El código no es correcto", status: 400 as const };
  }

  const { error } = await admin.auth.admin.updateUserById(user.id, {
    email_confirm: true,
    app_metadata: {
      ...user.app_metadata,
      needs_email_code: false,
      email_code_hash: null,
      email_code_expires: null,
      email_code_attempts: 0,
    },
  });
  if (error) throw error;
  return { verified: true as const };
}

export async function requestPasswordReset(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  const user = await findUserByEmail(email);
  if (!user) return { sent: true as const };

  const meta = metaOf(user);
  const wait = waitMessage(Number(meta.reset_code_sent_at) || 0);
  if (wait) {
    return { error: wait, status: 429 as const };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const admin = adminClient();
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    app_metadata: {
      ...user.app_metadata,
      reset_code_hash: hashCode(email, code, "reset"),
      reset_code_expires: Date.now() + CODE_TTL_MS,
      reset_code_attempts: 0,
      reset_code_sent_at: Date.now(),
    },
  });
  if (error) throw error;

  await sendCodeEmail(email, accountName(user), code, "reset");
  return { sent: true as const };
}

export async function confirmPasswordReset(params: {
  email: string;
  code: string;
  password: string;
}) {
  const email = params.email.trim().toLowerCase();
  if (params.password.length < 6) {
    return {
      error: "La contraseña debe tener al menos 6 caracteres",
      status: 400 as const,
    };
  }

  const user = await findUserByEmail(email);
  if (!user) {
    return { error: "El código no es correcto", status: 400 as const };
  }

  const meta = metaOf(user);
  const attempts = Number(meta.reset_code_attempts) || 0;
  if (attempts >= MAX_ATTEMPTS) {
    return {
      error: "Pedí un código nuevo. Este ya no sirve.",
      status: 429 as const,
    };
  }
  if (!meta.reset_code_hash || !meta.reset_code_expires) {
    return { error: "Pedí un código nuevo", status: 400 as const };
  }
  if (Date.now() > Number(meta.reset_code_expires)) {
    return { error: "El código venció. Pedí uno nuevo.", status: 400 as const };
  }

  const normalized = params.code.replace(/\D/g, "");
  const matches =
    normalized.length === 6 &&
    hashesMatch(meta.reset_code_hash, hashCode(email, normalized, "reset"));

  const admin = adminClient();
  if (!matches) {
    await admin.auth.admin.updateUserById(user.id, {
      app_metadata: {
        ...user.app_metadata,
        reset_code_attempts: attempts + 1,
      },
    });
    return { error: "El código no es correcto", status: 400 as const };
  }

  const { error } = await admin.auth.admin.updateUserById(user.id, {
    password: params.password,
    email_confirm: true,
    app_metadata: {
      ...user.app_metadata,
      needs_email_code: false,
      email_code_hash: null,
      email_code_expires: null,
      email_code_attempts: 0,
      reset_code_hash: null,
      reset_code_expires: null,
      reset_code_attempts: 0,
    },
  });
  if (error) {
    return {
      error: error.message || "No se pudo cambiar la contraseña",
      status: 400 as const,
    };
  }
  return { reset: true as const };
}
