import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PedidoCardWeb } from '../components/PedidoCardWeb';
import { ModalTicketClienteWeb } from '../components/ModalTicketClienteWeb';
import { Package, Search, ShoppingBag, ArrowRight } from 'lucide-react';

export const MisPedidosView = ({ setVistaActual }) => {
  const { usuario } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [ticketSeleccionado, setTicketSeleccionado] = useState(null);

  useEffect(() => {
    cargarPedidos();
    const intervalo = setInterval(cargarPedidos, 5000); // Polling cada 5s para ver el cambio de reparto en vivo
    return () => clearInterval(intervalo);
  }, []);

  const cargarPedidos = async () => {
    try {
      const res = await apiFetch('/ventas/mis-pedidos');
      if (res.exito && res.datos) {
        setPedidos(res.datos);
      }
    } catch (e) {
    } finally {
      setCargando(false);
    }
  };

  const filtrados = pedidos.filter((p) =>
    p.codigo_pedido.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.comprobante.toLowerCase().includes(busqueda.toLowerCase()) ||
    (p.resumen_items && p.resumen_items.toLowerCase().includes(busqueda.toLowerCase()))
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Package className="w-7 h-7 text-rose-600" />
            <span>Mis Pedidos y Seguimiento en Vivo</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Revisa el estado de entrega en tiempo real de tus compras en Jesús RC Toys S.A.C.
          </p>
        </div>

        {/* Buscador de pedidos */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Buscar por código (PED-...)"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Contenido */}
      {cargando ? (
        <div className="text-center py-20 text-xs text-slate-500 font-semibold">
          Consultando tus pedidos en la base de datos...
        </div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">Aún no tienes pedidos registrados</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Explora nuestro catálogo de juguetes oficiales, agrega tus favoritos a la bolsa y realiza tu primera compra.
            </p>
          </div>
          {setVistaActual && (
            <button
              onClick={() => setVistaActual('catalogo')}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30 inline-flex items-center space-x-2 cursor-pointer"
            >
              <span>Ir al Catálogo Oficial</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtrados.map((p) => (
            <PedidoCardWeb
              key={p.pedido_id}
              pedido={p}
              onVerBoletaClick={(pedidoSeleccionado) => setTicketSeleccionado(pedidoSeleccionado)}
            />
          ))}
        </div>
      )}

      {/* Modal de Boleta Digital con QR */}
      <ModalTicketClienteWeb
        abierto={ticketSeleccionado !== null}
        alCerrar={() => setTicketSeleccionado(null)}
        pedido={ticketSeleccionado}
      />

    </div>
  );
};