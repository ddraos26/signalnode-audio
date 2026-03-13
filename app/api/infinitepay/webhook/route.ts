// src/app/api/infinitepay/webhook/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureOrderFromPaidCheckout } from "@/lib/checkout-order";
import { logAppError } from "@/lib/app-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeTrim(v: any) {
  return String(v ?? "").trim();
}

function jsonOk(extra?: any) {
  return NextResponse.json({ ok: true, ...extra });
}

function jsonFail(message: string, status = 400, extra?: any) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/**
 * ✅ Segurança: token na query (?token=...)
 */
function assertToken(url: URL) {
  const token = safeTrim(url.searchParams.get("token") || url.searchParams.get("secret"));
  const expected = safeTrim(process.env.INFINITEPAY_WEBHOOK_SECRET);

  if (!expected) {
    return { ok: false as const, status: 500, error: "INFINITEPAY_WEBHOOK_SECRET não configurado." };
  }
  if (!token || token !== expected) {
    return { ok: false as const, status: 401, error: "Token inválido." };
  }
  return { ok: true as const };
}

/**
 * ✅ Se o provedor mandar o payload aninhado
 */
function unwrapBody(body: any) {
  if (!body) return null;
  return body.data || body.event?.data || body.event || body.payload || body;
}

/**
 * ✅ Detecta se está pago mesmo que o status venha diferente
 */
function isPaidPayload(body: any) {
  const s = safeTrim(
    body?.status ||
      body?.payment_status ||
      body?.state ||
      body?.event ||
      body?.type ||
      body?.payment?.status
  ).toUpperCase();

  if (["PAID", "PAGO", "CONFIRMED", "COMPLETED", "SUCCESS", "APPROVED"].includes(s)) return true;

  // flags comuns
  if (body?.paid === true) return true;
  if (body?.is_paid === true) return true;

  // timestamps comuns
  if (body?.paid_at || body?.paidAt) return true;
  if (body?.approved_at || body?.approvedAt) return true;

  // objetos comuns
  if (safeTrim(body?.payment?.status).toUpperCase() === "PAID") return true;

  return false;
}

/**
 * ✅ Só converte status quando for um status conhecido (não rebaixa!)
 */
function normalizeKnownStatus(v: any): ("CANCELLED" | "EXPIRED" | "WAITING_PAYMENT" | null) {
  const s = safeTrim(v).toUpperCase();
  if (["CANCELLED", "CANCELED", "CANCELADO"].includes(s)) return "CANCELLED";
  if (["EXPIRED", "EXPIRADO"].includes(s)) return "EXPIRED";
  if (["WAITING_PAYMENT", "PENDING", "AGUARDANDO_PAGAMENTO"].includes(s)) return "WAITING_PAYMENT";
  return null; // desconhecido => não mexe
}

/**
 * ✅ GET (teste manual / debug)
 * /api/infinitepay/webhook?token=...&order=CK-XXXX
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);

    const tokenCheck = assertToken(url);
    if (!tokenCheck.ok) return jsonFail(tokenCheck.error, tokenCheck.status);

    const order = safeTrim(url.searchParams.get("order"));
    if (!order) return jsonOk({ message: "Webhook ok (sem order)." });

    const checkout = await prisma.checkout.findUnique({
      where: { publicCode: order },
      select: {
        publicCode: true,
        status: true,
        paymentUrl: true,
        orderId: true,
        providerRef: true,
        receiptUrl: true,
      },
    });

    if (!checkout) return jsonFail("Checkout não encontrado.", 404);

    return jsonOk({ success: true, checkout });
  } catch (e: any) {
    return jsonFail(e?.message || "Erro no GET do webhook.", 500);
  }
}

/**
 * ✅ POST (webhook real)
 */
export async function POST(req: Request) {
  try {
    const url = new URL(req.url);

    const tokenCheck = assertToken(url);
    if (!tokenCheck.ok) return jsonFail(tokenCheck.error, tokenCheck.status);

    const rawBody = await req.json().catch(() => null);
    const body = unwrapBody(rawBody);

    const orderNsu =
      safeTrim(body?.order_nsu) ||
      safeTrim(body?.orderNsu) ||
      safeTrim(body?.order_code) ||
      safeTrim(body?.orderCode) ||
      safeTrim(url.searchParams.get("order"));

    if (!orderNsu) {
      console.error("[infinitepay/webhook] order_nsu ausente", { query: url.search, rawBody });
      await logAppError({
        source: "api/infinitepay/webhook",
        message: "Webhook sem order_nsu/orderCode.",
        path: "/api/infinitepay/webhook",
        method: "POST",
        metadata: {
          query: url.search,
        },
      });
      return jsonFail("order_nsu ausente.", 400, { rawBody });
    }

    const paid = isPaidPayload(body);

    const paymentUrl = safeTrim(body?.payment_url || body?.paymentUrl || body?.url || body?.link || "");
    const receiptUrl = safeTrim(body?.receipt_url || body?.receiptUrl || "");
    const providerRef = safeTrim(body?.invoice_id || body?.invoiceId || body?.id || "");
    const paymentMethod = safeTrim(
      body?.capture_method || body?.payment_method || body?.payment?.method || body?.payment?.capture_method || ""
    ).toUpperCase();
    const paymentBrand = safeTrim(
      body?.card_brand || body?.payment?.card_brand || body?.payment?.brand || ""
    ).toUpperCase();
    const installmentsRaw =
      Number(body?.installments) ||
      Number(body?.payment?.installments) ||
      Number(body?.credit_card?.installments) ||
      0;
    const paymentInstallments = Number.isFinite(installmentsRaw) && installmentsRaw > 0
      ? Math.floor(installmentsRaw)
      : null;

    const checkout = await prisma.checkout.findUnique({
      where: { publicCode: orderNsu },
      select: {
        id: true,
        publicCode: true,
        status: true,
        paymentUrl: true,
        receiptUrl: true,
        providerRef: true,
        variantId: true,
        quantity: true,
        totalCents: true,
        customerName: true,
        customerPhone: true,
        customerEmail: true,
        orderId: true,
      },
    });

    if (!checkout) {
      console.error("[infinitepay/webhook] checkout não encontrado", { orderNsu, rawBody });
      await logAppError({
        source: "api/infinitepay/webhook",
        message: "Webhook apontou checkout inexistente.",
        path: "/api/infinitepay/webhook",
        method: "POST",
        metadata: { orderNsu },
      });
      return jsonFail("Checkout não encontrado.", 404);
    }

    // ✅ Atualiza refs sempre
    // ✅ Status: só altera se for um status conhecido quando ainda não pagou
    const known = normalizeKnownStatus(body?.status || body?.payment_status || body?.state);
    const nextStatus = paid ? "PAID" : known; // se unknown => null => não mexe

    await prisma.checkout.update({
      where: { id: checkout.id },
      data: {
        ...(nextStatus ? { status: nextStatus as any } : {}),
        paymentUrl: paymentUrl || checkout.paymentUrl,
        receiptUrl: receiptUrl || checkout.receiptUrl,
        providerRef: providerRef || checkout.providerRef,
      },
    });

    // Se não pagou, acabou.
    if (!paid) return jsonOk();

    // ✅ Se pagou: garante materialização de Order (idempotente)
    const ensured = await ensureOrderFromPaidCheckout(checkout.publicCode);
    if (!ensured.ok) {
      console.error("[infinitepay/webhook] falha ao materializar pedido", {
        checkoutId: checkout.id,
        error: ensured.error,
      });
      await logAppError({
        source: "api/infinitepay/webhook",
        message: `Falha ao materializar pedido: ${ensured.error}`,
        path: "/api/infinitepay/webhook",
        method: "POST",
        metadata: {
          checkoutId: checkout.id,
          orderNsu,
        },
      });
      return jsonFail(ensured.error, 500);
    }

    return jsonOk();
  } catch (e: any) {
    // 5xx aumenta chance de reprocessamento pelo provedor
    console.error("[infinitepay/webhook] erro", e);
    await logAppError({
      source: "api/infinitepay/webhook",
      message: e?.message || "Erro no webhook.",
      stack: e?.stack,
      path: "/api/infinitepay/webhook",
      method: "POST",
    });
    return jsonFail(e?.message || "Erro no webhook.", 500);
  }
}