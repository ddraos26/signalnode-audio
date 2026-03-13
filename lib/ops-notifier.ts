import { notifyPushOrderPaid } from "@/lib/push-notifier";
import { sendCustomerPaidEmail } from "@/lib/customer-email";
import { prisma } from "@/lib/prisma";
import { formatVariantDisplay } from "@/lib/variant-options";

type NotifyInput = {
  orderId: string;
  checkoutCode: string;
  totalCents: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
};

async function getOrderEmailItems(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      items: {
        select: {
          quantity: true,
          priceCents: true,
          variant: {
            select: {
              color: true,
              storage: true,
              imageUrl: true,
              product: { select: { title: true } },
            },
          },
        },
      },
    },
  });

  if (!order) return [];
  return order.items.map((it) => ({
    title: String(it.variant.product.title || "Produto"),
    variation:
      formatVariantDisplay(it.variant.color, it.variant.storage).trim() || null,
    quantity: Math.max(1, Number(it.quantity || 1)),
    unitPriceCents: Math.max(0, Number(it.priceCents || 0)),
    imageUrl: String(it.variant.imageUrl || "").trim() || null,
  }));
}

function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format((cents || 0) / 100);
}

function normalizePhone(v: string) {
  return String(v || "").replace(/\D+/g, "");
}

async function notifyViaWebhook(message: string, payload: Record<string, unknown>) {
  const url = String(process.env.WHATSAPP_NOTIFY_WEBHOOK_URL || "").trim();
  if (!url) return false;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event: "ORDER_PAID",
      message,
      ...payload,
    }),
  });

  return res.ok;
}

async function notifyViaWhatsAppCloud(message: string) {
  const token = String(process.env.WHATSAPP_CLOUD_TOKEN || "").trim();
  const phoneNumberId = String(process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID || "").trim();
  const to = normalizePhone(String(process.env.WHATSAPP_NOTIFY_TO || ""));

  if (!token || !phoneNumberId || !to) return false;

  const res = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: message },
    }),
  });

  return res.ok;
}

export async function notifyOpsOrderPaid(input: NotifyInput) {
  const baseUrl = String(process.env.APP_BASE_URL || process.env.APP_URL || "").replace(/\/+$/, "");
  const adminOrderUrl = baseUrl ? `${baseUrl}/admin/pedidos/${input.orderId}` : "";
  const customerTrackUrl = baseUrl
    ? `${baseUrl}/api/customer/auth/checkout?order=${encodeURIComponent(
        input.checkoutCode
      )}&next=${encodeURIComponent("/minha-conta")}`
    : "";
  const message =
    `Pedido pago recebido ✅\n` +
    `Checkout: ${input.checkoutCode}\n` +
    `Cliente: ${input.customerName} (${input.customerPhone})\n` +
    `Valor: ${formatBRL(input.totalCents)}\n` +
    (adminOrderUrl ? `Painel: ${adminOrderUrl}` : `Pedido ID: ${input.orderId}`);

  const payload = {
    orderId: input.orderId,
    checkoutCode: input.checkoutCode,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    totalCents: input.totalCents,
    orderUrl: adminOrderUrl,
  };

  try {
    // Notificações não devem bloquear o fluxo do pedido, mas aguardamos para não perder envio em serverless.
    const pushPromise = notifyPushOrderPaid({
      orderId: input.orderId,
      checkoutCode: input.checkoutCode,
      customerName: input.customerName,
      totalCents: input.totalCents,
    });

    const emailTo = String(input.customerEmail || "").trim();
    const emailItems =
      emailTo && input.orderId
        ? await getOrderEmailItems(input.orderId).catch(() => [])
        : [];
    const emailPromise = emailTo
      ? sendCustomerPaidEmail({
          to: emailTo,
          customerName: input.customerName,
          orderId: input.orderId,
          checkoutCode: input.checkoutCode,
          totalCents: input.totalCents,
          items: emailItems,
          assetBaseUrl: baseUrl || undefined,
          orderUrl: customerTrackUrl || undefined,
        })
      : Promise.resolve({ ok: false as const, reason: "no_customer_email" as const });

    await Promise.allSettled([pushPromise, emailPromise]);

    const sentWebhook = await notifyViaWebhook(message, payload);
    if (sentWebhook) return { ok: true as const, channel: "webhook" as const };

    const sentCloud = await notifyViaWhatsAppCloud(message);
    if (sentCloud) return { ok: true as const, channel: "whatsapp_cloud" as const };

    return { ok: false as const, channel: "none" as const };
  } catch (e) {
    console.error("[ops-notifier] erro ao notificar", e);
    return { ok: false as const, channel: "error" as const };
  }
}