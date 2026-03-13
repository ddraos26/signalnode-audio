export const DEFAULT_OPTION_ONE_LABEL = "Cor";
export const DEFAULT_OPTION_TWO_LABEL = "Armazenamento";
export const DEFAULT_VARIANT_OPTION_VALUE = "Padrão";

const PLACEHOLDER_VALUES = new Set([
  "",
  "-",
  "na",
  "n/a",
  "none",
  "default",
  "padrao",
  "padrão",
  "unico",
  "único",
  "unica",
  "única",
  "padrao unico",
  "padrão único",
]);

function normalizeForCompare(input: unknown) {
  return String(input ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function normalizeOptionLabel(input: unknown, fallback: string) {
  const label = String(input ?? "").trim();
  if (!label) return fallback;
  return label.slice(0, 40);
}

export function normalizeVariantOptionValue(
  input: unknown,
  fallback = DEFAULT_VARIANT_OPTION_VALUE
) {
  const value = String(input ?? "").trim();
  if (!value) return fallback;
  return value.slice(0, 80);
}

export function isVariantOptionPlaceholder(input: unknown) {
  return PLACEHOLDER_VALUES.has(normalizeForCompare(input));
}

export function getVariantDisplayValue(input: unknown) {
  const value = String(input ?? "").trim();
  if (!value || isVariantOptionPlaceholder(value)) return "";
  return value;
}

export function formatVariantDisplay(
  optionOne: unknown,
  optionTwo: unknown,
  fallback = DEFAULT_VARIANT_OPTION_VALUE
) {
  const parts = [getVariantDisplayValue(optionOne), getVariantDisplayValue(optionTwo)].filter(Boolean);
  if (!parts.length) return fallback;
  return parts.join(" • ");
}