export default function Home() {
  return (
    <main className="bg-[#f6fafb] text-black">
      {/* Hero gradient */}
      <section className="mx-auto max-w-6xl px-4 pt-10 md:pt-14">
        <div className="rounded-[32px] border border-white/10 px-6 py-8 text-white"
             style={{
               background: "radial-gradient(1400px 450px at -8% -15%, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 48%), radial-gradient(900px 420px at 100% 100%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 45%)"
             }}>
          <h1 className="text-4xl font-semibold md:text-6xl">Bem-vindo à SignalNode Audio</h1>
          <p className="mt-4 text-lg md:text-xl">Sistemas de Áudio Profissional de Alta Qualidade</p>
        </div>
      </section>

      {/* Destaques */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold mb-6">Produtos em Destaque</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
          {/* Placeholder para produtos */}
          <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm hover:shadow-md">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-black/10 bg-gray-200">
              <img src="/logo.jpeg" alt="Produto" className="h-full w-full object-cover" />
            </div>
            <div className="mt-3">
              <h3 className="font-semibold text-black">Microfone Profissional</h3>
              <p className="text-sm text-black/60">Marca Exemplo</p>
              <p className="text-lg font-bold text-black">R$ 1.500,00</p>
            </div>
          </div>
          {/* Repetir para mais produtos */}
          <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm hover:shadow-md">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-black/10 bg-gray-200">
              <img src="/logo.jpeg" alt="Produto" className="h-full w-full object-cover" />
            </div>
            <div className="mt-3">
              <h3 className="font-semibold text-black">Amplificador de Áudio</h3>
              <p className="text-sm text-black/60">Marca Exemplo</p>
              <p className="text-lg font-bold text-black">R$ 2.000,00</p>
            </div>
          </div>
          <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm hover:shadow-md">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-black/10 bg-gray-200">
              <img src="/logo.jpeg" alt="Produto" className="h-full w-full object-cover" />
            </div>
            <div className="mt-3">
              <h3 className="font-semibold text-black">Caixa de Som</h3>
              <p className="text-sm text-black/60">Marca Exemplo</p>
              <p className="text-lg font-bold text-black">R$ 800,00</p>
            </div>
          </div>
        </div>
      </section>

      {/* Como Comprar */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold mb-6">Como Comprar</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-4xl mb-4">🛒</div>
            <h3 className="font-semibold">Escolha seu Produto</h3>
            <p>Selecione os itens de áudio profissional que você precisa.</p>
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
