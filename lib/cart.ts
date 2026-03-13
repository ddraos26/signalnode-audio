"use client";

export type CartItem = {
  variantId: string;
  quantity: number;
  productSlug: string;
  productTitle: string;
  color: string;
  storage: string;
  priceCents: number;
  imageUrl?: string | null;
  stock?: number;
};

const KEY = "signalnode_cart_v1";

function toInt(v: unknown, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.floor(n) : fallback;
}

export function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((it) => ({
        variantId: String(it?.variantId || "").trim(),
        quantity: Math.max(1, toInt(it?.quantity, 1)),
        productSlug: String(it?.productSlug || "").trim(),
        productTitle: String(it?.productTitle || "").trim(),
        color: String(it?.color || "").trim(),
        storage: String(it?.storage || "").trim(),
        priceCents: Math.max(0, toInt(it?.priceCents, 0)),
        imageUrl: it?.imageUrl ? String(it.imageUrl) : null,
        stock: Math.max(0, toInt(it?.stock, 0)),
      }))
      .filter((it) => it.variantId && it.productSlug && it.productTitle);
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart:updated"));
}

export function getCartCount() {
  return loadCart().reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
}

export function addToCart(item: CartItem) {
  const items = loadCart();
  const idx = items.findIndex((x) => x.variantId === item.variantId);
  if (idx >= 0) {
    items[idx].quantity += Math.max(1, item.quantity || 1);
    if (item.stock && items[idx].quantity > item.stock) items[idx].quantity = item.stock;
  } else {
    items.push({
      ...item,
      quantity: Math.max(1, item.quantity || 1),
    });
  }
  saveCart(items);
  return items;
}

export function setCartQty(variantId: string, quantity: number) {
  const items = loadCart();
  const idx = items.findIndex((x) => x.variantId === variantId);
  if (idx < 0) return items;
  const safeQty = Math.max(1, Math.floor(quantity));
  items[idx].quantity = items[idx].stock ? Math.min(safeQty, items[idx].stock as number) : safeQty;
  saveCart(items);
  return items;
}

export function removeFromCart(variantId: string) {
  const items = loadCart().filter((x) => x.variantId !== variantId);
  saveCart(items);
  return items;
}

export function clearCart() {
  saveCart([]);
}