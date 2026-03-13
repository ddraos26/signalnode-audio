import { prisma } from "@/lib/prisma";

export type ShippingDeadline = {
  days: number;
  hours: number;
  minutes: number;
};

export type TransportType = "express" | "standard" | "economy";

export function inferTransportType(orderId: string): TransportType {
  // Lógica simplificada baseada no ID do pedido ou outras regras
  // Em produção, isso pode vir de configurações ou regras de negócio
  if (orderId.includes("express")) return "express";
  if (orderId.includes("economy")) return "economy";
  return "standard";
}

export function calculateShippingDeadline(
  transportType: TransportType,
  createdAt: Date
): ShippingDeadline {
  const now = new Date();
  const elapsedMs = now.getTime() - createdAt.getTime();

  let totalMinutes: number;
  switch (transportType) {
    case "express":
      totalMinutes = 2 * 24 * 60; // 2 dias
      break;
    case "standard":
      totalMinutes = 5 * 24 * 60; // 5 dias
      break;
    case "economy":
      totalMinutes = 10 * 24 * 60; // 10 dias
      break;
    default:
      totalMinutes = 5 * 24 * 60; // padrão 5 dias
  }

  const remainingMinutes = Math.max(0, totalMinutes - elapsedMs / (1000 * 60));
  const days = Math.floor(remainingMinutes / (24 * 60));
  const hours = Math.floor((remainingMinutes % (24 * 60)) / 60);
  const minutes = Math.floor(remainingMinutes % 60);

  return { days, hours, minutes };
}

export function estimateShippingDeadlineAt(
  transportType: TransportType,
  createdAt: Date
): ShippingDeadline {
  return calculateShippingDeadline(transportType, createdAt);
}

export function inferShippingTransportTypeByMethod(orderId: string): TransportType {
  return inferTransportType(orderId);
}