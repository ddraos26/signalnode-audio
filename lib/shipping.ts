export type ShippingOption = {
  id: string;
  label: string;
  costCents: number;
  eta: string;
  detail?: string;
  source: "rule" | "melhor_envio";
};

export const STORE_PICKUP_ADDRESS = "Praça Jacomo Zanela 20A - Água Branca, São Paulo - SP";
export const STORE_PICKUP_REGION = "Região da Lapa / SP";
export const STORE_PICKUP_SCHEDULE = "A combinar no WhatsApp";

const GRANDE_SP_CITIES = new Set(
  [
    "sao paulo",
    "guarulhos",
    "osasco",
    "barueri",
    "carapicuiba",
    "itabecerica da serra",
    "itapecerica da serra",
    "embu das artes",
    "taboao da serra",
    "santo andre",
    "sao bernardo do campo",
    "sao caetano do sul",
    "maua",
    "diadema",
    "cotia",
    "jandira",
    "itapevi",
    "santana de parnaiba",
    "caieiras",
    "franco da rocha",
    "cajamar",
    "ferraz de vasconcelos",
    "poa",
    "suzano",
    "mogi das cruzes",
  ].map((v) => normalizeText(v))
);

export function normalizeText(v: string) {
  return String(v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}