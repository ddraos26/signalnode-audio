"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircleMore, ShieldCheck } from "lucide-react";
import { clearCart, loadCart, removeFromCart, setCartQty, type CartItem } from "@/lib/cart";
import { isValidCep, isValidCpf, onlyDigits } from "@/lib/validators";
import type { ShippingOption } from "@/lib/shipping";
import { formatVariantDisplay } from "@/lib/variant-options";

function brlFromCents(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((cents || 0) / 100);
}

function formatCpfInput(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

function formatCepInput(v: string) {
  const d = onlyDigits(v).slice(0, 8);
  return d.replace(/^(\d{5})(\d)/, "$1-$2");
}

function formatCartVariantLabel(item: CartItem) {
  return formatVariantDisplay(item.color, item.storage, "Configuração única");
}

function parseMoneyInputToCents(raw: string) {
  const normalized = String(raw || "")
    .replace(/\s+/g, "")
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.]/g, "");
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(0, Math.round(n * 100));
}

function formatCentsInputToBRL(cents: number) {
  const normalized = Math.max(0, Math.floor(Number(cents) || 0));
  const intPart = Math.floor(normalized / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const decPart = String(normalized % 100).padStart(2, "0");
  return `${intPart},${decPart}`;
}

function formatMoneyInputMask(raw: string) {
  const digits = onlyDigits(raw).slice(0, 12);
  if (!digits) return "";
  const cents = Number(digits);
  if (!Number.isFinite(cents)) return "";
  return formatCentsInputToBRL(cents);
}

function getInstallmentFixedAddCents(totalCents: number) {
  const total = Math.max(0, Number(totalCents) || 0);
  if (total <= 10_000) return 2_000;
  if (total <= 30_000) return 3_000;
  if (total <= 60_000) return 5_000;
  if (total <= 100_000) return 6_000;
  if (total <= 300_000) return 7_000;
  if (total <= 600_000) return 10_000;
  if (total <= 1_000_000) return 15_000;
  if (total <= 1_500_000) return 17_000;
  return 20_000;
}

export default function CartClient() {
  const pixKey = String(process.env.NEXT_PUBLIC_PIX_KEY || "").trim();
  const whatsappNumber = String(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "5511916745044").replace(/\D+/g, "");
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cepLoading, setCepLoading] = useState(false);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [shippingId, setShippingId] = useState("pickup_store");
  const [shippingWarning, setShippingWarning] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponApplied, setCouponApplied] = useState<{
    code: string;
    discountCents: number;
    message: string;
  } | null>(null);
  const [couponFromUrl, setCouponFromUrl] = useState("");
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitFirstAmount, setSplitFirstAmount] = useState("");
  const [splitMode, setSplitMode] = useState<"INFINITY_SPLIT" | "MANUAL_PIX_ENTRY">("INFINITY_SPLIT");
  const [manualPixConfirmed, setManualPixConfirmed] = useState(false);
  const [entryAmount, setEntryAmount] = useState("");

  const [cName, setCName] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cCpf, setCCpf] = useState("");
  const [cBirthDate, setCBirthDate] = useState("");
  const [cZipCode, setCZipCode] = useState("");
  const [cStreet, setCStreet] = useState("");
  const [cNumber, setCNumber] = useState("");
  const [cComplement, setCComplement] = useState("");
  const [cDistrict, setCDistrict] = useState("");
  const [cCity, setCCity] = useState("");
  const [cState, setCState] = useState("");
  const [showAddressDetails, setShowAddressDetails] = useState(false);
  const [lastZipLookup, setLastZipLookup] = useState("");
  const lastAbandonPayloadRef = useRef("");
  const lastAbandonSentAtRef = useRef(0);

  useEffect(() => {
    const sync = () => setItems(loadCart());
    sync();
    window.addEventListener("cart:updated", sync);
    return () => window.removeEventListener("cart:updated", sync);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const usp = new URLSearchParams(window.location.search);
    const code = String(usp.get("cupom") || usp.get("coupon") || "")
      .trim()
      .toUpperCase();
    if (!code) return;
    setCouponFromUrl(code);
    setCouponCode(code);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((acc, it) => acc + it.priceCents * it.quantity, 0),
    [items]
  );
  const zipDigits = useMemo(() => onlyDigits(cZipCode), [cZipCode]);
  const selectedShipping = useMemo(
    () => shippingOptions.find((s) => s.id === shippingId) || null,
    [shippingOptions, shippingId]
  );
  const isPickupSelected = selectedShipping?.id === "pickup_store";
  const discountCents = couponApplied?.discountCents || 0;
  const total = Math.max(
    0,
    subtotal + (selectedShipping?.costCents || 0) - discountCents
  );
  const splitFirstCents = useMemo(() => {
    if (!splitEnabled) return 0;
    const normalized = splitFirstAmount.replace(",", ".").trim();
    const raw = normalized ? Math.round(Number(normalized) * 100) : 0;
    if (!Number.isFinite(raw) || raw <= 0) return Math.floor(total / 2);
    return raw;
  }, [splitEnabled, splitFirstAmount, total]);
  const splitSecondCents = useMemo(
    () => (splitEnabled ? Math.max(0, total - splitFirstCents) : 0),
    [splitEnabled, splitFirstCents, total]
  );
  const entryAmountCents = useMemo(() => parseMoneyInputToCents(entryAmount), [entryAmount]);
  const financedNetCents = useMemo(
    () => Math.max(0, total - Math.min(total, entryAmountCents)),
    [entryAmountCents, total]
  );
  const installmentFixedAddCents = useMemo(
    () => (financedNetCents > 0 ? getInstallmentFixedAddCents(total) : 0),
    [financedNetCents, total]
  );
  const financedWithFixedAddCents = useMemo(
    () => financedNetCents + installmentFixedAddCents,
    [financedNetCents, installmentFixedAddCents]
  );
  const installmentsRates = useMemo(
    () => [
      { times: 1, feePct: 2.89 },
      { times: 2, feePct: 4.0 },
      { times: 3, feePct: 4.86 },
      { times: 4, feePct: 5.75 },
      { times: 5, feePct: 6.3 },
      { times: 6, feePct: 6.9 },
      { times: 7, feePct: 7.8 },
      { times: 8, feePct: 8.8 },
      { times: 9, feePct: 9.8 },
      { times: 10, feePct: 10.8 },
      { times: 11, feePct: 11.0 },
      { times: 12, feePct: 11.5 },
    ],
    []
  );
  const installmentsPreview = useMemo(
    () =>
      installmentsRates.map((row) => {
        const totalWithFee = Math.round(financedWithFixedAddCents * (1 + row.feePct / 100));
        const perInstallment = row.times > 0 ? Math.round(totalWithFee / row.times) : totalWithFee;
        return {
          ...row,
          totalWithFee,
          perInstallment,
        };
      }),
    [financedWithFixedAddCents, installmentsRates]
  );
  const whatsappSimHref = useMemo(() => {
    const msg =
      `Olá! Quero fechar pela maquininha física.\n` +
      `Total do carrinho: ${brlFromCents(total)}\n` +
      `Entrada: ${brlFromCents(entryAmountCents)}\n` +
      `Restante: ${brlFromCents(financedNetCents)}\n` +
      `Região: São Paulo Capital / Paraty-RJ`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }, [entryAmountCents, financedNetCents, total, whatsappNumber]);

  useEffect(() => {
    if (zipDigits.length === 8) {
      void loadShippingOptions(zipDigits);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, zipDigits]);

  async function loadShippingOptions(zipCodeDigits: string) {
    if (!zipCodeDigits || zipCodeDigits.length !== 8) return;
    setShippingLoading(true);
    try {
      const res = await fetch("/api/shipping/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zipCode: zipCodeDigits, subtotalCents: subtotal }),
      });
      const json = await res.json().catch(() => null);
      const opts = Array.isArray(json?.options) ? (json.options as ShippingOption[]) : [];
      const warning = String(json?.meta?.melhorEnvio?.warning || "").trim();
      setShippingOptions(opts);
      setShippingWarning(warning);
      if (opts.length && !opts.find((o) => o.id === shippingId)) {
        setShippingId(opts[0].id);
      }
    } finally {
      setShippingLoading(false);
    }
  }

  async function fillAddressFromCep(zipInput?: string) {
    const zipCode = onlyDigits(zipInput ?? cZipCode);
    if (!isValidCep(zipCode)) return;

    const isNewCep = zipCode !== lastZipLookup;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${zipCode}/json/`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!data || data.erro) return;

      if (isNewCep || !cStreet.trim()) setCStreet(data.logradouro || "");
      if (isNewCep || !cDistrict.trim()) setCDistrict(data.bairro || "");
      if (isNewCep || !cCity.trim()) setCCity(data.localidade || "");
      if (isNewCep || !cState.trim()) setCState((data.uf || "").toUpperCase());
      setLastZipLookup(zipCode);
      await loadShippingOptions(zipCode);
    } finally {
      setCepLoading(false);
    }
  }

  useEffect(() => {
    if (!isValidCep(zipDigits) || zipDigits === lastZipLookup) return;
    const timer = setTimeout(() => {
      void fillAddressFromCep(zipDigits);
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zipDigits, lastZipLookup]);

  useEffect(() => {
    if (!couponApplied?.code) return;
    void validateCoupon(couponApplied.code, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  useEffect(() => {
    if (!couponFromUrl) return;
    void validateCoupon(couponFromUrl, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couponFromUrl, subtotal, items.length]);

  useEffect(() => {
    if (!items.length) return;
    const phoneDigits = onlyDigits(cPhone);
    const emailNorm = cEmail.trim().toLowerCase();
    const hasIdentity = phoneDigits.length >= 10 || emailNorm.length >= 6;
    if (!hasIdentity) return;

    const payload = {
      source: "cart",
      customerName: cName,
      customerPhone: cPhone,
      customerEmail: cEmail,
      customerCpf: cCpf,
      zipCode: cZipCode,
      items: items.map((it) => ({
        variantId: it.variantId,
        quantity: it.quantity,
        unitPriceCents: it.priceCents,
        productTitle: it.productTitle,
        color: it.color,
        storage: it.storage,
        imageUrl: it.imageUrl || null,
      })),
      couponCode: couponApplied?.code || couponCode,
      subtotalCents: subtotal,
      shippingMethod: selectedShipping?.id || null,
      shippingLabel: selectedShipping?.label || null,
      shippingCostCents: selectedShipping?.costCents || 0,
      discountCents,
      totalCents: total,
    };

    const payloadKey = JSON.stringify(payload);
    const now = Date.now();
    const isSamePayload = payloadKey === lastAbandonPayloadRef.current;
    const throttled = now - lastAbandonSentAtRef.current < 20_000;
    const justSent = now - lastAbandonSentAtRef.current < 45_000;
    if (throttled) return;
    if (isSamePayload && justSent) return;

    const timer = setTimeout(() => {
      void fetch("/api/cart/abandon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadKey,
      }).then((res) => {
        if (!res.ok) return;
        lastAbandonPayloadRef.current = payloadKey;
        lastAbandonSentAtRef.current = Date.now();
      });
    }, 4500);

    return () => clearTimeout(timer);
  }, [
    cCpf,
    cEmail,
    cName,
    cPhone,
    cZipCode,
    couponApplied?.code,
    couponCode,
    discountCents,
    items,
    selectedShipping?.costCents,
    selectedShipping?.id,
    selectedShipping?.label,
    subtotal,
    total,
  ]);

  async function validateCoupon(codeInput: string, silent = false) {
    const code = String(codeInput || "").trim().toUpperCase();
    if (!code) {
      setCouponApplied(null);
      if (!silent) setError("Informe um cupom.");
      return;
    }

    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          subtotalCents: subtotal,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.valid) {
        setCouponApplied(null);
        if (!silent) setError(json?.message || "Cupom inválido.");
        return;
      }

      const applied = {
        code: String(json.code || code),
        discountCents: Math.max(0, Number(json.discountCents || 0)),
        message: String(json.message || "Cupom aplicado."),
      };
      setCouponApplied(applied);
      setCouponCode(applied.code);
      if (!silent) setError("");
    } finally {
      setCouponLoading(false);
    }
  }

  async function checkoutCart() {
    setError("");
    if (!items.length) return setError("Seu carrinho está vazio.");

    const name = cName.trim();
    const phone = onlyDigits(cPhone);
    const email = cEmail.trim();
    const cpf = onlyDigits(cCpf);
    const birthDate = cBirthDate.trim();
    const zipCode = onlyDigits(cZipCode);
    const street = cStreet.trim();
    const number = cNumber.trim();
    const complement = cComplement.trim();
    const district = cDistrict.trim();
    const city = cCity.trim();
    const state = cState.trim().toUpperCase();

    if (!name) return setError("Informe seu nome.");
    if (!phone || phone.length < 10) return setError("Informe WhatsApp válido com DDD.");
    if (!cpf || !isValidCpf(cpf)) return setError("CPF inválido.");
    if (!birthDate) return setError("Informe a data de nascimento.");
    if (!zipCode || !isValidCep(zipCode)) return setError("Informe um CEP válido.");
    if (!selectedShipping) return setError("Selecione uma forma de envio.");
    if (splitEnabled && (splitFirstCents < 100 || splitSecondCents < 100)) {
      return setError("No pagamento em 2 partes, cada parcela precisa ser no mínimo R$ 1,00.");
    }
    if (splitEnabled && splitMode === "MANUAL_PIX_ENTRY" && !manualPixConfirmed) {
      return setError("Confirme que você realizou a entrada no PIX para continuar.");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((it) => ({
            variantId: it.variantId,
            quantity: it.quantity,
          })),
          customerName: name,
          customerPhone: phone,
          customerEmail: email || null,
          customerCpf: cpf,
          customerBirthDate: birthDate,
          customerZipCode: zipCode,
          customerStreet: street,
          customerNumber: number,
          customerComplement: complement || null,
          customerDistrict: district,
          customerCity: city,
          customerState: state,
          couponCode: couponApplied?.code || null,
          shipping: {
            id: selectedShipping.id,
            label: selectedShipping.label,
            costCents: selectedShipping.costCents,
            pickupSchedule: null,
          },
          splitPayment: splitEnabled
            ? {
                enabled: true,
                firstAmountCents: splitFirstCents,
                mode: splitMode,
                manualPixConfirmed,
              }
            : {
                enabled: false,
              },
        }),
      });

      const json = await res.json().catch(() => null);
      const paymentUrl = String(
        json?.paymentUrl ||
          json?.checkout?.paymentUrl ||
          json?.payment_url ||
          json?.url ||
          json?.link ||
          ""
      ).trim();

      if (!res.ok || !paymentUrl) {
        setError(json?.error || "Não foi possível gerar o checkout.");
        return;
      }

      clearCart();
      window.location.href = paymentUrl;
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-black tracking-tight">Carrinho</h1>
        <Link href="/" className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold hover:bg-black/[0.03]">
          Continuar comprando
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-bold uppercase tracking-wide text-black/60">Itens selecionados</div>
            <div className="text-sm font-semibold text-black/70">{items.length} item(ns)</div>
          </div>

          <div className="space-y-3">
            {items.length ? (
              items.map((it) => (
                <article key={it.variantId} className="rounded-2xl border border-black/10 bg-black/[0.02] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {it.imageUrl ? (
                        <img
                          src={it.imageUrl}
                          alt={it.productTitle}
                          className="h-14 w-14 shrink-0 rounded-xl border border-black/10 bg-white object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-black/10 bg-white text-[10px] font-bold uppercase tracking-wide text-black/45">
                          sem foto
                        </div>
                      )}
                      <div>
                      <div className="font-bold text-black/85">{it.productTitle}</div>
                      <div className="mt-1 text-sm text-black/60">
                        {formatCartVariantLabel(it)}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-black/75">{brlFromCents(it.priceCents)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) => setItems(setCartQty(it.variantId, Number(e.target.value)))}
                        className="h-9 w-20 rounded-xl border border-black/10 bg-white px-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setItems(removeFromCart(it.variantId))}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-black/55">
                Seu carrinho está vazio.
              </div>
            )}
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-black/10 bg-black p-3 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/70">Simulador Premium</div>
                <div className="mt-1 text-base font-black leading-tight">Parcelamento da maquininha no carrinho</div>
              </div>
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white/90">
                Somente simulação
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-white/70">Valor para simular</span>
                <input
                  type="text"
                  value={brlFromCents(total)}
                  readOnly
                  disabled
                  className="h-10 rounded-xl border border-white/25 bg-white/80 px-3 text-sm font-semibold text-black opacity-90 cursor-not-allowed"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-white/70">Valor de entrada</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(formatMoneyInputMask(e.target.value))}
                  placeholder="0,00"
                  className="h-10 rounded-xl border border-white/25 bg-white/95 px-3 text-sm font-semibold text-black"
                />
              </label>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-white/20 bg-white/10 p-2.5">
                <div className="uppercase tracking-wide text-white/80">Entrada</div>
                <div className="mt-1 text-sm font-extrabold text-white">{brlFromCents(entryAmountCents)}</div>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/10 p-2.5">
                <div className="uppercase tracking-wide text-white/80">Restante</div>
                <div className="mt-1 text-sm font-extrabold text-white">{brlFromCents(financedNetCents)}</div>
              </div>
            </div>

            <div className="mt-3 max-h-52 overflow-auto rounded-xl border border-white/20 bg-white/95">
              <table className="w-full text-xs text-black">
                <thead className="sticky top-0 bg-black text-white text-[10px] uppercase tracking-wide">
                  <tr>
                    <th className="px-2 py-2 text-left">Parcela</th>
                    <th className="px-2 py-2 text-left">Valor da parcela</th>
                  </tr>
                </thead>
                <tbody>
                  {installmentsPreview.map((row) => (
                    <tr key={row.times} className="border-t border-black/20">
                      <td className="px-2 py-2 font-bold">{row.times}x</td>
                      <td className="px-2 py-2 font-semibold">{brlFromCents(row.perInstallment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="relative mt-3 overflow-hidden rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center shadow-sm backdrop-blur-sm">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,.18),transparent_45%)]" />
              <div className="relative inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                Aviso importante
              </div>
              <p className="relative mt-2 text-sm font-semibold leading-relaxed text-white">
                Esse parcelamento e exclusivo para pagamento na maquina fisica
              </p>
              <p className="relative mt-1 text-xs font-medium text-white/80">
                Somente Sao Paulo Capital e Paraty/RJ
              </p>
            </div>

            <a
              href={whatsappSimHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-white/20"
            >
              <MessageCircleMore className="h-4 w-4" />
              Finalizar nessa modalidade via WhatsApp
            </a>
          </div>
        </section>

        <aside className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
          <div className="text-sm font-bold uppercase tracking-wide text-black/60">Resumo</div>
          <div className="mt-3 text-3xl font-black tracking-tight text-black/85">{brlFromCents(total)}</div>
          <div className="mt-1 text-xs text-black/55">
            Produtos {brlFromCents(subtotal)} + Envio {brlFromCents(selectedShipping?.costCents || 0)}
            {discountCents > 0 ? ` - Desconto ${brlFromCents(discountCents)}` : ""}
          </div>
          <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-sm">
            <label className="flex items-center gap-2 text-black/80">
              <input
                type="checkbox"
                checked={splitEnabled}
                onChange={(e) => {
                  const on = e.target.checked;
                  setSplitEnabled(on);
                  if (!on) {
                    setManualPixConfirmed(false);
                    setSplitMode("INFINITY_SPLIT");
                  }
                }}
              />
              <span className="font-semibold">Pagar em 2 etapas (2 cartões ou Pix + cartão)</span>
            </label>
            {splitEnabled ? (
              <div className="mt-3 grid gap-2">
                <div className="grid gap-2 rounded-xl border border-black/10 bg-white p-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 hover:bg-black/[0.03]">
                    <input
                      type="radio"
                      name="split_mode_cart"
                      checked={splitMode === "INFINITY_SPLIT"}
                      onChange={() => {
                        setSplitMode("INFINITY_SPLIT");
                        setManualPixConfirmed(false);
                      }}
                    />
                    <span className="text-xs font-semibold text-black/80">2 links Infinity (Pix/cartão em ambas)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 hover:bg-black/[0.03]">
                    <input
                      type="radio"
                      name="split_mode_cart"
                      checked={splitMode === "MANUAL_PIX_ENTRY"}
                      onChange={() => setSplitMode("MANUAL_PIX_ENTRY")}
                    />
                    <span className="text-xs font-semibold text-black/80">Entrada no PIX manual + restante Infinity</span>
                  </label>
                </div>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={splitFirstAmount}
                  onChange={(e) => setSplitFirstAmount(e.target.value)}
                  placeholder="Valor da 1ª etapa (R$). Se vazio, divide meio a meio."
                  className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm"
                />
                <div className="text-xs text-black/65">
                  1ª etapa: <b>{brlFromCents(splitFirstCents)}</b> • 2ª etapa: <b>{brlFromCents(splitSecondCents)}</b>
                </div>
                {splitMode === "MANUAL_PIX_ENTRY" ? (
                  <div className="rounded-xl border border-emerald-300/70 bg-[linear-gradient(135deg,#ecfdf5,#dcfce7)] p-3">
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-emerald-800">Entrada PIX</div>
                    <div className="mt-1 text-sm text-emerald-900">
                      Pague <b>{brlFromCents(splitFirstCents)}</b> na chave abaixo e depois continue para o cartão na Infinity.
                    </div>
                    <div className="mt-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-800 break-all">
                      {pixKey || "Configure NEXT_PUBLIC_PIX_KEY no .env para exibir a chave PIX aqui."}
                    </div>
                    <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-900">
                      <input
                        type="checkbox"
                        checked={manualPixConfirmed}
                        onChange={(e) => setManualPixConfirmed(e.target.checked)}
                      />
                      Já realizei o PIX de entrada e quero gerar o restante na Infinity
                    </label>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="mt-5 grid gap-3">
            <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nome" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
            <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="WhatsApp com DDD" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
            <input value={cEmail} onChange={(e) => setCEmail(e.target.value)} placeholder="E-mail (opcional)" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Cupom de desconto"
                className="h-11 rounded-xl border border-black/10 px-3 text-sm uppercase"
              />
              <button
                type="button"
                onClick={() => void validateCoupon(couponCode)}
                disabled={couponLoading}
                className="rounded-xl border border-black/10 px-3 text-xs font-bold text-black/75 hover:bg-black/[0.03] disabled:opacity-60"
              >
                {couponLoading ? "Validando..." : "Aplicar"}
              </button>
            </div>
            {couponApplied ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {couponApplied.message} ({couponApplied.code}) • desconto {brlFromCents(couponApplied.discountCents)}
              </div>
            ) : null}
            <div className="grid gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wide text-black/60">CPF</label>
              <input value={cCpf} onChange={(e) => setCCpf(formatCpfInput(e.target.value))} placeholder="CPF" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
            </div>
            <div className="grid gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wide text-black/60">Data de nascimento</label>
              <input
                value={cBirthDate}
                onChange={(e) => setCBirthDate(e.target.value)}
                type="date"
                className="h-11 rounded-xl border border-black/10 px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={cZipCode}
                onChange={(e) => {
                  const formatted = formatCepInput(e.target.value);
                  const prev = onlyDigits(cZipCode);
                  const next = onlyDigits(formatted);
                  setCZipCode(formatted);
                  if (prev !== next) {
                    setShippingWarning("");
                    setLastZipLookup("");
                    setCStreet("");
                    setCDistrict("");
                    setCCity("");
                    setCState("");
                    setShippingOptions([]);
                    setShippingId("pickup_store");
                  }
                }}
                onBlur={() => void fillAddressFromCep()}
                placeholder="CEP"
                className="h-11 rounded-xl border border-black/10 px-3 text-sm"
              />
            </div>
            {cepLoading ? <div className="text-xs text-black/55">Buscando endereço...</div> : null}
            {shippingLoading ? <div className="text-xs text-black/55">Calculando envio...</div> : null}
            {shippingOptions.length ? (
              <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-black/55">Forma de entrega</div>
                <div className="space-y-2">
                  {shippingOptions.map((s) => (
                    <label key={s.id} className="flex cursor-pointer items-start gap-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingId === s.id}
                        onChange={() => setShippingId(s.id)}
                        className="mt-1"
                      />
                      <span className="flex-1">
                        <b>{s.label}</b> • {brlFromCents(s.costCents)} • {s.eta}
                        {s.detail ? <span className="block text-xs text-black/55">{s.detail}</span> : null}
                      </span>
                    </label>
                  ))}
                </div>
                {shippingWarning ? (
                  <div className="mt-2 text-xs text-amber-700">{shippingWarning}</div>
                ) : null}
              </div>
            ) : null}

            <div className="rounded-xl border border-black/10 bg-black/[0.02] px-3 py-2 text-xs text-black/65">
              {isPickupSelected
                ? "Retirada na loja: endereço completo não é obrigatório nesta etapa."
                : "Para agilizar, você pode pagar agora e completar o endereço completo em Minha Conta depois do pagamento."}
            </div>

            <button
              type="button"
              onClick={() => setShowAddressDetails((prev) => !prev)}
              className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-black/70 hover:bg-black/[0.03]"
            >
              {showAddressDetails ? "Ocultar endereço completo (opcional)" : "Completar endereço agora (opcional)"}
            </button>

            {showAddressDetails ? (
              <>
                <input value={cState} onChange={(e) => setCState(e.target.value)} placeholder="UF" maxLength={2} className="h-11 rounded-xl border border-black/10 px-3 text-sm uppercase" />
                <input value={cStreet} onChange={(e) => setCStreet(e.target.value)} placeholder="Rua" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={cNumber} onChange={(e) => setCNumber(e.target.value)} placeholder="Número" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
                  <input value={cComplement} onChange={(e) => setCComplement(e.target.value)} placeholder="Complemento" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
                </div>
                <input value={cDistrict} onChange={(e) => setCDistrict(e.target.value)} placeholder="Bairro" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
                <input value={cCity} onChange={(e) => setCCity(e.target.value)} placeholder="Cidade" className="h-11 rounded-xl border border-black/10 px-3 text-sm" />
              </>
            ) : null}

            <div className="rounded-xl border border-black/10 bg-black/[0.02] px-3 py-2 text-xs text-black/65">
              Você não precisa preencher tudo agora. Se faltar endereço, o pedido fica em espera até completar.
            </div>

            {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div> : null}

            <button
              type="button"
              onClick={checkoutCart}
              disabled={loading || !items.length}
              className="h-11 rounded-xl bg-black text-sm font-bold text-white disabled:opacity-60"
            >
              {loading ? "Gerando checkout..." : "Pagar todos os itens"}
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}