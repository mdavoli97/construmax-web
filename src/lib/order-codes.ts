import { randomInt } from "crypto";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "order-codes";
const INDEX_FILE = "index.json";
const ADMIN_NUMBER_START = 1001;
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_BODY = /^[2-9A-HJ-NP-Z]{5}$/;

export type OrderCodes = {
  publicCode: string;
  adminNumber: number;
};

type CodeRecord = OrderCodes & {
  createdAt: string;
};

type CodeIndex = {
  orders: Record<string, CodeRecord>;
  retired: CodeRecord[];
};

type OrderStamp = {
  id: number;
  created_at: string | null;
  public_code?: string | null;
  admin_number?: number | null;
};

function admin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    {
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    }
  );
}

export function normalizePublicCode(value: string | null | undefined) {
  const raw = String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  if (!raw) return null;
  const body = raw.startsWith("CM-")
    ? raw.slice(3)
    : raw.startsWith("CM")
      ? raw.slice(2)
      : raw;
  if (!CODE_BODY.test(body)) return null;
  return `CM-${body}`;
}

export function customerOrderLabel(code: string | null | undefined) {
  return normalizePublicCode(code) || "";
}

export function adminOrderLabel(adminNumber: number | null | undefined) {
  return adminNumber && adminNumber >= ADMIN_NUMBER_START
    ? `#${adminNumber}`
    : "";
}

function randomPublicCode() {
  let body = "";
  for (let i = 0; i < 5; i += 1) {
    body += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `CM-${body}`;
}

function emptyIndex(): CodeIndex {
  return { orders: {}, retired: [] };
}

function missingColumn(error: { message?: string } | null) {
  return /public_code|admin_number/i.test(error?.message || "");
}

async function columnsReady() {
  const { error } = await admin()
    .from("orders")
    .select("id, public_code, admin_number")
    .limit(1);
  if (!error) return true;
  if (missingColumn(error)) return false;
  console.error("No se pudo leer el código del pedido:", error.message);
  return false;
}

async function ensureBucket() {
  const supabase = admin();
  const { data } = await supabase.storage.getBucket(BUCKET);
  if (data) return;
  const { error } = await supabase.storage.createBucket(BUCKET, {
    public: false,
  });
  if (error && !/already exists/i.test(error.message)) {
    throw error;
  }
}

async function downloadJson(path: string) {
  const supabase = admin();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 30);
  if (error || !data?.signedUrl) return null;
  const response = await fetch(`${data.signedUrl}&fresh=${Date.now()}`, {
    cache: "no-store",
  });
  if (!response.ok) return null;
  try {
    return JSON.parse(await response.text()) as unknown;
  } catch {
    return null;
  }
}

async function uploadJson(path: string, value: unknown) {
  const { error } = await admin().storage.from(BUCKET).upload(
    path,
    JSON.stringify(value),
    { upsert: true, contentType: "application/json", cacheControl: "0" }
  );
  if (error) throw error;
}

function asRecord(value: unknown): CodeRecord | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<CodeRecord>;
  const publicCode = normalizePublicCode(row.publicCode);
  const adminNumber = Number(row.adminNumber);
  if (!publicCode || !Number.isInteger(adminNumber)) return null;
  return {
    publicCode,
    adminNumber,
    createdAt: String(row.createdAt || ""),
  };
}

async function readIndex(): Promise<CodeIndex> {
  await ensureBucket();
  const index = emptyIndex();
  const legacy = await downloadJson(INDEX_FILE);
  if (legacy && typeof legacy === "object") {
    const parsed = legacy as Partial<CodeIndex>;
    if (parsed.orders && typeof parsed.orders === "object") {
      for (const [id, record] of Object.entries(parsed.orders)) {
        const clean = asRecord(record);
        if (clean) index.orders[id] = clean;
      }
    }
    if (Array.isArray(parsed.retired)) {
      index.retired = parsed.retired
        .map((record) => asRecord(record))
        .filter((record): record is CodeRecord => Boolean(record));
    }
  }

  const { data: files } = await admin().storage.from(BUCKET).list("", { limit: 1000 });
  for (const file of files || []) {
    if (file.name === "retired.json") {
      const retired = await downloadJson("retired.json");
      if (Array.isArray(retired)) {
        index.retired = retired
          .map((record) => asRecord(record))
          .filter((record): record is CodeRecord => Boolean(record));
      }
      continue;
    }
    const match = /^(\d+)\.json$/.exec(file.name);
    if (!match) continue;
    const record = asRecord(await downloadJson(file.name));
    if (record) index.orders[match[1]] = record;
  }
  return index;
}

async function writeIndex(index: CodeIndex) {
  await ensureBucket();
  for (const [id, record] of Object.entries(index.orders)) {
    await uploadJson(`${id}.json`, record);
  }
  await uploadJson("retired.json", index.retired);
  await uploadJson(INDEX_FILE, index);

  const { data: files } = await admin().storage.from(BUCKET).list("", { limit: 1000 });
  const stale = (files || [])
    .map((file) => file.name)
    .filter((name) => {
      const match = /^(\d+)\.json$/.exec(name);
      return Boolean(match && !index.orders[match[1]]);
    });
  if (stale.length > 0) {
    const { error } = await admin().storage.from(BUCKET).remove(stale);
    if (error) throw error;
  }
}

function recordsOf(index: CodeIndex) {
  return [...Object.values(index.orders), ...index.retired];
}

function usedCodes(index: CodeIndex, extra: string[] = []) {
  const used = new Set(extra.map((code) => code.toUpperCase()));
  for (const record of recordsOf(index)) {
    const code = normalizePublicCode(record?.publicCode);
    if (code) used.add(code);
  }
  return used;
}

function nextAdminNumber(index: CodeIndex, extra: number[] = []) {
  const values = [
    ...recordsOf(index).map((record) => record.adminNumber),
    ...extra,
  ].filter((value) => Number.isInteger(value) && value >= ADMIN_NUMBER_START);
  const highest = values.reduce(
    (max, value) => (value > max ? value : max),
    ADMIN_NUMBER_START - 1
  );
  return highest + 1;
}

function freshCode(used: Set<string>) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = randomPublicCode();
    if (!used.has(code)) {
      used.add(code);
      return code;
    }
  }
  throw new Error("No se pudo generar un código de pedido");
}

async function loadOrders(withColumns: boolean) {
  const columns = withColumns
    ? "id, created_at, public_code, admin_number"
    : "id, created_at";
  const { data, error } = await admin()
    .from("orders")
    .select(columns)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data || []) as unknown as OrderStamp[];
}

function sameStamp(record: CodeRecord | undefined, order: OrderStamp) {
  return Boolean(record && record.createdAt === String(order.created_at || ""));
}

async function ensureColumnCodes() {
  const orders = await loadOrders(true);
  const index = await readIndex();
  const liveCodes = orders
    .map((order) => normalizePublicCode(order.public_code))
    .filter((code): code is string => Boolean(code));
  const used = usedCodes(index, liveCodes);
  let adminNumber = nextAdminNumber(
    index,
    orders.map((order) => Number(order.admin_number))
  );

  for (const order of orders) {
    const publicCode = normalizePublicCode(order.public_code);
    const currentAdmin = Number(order.admin_number);
    const hasAdmin =
      Number.isInteger(currentAdmin) && currentAdmin >= ADMIN_NUMBER_START;
    if (publicCode && hasAdmin) {
      index.orders[String(order.id)] = {
        publicCode,
        adminNumber: currentAdmin,
        createdAt: String(order.created_at || ""),
      };
      continue;
    }

    const stored = index.orders[String(order.id)];
    const storedCode = normalizePublicCode(stored?.publicCode);
    const reusable =
      sameStamp(stored, order) &&
      Boolean(storedCode) &&
      !liveCodes.includes(storedCode || "");
    const nextCode = publicCode || (reusable && storedCode ? storedCode : freshCode(used));
    const nextAdmin = hasAdmin
      ? currentAdmin
      : reusable && stored.adminNumber >= ADMIN_NUMBER_START
        ? stored.adminNumber
        : adminNumber;
    if (!hasAdmin && nextAdmin >= adminNumber) adminNumber = nextAdmin + 1;
    used.add(nextCode);
    liveCodes.push(nextCode);

    const { error } = await admin()
      .from("orders")
      .update({ public_code: nextCode, admin_number: nextAdmin })
      .eq("id", order.id);
    if (error) throw error;

    index.orders[String(order.id)] = {
      publicCode: nextCode,
      adminNumber: nextAdmin,
      createdAt: String(order.created_at || ""),
    };
  }

  await writeIndex(index);
}

async function ensureStoredCodes() {
  const orders = await loadOrders(false);
  const index = await readIndex();
  const liveIds = new Set(orders.map((order) => String(order.id)));
  let changed = false;

  for (const [id, record] of Object.entries(index.orders)) {
    const order = orders.find((row) => String(row.id) === id);
    if (!liveIds.has(id) || !order || !sameStamp(record, order)) {
      index.retired.push(record);
      delete index.orders[id];
      changed = true;
    }
  }

  const used = usedCodes(index);
  let adminNumber = nextAdminNumber(index);

  for (const order of orders) {
    const key = String(order.id);
    const current = index.orders[key];
    if (
      current &&
      normalizePublicCode(current.publicCode) &&
      current.adminNumber >= ADMIN_NUMBER_START
    ) {
      continue;
    }
    index.orders[key] = {
      publicCode: freshCode(used),
      adminNumber,
      createdAt: String(order.created_at || ""),
    };
    adminNumber += 1;
    changed = true;
  }

  if (changed) await writeIndex(index);
  return index;
}

export async function ensureOrderCodes() {
  if (await columnsReady()) {
    await ensureColumnCodes();
    return;
  }
  await ensureStoredCodes();
}

export async function codesForOrder(orderId: number): Promise<OrderCodes | null> {
  const codes = await codesForOrders([orderId]);
  return codes.get(orderId) || null;
}

export async function codesForOrders(orderIds: number[]) {
  await ensureOrderCodes();
  const result = new Map<number, OrderCodes>();
  if (orderIds.length === 0) return result;

  if (await columnsReady()) {
    const { data, error } = await admin()
      .from("orders")
      .select("id, public_code, admin_number")
      .in("id", orderIds);
    if (error) throw error;
    for (const row of data || []) {
      const publicCode = normalizePublicCode(row.public_code);
      const adminNumber = Number(row.admin_number);
      if (!publicCode || !Number.isInteger(adminNumber)) continue;
      result.set(Number(row.id), { publicCode, adminNumber });
    }
    return result;
  }

  const index = await readIndex();
  for (const id of orderIds) {
    const record = index.orders[String(id)];
    const publicCode = normalizePublicCode(record?.publicCode);
    if (!record || !publicCode) continue;
    result.set(id, { publicCode, adminNumber: record.adminNumber });
  }
  return result;
}

export async function resolveOrderId(reference: string | null | undefined) {
  const raw = String(reference || "").trim();
  if (!raw) return null;

  const publicCode = normalizePublicCode(raw);
  if (publicCode) {
    await ensureOrderCodes();
    if (await columnsReady()) {
      const { data } = await admin()
        .from("orders")
        .select("id")
        .eq("public_code", publicCode)
        .maybeSingle();
      return data?.id ? Number(data.id) : null;
    }
    const index = await readIndex();
    const match = Object.entries(index.orders).find(
      ([, record]) => normalizePublicCode(record.publicCode) === publicCode
    );
    return match ? Number(match[0]) : null;
  }

  if (!/^\d+$/.test(raw)) return null;
  const orderId = Number(raw);
  if (!Number.isInteger(orderId) || orderId <= 0) return null;
  const { data } = await admin()
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .maybeSingle();
  return data?.id ? Number(data.id) : null;
}

export async function withOrderCodes<T extends { id: number }>(orders: T[]) {
  const codes = await codesForOrders(orders.map((order) => Number(order.id)));
  return orders.map((order) => {
    const assigned = codes.get(Number(order.id));
    return {
      ...order,
      public_code: assigned?.publicCode || null,
      admin_number: assigned?.adminNumber || null,
    };
  });
}
