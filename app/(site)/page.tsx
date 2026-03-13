import Link from "next/link";

const BRAND = "#000000";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ cat?: string }> | { cat?: string };
}) {
  const sp = await Promise.resolve(searchParams ?? {});
  const activeCat = (sp as any)?.cat;

  // Placeholder para categorias e produtos
  const categories = ["Microfones", "Amplificadores", "Caixas de Som"];
  const highlights = [
    { id: "1", title: "Microfone Profissional X1", brand: "SignalNode", category: "Microfones", variants: [{ priceCents: 150000, imageUrl: "/logo.jpeg" }] },
    { id: "2", title: "Amplificador 100W", brand: "SignalNode", category: "Amplificadores", variants: [{ priceCents: 200000, imageUrl: "/logo.jpeg" }] },
    { id: "3", title: "Caixa de Som 200W", brand: "SignalNode", category: "Caixas de Som", variants: [{ priceCents: 80000, imageUrl: "/logo.jpeg" }] },
  ];
  const bestSellers = highlights.slice(0, 3);

  return (
    <main className="relative overflow-hidden bg-[#f6fafb] text-black">
      <div
        className="pointer-events-none absolute -left-28 -top-20 h-72 w-72 rounded-full blur-3xl"
        style={{ background: `${BRAND}3A` }}
      />
      <div className="pointer-events-none absolute right-[-8rem] top-[28rem] h-80 w-80 rounded-full bg-black/5 blur-3xl" />

      <section className="mx-auto max-w-6xl px-4 pt-10 md:pt-14">
        <div
          className="ci-reveal relative overflow-hidden rounded-[32px] border border-white/10 px-6 py-8 text-white shadow-[0_40px_90px_-45px_rgba(0,0,0,.8)] md:px-10 md:py-10"
          style={{
            background:
              "radial-gradient(1400px 450px at -8% -15%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0) 48%), radial-gradient(900px 420px at 100% 100%, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 45%), linear-gradient(135deg, #000000 0%, #333333 44%, #666666 100%)",
          }}
        >
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div className="ci-reveal ci-delay-1">
              <p className="text-[11px] uppercase tracking-[0.30em] text-white/70">
                SIGNALNODE AUDIO • SISTEMAS PROFISSIONAIS
              </p>

              <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-6xl">
                Loja SignalNode Audio
              </h1>

              <p className="mt-4 max-w-2xl text-base text-white/75 md:text-lg">
                Microfones, amplificadores e caixas de som com atendimento especializado, checkout seguro e entrega profissional.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#destaques"
                  className="ci-cta inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:translate-y-[-1px] hover:bg-white/90"
                >
                  Explorar produtos
                </a>

                <a
                  href="#como-comprar"
                  className="ci-cta inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
                >
                  Como funciona
                </a>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { t: "Atendimento", v: "Especializado" },
                { t: "Envios", v: "Brasil" },
                { t: "Qualidade", v: "Profissional" },
                { t: "Pagamento", v: "Infinity Pay" },
              ].map((x, idx) => (
                <div
                  key={x.t}
                  className={`ci-card-hover ci-reveal rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur ${
                    idx === 0
                      ? "ci-delay-1"
                      : idx === 1
                      ? "ci-delay-2"
                      : idx === 2
                      ? "ci-delay-3"
                      : "ci-delay-4"
                  }`}
                >
                  <div className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                    {x.t}
                  </div>
                  <div className="mt-1 text-lg font-semibold">{x.v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="destaques" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-3xl font-bold">Destaques</h2>
          <div className="flex gap-2">
            {categories.map((cat) => (
              <Link
                key={cat}
                href={`/?cat=${encodeURIComponent(cat)}`}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  activeCat === cat
                    ? "border-black bg-black text-white"
                    : "border-black/20 text-black/70 hover:bg-black/5"
                }`}
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
          {highlights.map((p) => (
            <div key={p.id} className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm hover:shadow-md">
              <Link href={`/produto/${p.id}`}>
                <div className="relative aspect-square overflow-hidden rounded-2xl border border-black/10">
                  <img src={p.variants[0]?.imageUrl || "/logo.jpeg"} alt={p.title} className="h-full w-full object-cover" />
                </div>
              </Link>
              <div className="mt-3">
                <h3 className="font-semibold text-black">{p.title}</h3>
                <p className="text-sm text-black/60">{p.brand}</p>
                <p className="text-lg font-bold text-black">R$ {(p.variants[0]?.priceCents / 100).toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="como-comprar" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-3xl font-bold">Como comprar</h2>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="text-center">
            <div className="text-4xl mb-4">🛒</div>
            <h3 className="font-semibold">Escolha seu Produto</h3>
            <p>Selecione os equipamentos de áudio profissional que você precisa.</p>
          </div>
          <div className="text-center">
            <div className="text-4xl mb-4">💳</div>
            <h3 className="font-semibold">Pagamento Seguro</h3>
            <p>Pague com Infinity Pay de forma segura e rápida.</p>
          </div>
          <div className="text-center">
            <div className="text-4xl mb-4">🚚</div>
            <h3 className="font-semibold">Entrega Rápida</h3>
            <p>Receba seus produtos em casa com frete otimizado.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
