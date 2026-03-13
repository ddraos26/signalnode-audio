import { getMessaging } from "firebase-admin/messaging";
import { initializeApp, getApps, cert } from "firebase-admin/app";

type NotifyPushOrderPaidInput = {
  orderId: string;
  checkoutCode: string;
  customerName: string;
  totalCents: number;
};

function getFirebaseApp() {
  if (getApps().length > 0) return getApps()[0];

  const serviceAccount = {
    type: "service_account",
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
    private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
    client_id: process.env.FIREBASE_CLIENT_ID,
    auth_uri: "https://accounts.google.com/o/oauth2/auth",
    token_uri: "https://oauth2.googleapis.com/token",
    auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
    client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL,
  };

  return initializeApp({
    credential: cert(serviceAccount as any),
  });
}

export async function notifyPushOrderPaid(input: NotifyPushOrderPaidInput) {
  try {
    const app = getFirebaseApp();
    const messaging = getMessaging(app);

    const tokens = String(process.env.FIREBASE_ADMIN_TOKENS || "").split(",").filter(Boolean);
    if (tokens.length === 0) return { ok: false as const, reason: "no_tokens" as const };

    const total = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(input.totalCents / 100);

    const message = {
      notification: {
        title: "Novo pedido pago! ✅",
        body: `${input.customerName} - ${total}`,
      },
      data: {
        orderId: input.orderId,
        checkoutCode: input.checkoutCode,
        customerName: input.customerName,
        totalCents: String(input.totalCents),
        click_action: "FLUTTER_NOTIFICATION_CLICK",
      },
      tokens,
    };

    const response = await messaging.sendEach(
      tokens.map(token => ({ ...message, token }))
    );
    const successCount = response.responses.filter((r) => r.success).length;

    return {
      ok: successCount > 0,
      sent: successCount,
      failed: response.responses.length - successCount,
    };
  } catch (e) {
    console.error("[push-notifier] erro ao enviar push", e);
    return { ok: false as const, reason: "error" as const };
  }
}