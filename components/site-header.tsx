import Link from "next/link";
import Image from "next/image";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-black/10 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <Image
              src="/logo.jpeg"
              alt="SignalNode Audio"
              width={40}
              height={40}
              className="rounded-lg"
            />
            <span className="font-bold text-lg">SignalNode Audio</span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="/" className="text-sm font-medium hover:text-black/70">
              Início
            </Link>
            <Link href="/produtos" className="text-sm font-medium hover:text-black/70">
              Produtos
            </Link>
            <Link href="/sobre" className="text-sm font-medium hover:text-black/70">
              Sobre
            </Link>
            <Link href="/contato" className="text-sm font-medium hover:text-black/70">
              Contato
            </Link>
          </nav>

          {/* Cart */}
          <Link
            href="/carrinho"
            className="flex items-center space-x-2 rounded-lg border border-black/10 px-3 py-2 hover:bg-black/5"
          >
            <span className="text-sm font-medium">Carrinho</span>
            <span className="text-xs bg-black text-white px-2 py-1 rounded-full">0</span>
          </Link>
        </div>
      </div>
    </header>
  );
}