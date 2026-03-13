import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

type LogErrorInput = {
  source: string;
  message: string;
  stack?: string | null;
  path?: string | null;
  method?: string | null;
  metadata?: Prisma.InputJsonValue | null;
};

function safeTrim(v: unknown) {
  return String(v ?? "").trim();
}

async function notifyOps(input: LogErrorInput) {
  const url = safeTrim(process.env.ERROR_NOTIFY_WEBHOOK_URL);
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "APP_ERROR",
        source: input.source,
        message: input.message,
        path: input.path,
        method: input.method,
        metadata: input.metadata ?? null,
      }),
    });
  } catch {
    // noop
  }
}

export async function logAppError(input: LogErrorInput) {
  try {
    await prisma.auditLog.create({
      data: {
        action: "ERROR_LOGGED",
        entityType: "APP_ERROR",
        metadata: {
          source: safeTrim(input.source) || "unknown",
          message: safeTrim(input.message) || "Erro sem mensagem",
          stack: safeTrim(input.stack),
          path: safeTrim(input.path),
          method: safeTrim(input.method),
          metadata: input.metadata,
        },
      },
    });
  } catch (e) {
    console.error("[app-error] failed to persist", e);
  }

  void notifyOps(input);
}