"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Instagram, Menu, ShoppingCart, UserRound, X } from "lucide-react";

export default function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const href = (id: string) => (isHome ? `#${id}` : `/#${id}`);

  useEffect(() => {
    // Placeholder para carrinho
    setCartCount(0);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="inline-flex items-center">
          <Image
            src="/logo.jpeg"
            alt="SignalNode Audio Professional Audio Systems"
            width={220}
            height={55}
            className="h-7 w-auto object-contain sm:h-8 md:h-9"
            priority
          />
        </Link>

        <nav className="hidden gap-5 text-[13px] text-black/80 md:flex">
          <Link className="hover:text-black" href="/">Início</Link>
          <a className="hover:text-black" href={href("destaques")}>Destaques</a>
          <a className="hover:text-black" href={href("como-comprar")}>Como comprar</a>
          <Link className="hover:text-black" href="/termos-de-uso">Termos</Link>
          <Link className="hover:text-black" href="/politica-de-privacidade">Privacidade</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/carrinho"
            className="relative hidden rounded-full border border-black/15 px-3 py-1 text-[13px] text-black/80 hover:bg-black/5 md:inline-flex"
          >
            Carrinho
            {cartCount > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>
          <Link
            href="/minha-conta"
            className="hidden rounded-full border border-black/15 px-3 py-1 text-[13px] text-black/80 hover:bg-black/5 md:inline-flex"
          >
            Minha conta
          </Link>
          <a
            href="https://instagram.com/signalnodeaudio"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Instagram SignalNode Audio"
            title="@signalnodeaudio"
            className="inline-flex items-center gap-1 rounded-full border border-black/15 px-2.5 py-1 text-[13px] text-black/80 hover:bg-black/5"
          >
            <Instagram className="h-4 w-4" />
            <span className="hidden md:inline">@signalnodeaudio</span>
          </a>

          <Link
            href="/carrinho"
            aria-label="Carrinho"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 text-black/80 hover:bg-black/5 md:hidden"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-black text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            aria-label="Abrir menu"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 text-black/80 hover:bg-black/5 md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-black/35"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute right-0 top-0 h-full w-[86vw] max-w-[360px] border-l border-black/10 bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-sm font-black tracking-wide text-black/80">Menu</div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 text-black/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="grid gap-2 text-sm font-semibold text-black/80">
              <Link className="rounded-xl border border-black/10 px-3 py-2" href="/" onClick={() => setMobileOpen(false)}>
                Início
              </Link>
              <a className="rounded-xl border border-black/10 px-3 py-2" href={href("destaques")} onClick={() => setMobileOpen(false)}>
                Destaques
              </a>
              <a className="rounded-xl border border-black/10 px-3 py-2" href={href("como-comprar")} onClick={() => setMobileOpen(false)}>
                Como comprar
              </a>
              <Link className="rounded-xl border border-black/10 px-3 py-2" href="/minha-conta" onClick={() => setMobileOpen(false)}>
                <span className="inline-flex items-center gap-2">
                  <UserRound className="h-4 w-4" />
                  Minha conta
                </span>
              </Link>
              <Link className="rounded-xl border border-black/10 px-3 py-2" href="/termos-de-uso" onClick={() => setMobileOpen(false)}>
                Termos
              </Link>
              <Link className="rounded-xl border border-black/10 px-3 py-2" href="/politica-de-privacidade" onClick={() => setMobileOpen(false)}>
                Privacidade
              </Link>
              <a
                href="https://instagram.com/signalnodeaudio"
                target="_blank"
                rel="noreferrer noopener"
                className="rounded-xl border border-black/10 px-3 py-2"
              >
                <span className="inline-flex items-center gap-2">
                  <Instagram className="h-4 w-4" />
                  @signalnodeaudio
                </span>
              </a>
            </nav>
          </div>
        </div>
      ) : null}
    </header>
  );
}