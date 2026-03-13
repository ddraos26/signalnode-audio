import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

const HANDLE = process.env.INFINITEPAY_HANDLE || "";
const WEBHOOK_URL = process.env.INFINITEPAY_WEBHOOK_URL || "";
const REDIRECT_URL = process.env.INFINITEPAY_REDIRECT_URL || "";

type Body = {
  variantId: string;
  quantity?: number;
  customer?: {
    name?: string;
    email?: string;
    phone_number?: string; // InfinityPay usa phone_number
  };
};

export async function POST(req: Request) {
  try {
    if (!HANDLE) {
      return NextResponse.json({ ok: false, error: "INFINITEPAY_HANDLE não configurado" }, { status: 500 });
    }

    const body = (await req.json().catch(() => null)) as Body | null;

    const variantId = String(body?.variantId ?? "").trim();
    const quantity = Math.max(1, Number(body?.quantity ?? 1));

    const customerName = String(body?.customer?.name ?? "").trim();
    const customerEmail = String(body?.customer?.email ?? "").trim();
    const customerPhone = String(body?.customer?.phone_number ?? "").trim();

    if (!variantId) {
      return NextResponse.json({ ok: false, error: "variantId é obrigatório" }, { status: 400 });
    }

    const variant = await prisma.variant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });

    if (!variant || !variant.product?.isActive) {
      return NextResponse.json({ ok: false, error: "Variação/produto não encontrado" }, { status: 404 });
    }

    const unitPrice = variant.priceCents;
    const totalCents = unitPrice * quantity;

    // order_nsu: identificador do seu sistema -> vamos usar um UUID
    const orderNsu = randomUUID();

    // cria checkout local primeiro (status CREATED)
    await prisma.checkout.create({
      data: {
        publicCode: orderNsu, // usa como order_nsu
        status: "CREATED",
        provider: "INFINITYPAY",
        providerRef: null,
        paymentUrl: null,
        receiptUrl: null,
        customerName: customerName || "Cliente",
        customerPhone: customerPhone || "",
        customerEmail: customerEmail || null,
        variantId: variant.id,
        quantity,
        totalCents,
      },
    });

    // monta payload oficial da InfinityPay
    const payload: any = {
      handle: HANDLE,
      order_nsu: orderNsu,
      items: [
        {
          quantity,
          price: unitPrice, // centavos
          description: `${variant.product.title} (${variant.color} • ${variant.storage})`,
        },
      ],
    };

    if (REDIRECT_URL) payload.redirect_url = REDIRECT_URL;
    if (WEBHOOK_URL) payload.webhook_url = WEBHOOK_URL;

    // customer é opcional (mas ajuda muito)
    if (customerName || customerEmail || customerPhone) {
      payload.customer = {
        name: customerName || "Cliente",
        email: customerEmail || undefined,
        phone_number: customerPhone || undefined,
      };
    }

    const res = await fetch("https://api.infinitepay.io/invoices/public/checkout/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.url) {
      // marca como cancelado/erro para auditoria
      await prisma.checkout.update({
        where: { publicCode: orderNsu },
        data: { status: "CANCELLED" },
      });

      return NextResponse.json(
        { ok: false, error: json?.message || "Erro ao criar link na InfinitePay", details: json },
        { status: 400 }
      );
    }

    // salva paymentUrl
    await prisma.checkout.update({
      where: { publicCode: orderNsu },
      data: { paymentUrl: String(json.url) },
    });

    return NextResponse.json({ ok: true, url: String(json.url), order_nsu: orderNsu });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "Erro inesperado" }, { status: 500 });
  }
}