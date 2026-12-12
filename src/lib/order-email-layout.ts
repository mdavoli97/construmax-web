type OrderEmailEvent =
  | "received"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled"
  | "proof";

export type OrderEmailItem = {
  name: string;
  quantity: number;
  total: string;
};

export type OrderEmailView = {
  event: OrderEmailEvent;
  id: number;
  code: string;
  adminNumber: number;
  when: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  document: string;
  paymentMethod: string;
  paymentLabel: string;
  statusLabel: string;
  deliveryMethod: string;
  deliveryLabel: string;
  deliveryLines: string[];
  observations: string;
  items: OrderEmailItem[];
  subtotal: string;
  tax: string;
  shipping: string;
  total: string;
  storeAddress: string;
  storeHours: string[];
  bankLines: string[];
  proofUrl: string;
  orderUrl: string;
  adminUrl: string;
};

function customerRef(view: OrderEmailView) {
  return view.code || String(view.id);
}

function adminRef(view: OrderEmailView) {
  const number = view.adminNumber ? `#${view.adminNumber}` : `#${view.id}`;
  return view.code ? `${number} · ${view.code}` : number;
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shell(preheader: string, body: string) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ConstruMax</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
          ${body}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function badge(symbol: string, background: string, color: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 16px;">
    <tr>
      <td width="48" height="48" align="center" valign="middle" style="width:48px;height:48px;background:${background};border-radius:24px;color:${color};font-size:22px;font-weight:700;font-family:Arial,Helvetica,sans-serif;">${symbol}</td>
    </tr>
  </table>`;
}

function infoCell(label: string, value: string) {
  return `<td width="50%" valign="top" style="width:50%;padding:12px 16px;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:#6b7280;">${esc(label)}</div>
    <div style="margin-top:4px;font-size:14px;line-height:20px;font-weight:600;color:#111827;">${value}</div>
  </td>`;
}

function productRows(items: OrderEmailItem[]) {
  if (items.length === 0) {
    return `<tr><td style="padding:14px 16px;color:#6b7280;font-size:14px;font-family:Arial,Helvetica,sans-serif;">El detalle de productos se está confirmando.</td></tr>`;
  }
  return items
    .map(
      (item, index) => `<tr>
        <td style="padding:12px 16px;border-top:${index === 0 ? "0" : "1px solid #f3f4f6"};font-size:14px;line-height:20px;color:#374151;font-family:Arial,Helvetica,sans-serif;">
          ${esc(String(item.quantity))} × ${esc(item.name)}
        </td>
        <td align="right" style="padding:12px 16px;border-top:${index === 0 ? "0" : "1px solid #f3f4f6"};font-size:14px;font-weight:600;color:#111827;white-space:nowrap;font-family:Arial,Helvetica,sans-serif;">
          ${esc(item.total)}
        </td>
      </tr>`
    )
    .join("");
}

function totals(view: OrderEmailView) {
  const row = (label: string, value: string, strong = false) => `<tr>
    <td style="padding:6px 0;font-size:${strong ? "16px" : "14px"};color:${strong ? "#111827" : "#4b5563"};font-weight:${strong ? "700" : "400"};font-family:Arial,Helvetica,sans-serif;">${esc(label)}</td>
    <td align="right" style="padding:6px 0;font-size:${strong ? "16px" : "14px"};color:#111827;font-weight:${strong ? "700" : "600"};font-family:Arial,Helvetica,sans-serif;">${esc(value)}</td>
  </tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;border-top:1px solid #e5e7eb;">
    ${row("Subtotal", view.subtotal)}
    ${row("IVA", view.tax)}
    ${row("Envío", view.shipping)}
    ${row("Total", view.total, true)}
  </table>`;
}

function productsBlock(view: OrderEmailView) {
  return `<div style="margin-top:22px;font-size:16px;font-weight:700;color:#111827;font-family:Arial,Helvetica,sans-serif;">Productos</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;border:1px solid #e5e7eb;border-radius:8px;">
      ${productRows(view.items)}
    </table>
    ${totals(view)}`;
}

function button(href: string, label: string, color = "#ea580c") {
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:24px auto 0;">
    <tr>
      <td align="center" bgcolor="${color}" style="border-radius:8px;">
        <a href="${esc(href)}" style="display:inline-block;padding:12px 22px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;font-family:Arial,Helvetica,sans-serif;">${esc(label)}</a>
      </td>
    </tr>
  </table>`;
}

function note(background: string, border: string, color: string, lines: string[]) {
  return `<div style="margin-top:18px;padding:14px 16px;background:${background};border:1px solid ${border};border-radius:8px;font-size:14px;line-height:22px;color:${color};font-family:Arial,Helvetica,sans-serif;">
    ${lines.map((line) => esc(line)).join("<br />")}
  </div>`;
}

function customerCopy(view: OrderEmailView) {
  const pickup = view.deliveryMethod === "pickup";
  if (view.event === "received" && view.paymentMethod === "card") {
    return {
      title: "Compra confirmada",
      symbol: "✓",
      background: "#dcfce7",
      color: "#16a34a",
      lead: "El pago quedó registrado. Este es el detalle de tu compra.",
      extra: note(
        "#f0fdf4",
        "#bbf7d0",
        "#166534",
        ["Mercado Pago aprobó el pago. Vamos a preparar el pedido."]
      ),
    };
  }
  if (view.event === "received" && view.paymentMethod === "transfer") {
    const bank =
      view.bankLines.length > 0
        ? view.bankLines
        : ["Respondé este mail y te pasamos los datos de la cuenta."];
    return {
      title: "Pedido registrado",
      symbol: "✓",
      background: "#dcfce7",
      color: "#16a34a",
      lead: "Quedó anotado. El pedido se prepara cuando el dinero entre en la cuenta.",
      extra:
        note("#fffbeb", "#fde68a", "#92400e", [
          `Transferí el importe exacto de ${view.total} dentro de las 48 horas.`,
          `Referencia: Pedido ${customerRef(view)}`,
          ...bank,
        ]) + button(view.proofUrl, "Subir comprobante"),
    };
  }
  if (view.event === "received") {
    return {
      title: "Pedido registrado",
      symbol: "✓",
      background: "#dcfce7",
      color: "#16a34a",
      lead: "Quedó anotado. El equipo confirma la disponibilidad y coordina el pago.",
      extra: note("#fffbeb", "#fde68a", "#92400e", [
        pickup
          ? "El efectivo se paga al retirar en el local."
          : "El efectivo se paga al recibir el envío. No se entrega la mercadería sin el cobro.",
      ]),
    };
  }
  if (view.event === "confirmed") {
    return {
      title: "Pago confirmado",
      symbol: "✓",
      background: "#dcfce7",
      color: "#16a34a",
      lead: "El importe quedó registrado.",
      extra: note("#f0fdf4", "#bbf7d0", "#166534", [
        `Pago: ${view.paymentLabel}.`,
        `Importe registrado: ${view.total}.`,
        "Saldo pendiente: $ 0.",
      ]),
    };
  }
  if (view.event === "dispatched") {
    return {
      title: pickup ? "Listo para retirar" : "Tu pedido está en camino",
      symbol: "✓",
      background: "#dcfce7",
      color: "#16a34a",
      lead: pickup
        ? "Ya podés pasar a buscarlo."
        : "Ya salió hacia el domicilio.",
      extra: "",
    };
  }
  if (view.event === "delivered") {
    return {
      title: pickup ? "Pedido retirado" : "Pedido entregado",
      symbol: "✓",
      background: "#dcfce7",
      color: "#16a34a",
      lead: "Gracias por comprar en ConstruMax.",
      extra: "",
    };
  }
  return {
    title: "Pedido cancelado",
    symbol: "×",
    background: "#fee2e2",
    color: "#dc2626",
    lead: "Si creés que es un error, respondé este mail y lo revisamos.",
    extra: "",
  };
}

function customerSubject(view: OrderEmailView) {
  if (view.event === "received") return `Recibimos tu pedido ${customerRef(view)}`;
  if (view.event === "confirmed") return `Confirmamos tu pedido ${customerRef(view)}`;
  if (view.event === "dispatched") {
    return view.deliveryMethod === "pickup"
      ? `Tu pedido ${customerRef(view)} está listo para retirar`
      : `Tu pedido ${customerRef(view)} está en camino`;
  }
  if (view.event === "delivered") return `Entregamos tu pedido ${customerRef(view)}`;
  return `Cancelamos el pedido ${customerRef(view)}`;
}

export function renderCustomerEmail(view: OrderEmailView) {
  const copy = customerCopy(view);
  const delivery = view.deliveryLines.map((line) => esc(line)).join("<br />");
  const html = shell(
    `${copy.title}. Pedido ${customerRef(view)}.`,
    `<tr>
      <td style="background:#ea580c;padding:18px 28px;font-family:Arial,Helvetica,sans-serif;">
        <div style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.08em;">CONSTRUMAX</div>
        <div style="color:#ffedd5;font-size:12px;margin-top:2px;">Materiales de construcción</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 28px 8px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
        ${badge(copy.symbol, copy.background, copy.color)}
        <div style="font-size:24px;line-height:30px;font-weight:700;color:#111827;">${esc(copy.title)}</div>
        <div style="margin-top:8px;font-size:18px;font-weight:700;color:#111827;">Pedido ${esc(customerRef(view))}</div>
        <div style="margin-top:8px;font-size:14px;line-height:22px;color:#4b5563;">${esc(copy.lead)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:8px 28px 28px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:8px;">
          <tr>
            ${infoCell("Fecha", esc(view.when))}
            ${infoCell("Pago", esc(view.paymentLabel))}
          </tr>
          <tr>
            ${infoCell("Cliente", esc(view.customerName))}
            ${infoCell("Entrega", delivery)}
          </tr>
        </table>
        ${productsBlock(view)}
        ${copy.extra}
        ${button(view.orderUrl, "Ver mi pedido")}
        <div style="margin-top:22px;text-align:center;font-size:12px;line-height:18px;color:#9ca3af;font-family:Arial,Helvetica,sans-serif;">
          ${esc(view.storeAddress)}<br />
          ${view.storeHours.map((line) => esc(line)).join("<br />")}
        </div>
      </td>
    </tr>`
  );
  const text = [
    `ConstruMax — ${copy.title}`,
    `Pedido ${customerRef(view)}`,
    copy.lead,
    `Fecha: ${view.when}`,
    `Pago: ${view.paymentLabel}`,
    `Entrega: ${view.deliveryLines.join(", ")}`,
    "",
    "Productos",
    ...view.items.map((item) => `${item.quantity} × ${item.name} — ${item.total}`),
    "",
    `Subtotal: ${view.subtotal}`,
    `IVA: ${view.tax}`,
    `Envío: ${view.shipping}`,
    `Total: ${view.total}`,
    "",
    view.orderUrl,
  ].join("\n");
  return { subject: customerSubject(view), html, text };
}

function adminCopy(view: OrderEmailView) {
  const pickup = view.deliveryMethod === "pickup";
  if (view.event === "proof") {
    return {
      subject: `Comprobante subido · pedido ${adminRef(view)} · revisar la cuenta`,
      title: "Comprobante para revisar",
      lines: [
        "El cliente subió un comprobante.",
        "Eso no acredita el pago.",
        "Confirmá el pedido recién cuando el dinero esté en la cuenta.",
      ],
      background: "#f0f9ff",
      border: "#bae6fd",
      color: "#0c4a6e",
    };
  }
  if (view.event === "received" && view.paymentMethod === "card") {
    return {
      subject: `Nuevo pedido ${adminRef(view)} · Mercado Pago aprobado · ${view.total}`,
      title: "Pago aprobado, se puede preparar",
      lines: [
        "Mercado Pago aprobó el pago.",
        "El pedido ya puede prepararse.",
      ],
      background: "#f0fdf4",
      border: "#bbf7d0",
      color: "#166534",
    };
  }
  if (view.event === "received" && view.paymentMethod === "transfer") {
    return {
      subject: `Nuevo pedido ${adminRef(view)} · falta la transferencia · ${view.total}`,
      title: "Esperar el dinero en la cuenta",
      lines: [
        `El cliente tiene que transferir ${view.total} dentro de las 48 horas.`,
        "No prepares el pedido hasta ver el dinero acreditado.",
        "El comprobante, si lo sube, no alcanza para confirmar.",
      ],
      background: "#fffbeb",
      border: "#fde68a",
      color: "#92400e",
    };
  }
  if (view.event === "received") {
    return {
      subject: `Nuevo pedido ${adminRef(view)} · efectivo pendiente · ${view.total}`,
      title: "Cobro en efectivo pendiente",
      lines: [
        "Confirmá la disponibilidad antes de preparar.",
        pickup
          ? "El efectivo se cobra al retirar en el local."
          : "El efectivo se cobra al entregar. No dejes la mercadería sin el pago.",
      ],
      background: "#fffbeb",
      border: "#fde68a",
      color: "#92400e",
    };
  }
  if (view.event === "confirmed") {
    return {
      subject: `Pago registrado · pedido ${adminRef(view)} · ${view.total}`,
      title: "Pago registrado",
      lines: [`Importe registrado: ${view.total}.`, "Saldo pendiente: $ 0.", "Se puede preparar."],
      background: "#f0fdf4",
      border: "#bbf7d0",
      color: "#166534",
    };
  }
  if (view.event === "dispatched") {
    return {
      subject: pickup
        ? `Listo para retirar · pedido ${adminRef(view)}`
        : `En camino · pedido ${adminRef(view)}`,
      title: pickup ? "Marcado listo para retirar" : "Marcado en camino",
      lines: pickup
        ? ["El cliente ya puede pasar a buscarlo.", view.storeAddress]
        : ["El envío quedó marcado en camino.", ...view.deliveryLines],
      background: "#eef2ff",
      border: "#c7d2fe",
      color: "#312e81",
    };
  }
  if (view.event === "delivered") {
    return {
      subject: `Entregado · pedido ${adminRef(view)}`,
      title: "Entrega registrada",
      lines: ["El pedido quedó marcado como entregado."],
      background: "#f0fdf4",
      border: "#bbf7d0",
      color: "#166534",
    };
  }
  return {
    subject: `Cancelado · pedido ${adminRef(view)}`,
    title: "Pedido cancelado",
    lines: ["El pedido quedó cancelado. No se prepara ni se cobra."],
    background: "#fef2f2",
    border: "#fecaca",
    color: "#991b1b",
  };
}

function contactLine(label: string, value: string, href?: string) {
  if (!value) return "";
  const shown = href
    ? `<a href="${esc(href)}" style="color:#111827;text-decoration:none;">${esc(value)}</a>`
    : esc(value);
  return `<tr>
    <td style="padding:4px 0;font-size:13px;color:#6b7280;font-family:Arial,Helvetica,sans-serif;">${esc(label)}</td>
    <td style="padding:4px 0;font-size:14px;font-weight:600;color:#111827;font-family:Arial,Helvetica,sans-serif;">${shown}</td>
  </tr>`;
}

export function renderAdminEmail(view: OrderEmailView) {
  const copy = adminCopy(view);
  const html = shell(
    copy.lines[0],
    `<tr>
      <td style="background:#111827;padding:18px 28px;font-family:Arial,Helvetica,sans-serif;">
        <div style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.08em;">CONSTRUMAX</div>
        <div style="color:#d1d5db;font-size:12px;margin-top:2px;">Aviso interno · no es el mail del cliente</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 28px 8px;font-family:Arial,Helvetica,sans-serif;">
        <div style="font-size:13px;letter-spacing:0.06em;text-transform:uppercase;color:#6b7280;">Pedido ${esc(adminRef(view))} · ${esc(view.statusLabel)}</div>
        <div style="margin-top:6px;font-size:22px;line-height:28px;font-weight:700;color:#111827;">${esc(copy.title)}</div>
        ${note(copy.background, copy.border, copy.color, copy.lines)}
      </td>
    </tr>
    <tr>
      <td style="padding:8px 28px 28px;">
        <div style="font-size:16px;font-weight:700;color:#111827;font-family:Arial,Helvetica,sans-serif;">Cliente</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
          ${contactLine("Nombre", view.customerName)}
          ${contactLine("Email", view.customerEmail, view.customerEmail ? `mailto:${view.customerEmail}` : undefined)}
          ${contactLine("Teléfono", view.customerPhone, view.customerPhone ? `tel:${view.customerPhone}` : undefined)}
          ${contactLine("Documento", view.document)}
          ${contactLine("Pago", `${view.paymentLabel} · ${view.total}`)}
          ${contactLine("Entrega", view.deliveryLines.join(" · "))}
          ${contactLine("Fecha", view.when)}
          ${contactLine("Notas", view.observations)}
        </table>
        ${productsBlock(view)}
        ${button(view.adminUrl, "Abrir en el panel", "#111827")}
      </td>
    </tr>`
  );
  const text = [
    `Aviso interno · Pedido ${adminRef(view)}`,
    copy.title,
    ...copy.lines,
    "",
    `Cliente: ${view.customerName}`,
    `Email: ${view.customerEmail}`,
    `Teléfono: ${view.customerPhone}`,
    view.document ? `Documento: ${view.document}` : "",
    `Pago: ${view.paymentLabel} · ${view.total}`,
    `Estado: ${view.statusLabel}`,
    `Entrega: ${view.deliveryLines.join(", ")}`,
    view.observations ? `Notas: ${view.observations}` : "",
    "",
    "Productos",
    ...view.items.map((item) => `${item.quantity} × ${item.name} — ${item.total}`),
    "",
    view.adminUrl,
  ]
    .filter(Boolean)
    .join("\n");
  return { subject: copy.subject, html, text };
}
