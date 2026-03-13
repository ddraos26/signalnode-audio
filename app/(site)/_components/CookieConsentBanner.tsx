"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "signalnode_cookie_consent_v1";
const COOKIE_NAME = "signalnode_cookie_consent";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

type ConsentValue = "accepted" | "essential";

function writeConsent(value: ConsentValue) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, value);
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

export default function CookieConsentBanner() {
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState<ConsentValue | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromStorage = localStorage.getItem(STORAGE_KEY);
    if (fromStorage === "accepted" || fromStorage === "essential") {
      setConsent(fromStorage);
    }
    setReady(true);
  }, []);

  function choose(value: ConsentValue) {
    writeConsent(value);
    setConsent(value);
  }

  if (!ready || consent) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="mx-auto max-w-6xl rounded-2xl border border-black/15 bg-white p-4 shadow-[0_20px_50px_rgba(0,0,0,0.18)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="text-sm text-black/70">
            Usamos cookies essenciais para funcionamento da loja e cookies opcionais para melhorar sua experiência.
            Veja detalhes na{" "}
            <Link href="/politica-de-privacidade" className="font-semibold text-[#000000] underline">
              Política de Privacidade
            </Link>
            .
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => choose("essential")}
              className="rounded-full border border-black/15 px-4 py-2 text-xs font-bold text-black/70 hover:bg-black/[0.03]"
            >
              Apenas essenciais
            </button>
            <button
              type="button"
              onClick={() => choose("accepted")}
              className="rounded-full bg-[#000000] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
            >
              Aceitar cookies
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}