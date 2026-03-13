import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

type EmailItem = {
  title: string;
  variation: string | null;
  quantity: number;
  unitPriceCents: number;
  imageUrl: string | null;
};

type SendCustomerPaidEmailInput = {
  to: string;
  customerName: string;
  orderId: string;
  checkoutCode: string;
  totalCents: number;
  items: EmailItem[];
  assetBaseUrl?: string;
  orderUrl?: string;
};

function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function generateOrderEmailHtml(input: SendCustomerPaidEmailInput) {
  const itemsHtml = input.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">
        ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">` : ""}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">
        <strong>${item.title}</strong>
        ${item.variation ? `<br><small style="color: #666;">${item.variation}</small>` : ""}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">
        ${item.quantity}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">
        ${formatBRL(item.unitPriceCents)}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">
        ${formatBRL(item.quantity * item.unitPriceCents)}
      </td>
    </tr>
  `
    )
    .join("");

  const totalHtml = `
    <tr>
      <td colspan="4" style="padding: 10px; text-align: right; font-weight: bold;">
        Total:
      </td>
      <td style="padding: 10px; text-align: right; font-weight: bold;">
        ${formatBRL(input.totalCents)}
      </td>
    </tr>
  `;

  const orderUrlHtml = input.orderUrl
    ? `<p style="margin: 20px 0;"><a href="${input.orderUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Acompanhar Pedido</a></p>`
    : "";

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Pedido Confirmado - SignalNode Audio</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #007bff; margin: 0;">SignalNode Audio</h1>
        <p style="color: #666; margin: 5px 0;">Sistemas de Áudio Profissional</p>
      </div>

      <h2 style="color: #28a745;">Pedido Confirmado! ✅</h2>

      <p>Olá <strong>${input.customerName}</strong>,</p>

      <p>Seu pedido foi confirmado e o pagamento foi aprovado. Obrigado por escolher a SignalNode Audio!</p>

      <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0;">Detalhes do Pedido</h3>
        <p><strong>Código do Checkout:</strong> ${input.checkoutCode}</p>
        <p><strong>ID do Pedido:</strong> ${input.orderId}</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background: #f8f9fa;">
            <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;"></th>
            <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;">Produto</th>
            <th style="padding: 10px; text-align: center; border-bottom: 2px solid #dee2e6;">Qtd</th>
            <th style="padding: 10px; text-align: right; border-bottom: 2px solid #dee2e6;">Preço Unit.</th>
            <th style="padding: 10px; text-align: right; border-bottom: 2px solid #dee2e6;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
          ${totalHtml}
        </tbody>
      </table>

      ${orderUrlHtml}

      <p>Em breve você receberá atualizações sobre o status do seu pedido.</p>

      <p>Atenciosamente,<br>
      Equipe SignalNode Audio</p>

      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666; font-size: 12px;">
        <p>Este é um email automático, por favor não responda.</p>
      </div>
    </body>
    </html>
  `;
}

export async function sendCustomerPaidEmail(input: SendCustomerPaidEmailInput) {
  try {
    const html = generateOrderEmailHtml(input);

    const result = await resend.emails.send({
      from: "SignalNode Audio <pedidos@signalnodeaudio.com>",
      to: input.to,
      subject: `Pedido Confirmado - ${input.checkoutCode}`,
      html,
    });

    return { ok: true as const, id: result.data?.id };
  } catch (e) {
    console.error("[customer-email] erro ao enviar email", e);
    return { ok: false as const, reason: "error" as const };
  }
}