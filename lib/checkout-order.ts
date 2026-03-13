import { prisma } from "@/lib/prisma";
import { notifyOpsOrderPaid } from "@/lib/ops-notifier";

type EnsureOrderResult =
  | {
      ok: true;
      created: boolean;
      orderId: string | null;
      status: string;
      checkoutCode: string;
      notify?: {
        checkoutCode: string;
        totalCents: number;
        customerName: string;
        customerPhone: string;
        customerEmail?: string | null;
      };
    }
  | { ok: false; error: string };

export async function ensureOrderFromPaidCheckout(checkoutCode: string): Promise<EnsureOrderResult> {
  return await prisma.$transaction(async (tx) => {
    const checkout = await tx.checkout.findUnique({
      where: { publicCode: checkoutCode },
      select: {
        id: true,
        publicCode: true,
        status: true,
        receiptUrl: true,
        orderId: true,
        variantId: true,
        quantity: true,
        totalCents: true,
        customerName: true,
        customerPhone: true,
        customerEmail: true,
        customerCpf: true,
      },
    });

    if (!checkout) return { ok: false as const, error: "Checkout não encontrado." };

    // Verificar se já existe um pedido para este checkout
    if (checkout.orderId) {
      return {
        ok: true as const,
        created: false,
        orderId: checkout.orderId,
        status: "PAID",
        checkoutCode: checkout.publicCode,
      };
    }

    // Se o checkout não está pago, não criar pedido
    if (checkout.status !== "PAID") {
      return {
        ok: true as const,
        created: false,
        orderId: null,
        status: checkout.status,
        checkoutCode: checkout.publicCode,
      };
    }

    // Verificar estoque
    const variant = await tx.variant.findUnique({
      where: { id: checkout.variantId },
      select: { id: true, stock: true, priceCents: true },
    });

    if (!variant) return { ok: false as const, error: `Variant não encontrada: ${checkout.variantId}` };
    if ((variant.stock ?? 0) < checkout.quantity) {
      await tx.checkout.update({
        where: { id: checkout.id },
        data: { status: "CANCELLED" },
      });
      return {
        ok: true as const,
        created: false,
        orderId: null,
        status: "CANCELLED",
        checkoutCode: checkout.publicCode,
      };
    }

    // Criar cliente se não existir
    let customer = await tx.customer.findUnique({
      where: { phone: checkout.customerPhone },
    });

    if (!customer) {
      customer = await tx.customer.create({
        data: {
          name: checkout.customerName,
          phone: checkout.customerPhone,
          email: checkout.customerEmail,
          cpf: checkout.customerCpf,
        },
      });
    }

    // Criar pedido
    const order = await tx.order.create({
      data: {
        totalCents: checkout.totalCents,
        subtotalCents: checkout.totalCents,
        discountCents: 0,
        shippingCostCents: 0,
        customerId: customer.id,
        items: {
          create: {
            variantId: checkout.variantId,
            quantity: checkout.quantity,
            priceCents: variant.priceCents,
          },
        },
      },
    });

    // Atualizar checkout com orderId
    await tx.checkout.update({
      where: { id: checkout.id },
      data: { orderId: order.id },
    });

    // Atualizar estoque
    await tx.variant.update({
      where: { id: checkout.variantId },
      data: { stock: { decrement: checkout.quantity } },
    });

    return {
      ok: true as const,
      created: true,
      orderId: order.id,
      status: "PAID",
      checkoutCode: checkout.publicCode,
      notify: {
        checkoutCode: checkout.publicCode,
        totalCents: checkout.totalCents,
        customerName: checkout.customerName,
        customerPhone: checkout.customerPhone,
        customerEmail: checkout.customerEmail ?? null,
      },
    };
  });
}