export default function AdminPage() {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Painel Admin - SignalNode Audio</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-xl font-semibold">Pedidos</h2>
          <p>Gerencie pedidos e envios.</p>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-xl font-semibold">Produtos</h2>
          <p>Adicione e edite produtos.</p>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-xl font-semibold">Clientes</h2>
          <p>Veja informações dos clientes.</p>
        </div>
      </div>
    </div>
  );
}