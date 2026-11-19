import React from 'react';
import { 
  Package, 
  Truck, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Receipt, 
  MessageCircle,
  UserCheck
} from 'lucide-react';

export const PedidoCardWeb = ({ pedido, onVerBoletaClick }) => {
  const paso = pedido.estado_envio === 'ENTREGADO' 
    ? 3 
    : pedido.estado_envio === 'EN_CAMINO' 
    ? 2 
    : 1;

  const abrirConsultaWhatsApp = () => {
    const telefono = '51956785869';
    const mensaje = encodeURIComponent(
      `¡Hola! Deseo consultar el estado de mi pedido ${pedido.codigo_pedido} por S/ ${Number(pedido.total_pagar).toFixed(2)} emitido el ${pedido.created_at}.`
    );
    window.open(`https://wa.me/${telefono}?text=${mensaje}`, '_blank');
  };

  return (
    <div className="toy-card-elevate bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center space-x-3">
          <span className="font-mono font-black text-xs bg-rose-50 text-rose-600 border border-rose-200 px-3 py-1 rounded-xl">
            {pedido.codigo_pedido}
          </span>
          <span className="text-xs font-mono font-bold text-slate-700">{pedido.comprobante}</span>
          <span className="text-[11px] text-slate-400 font-mono">{pedido.created_at}</span>
        </div>

        <div className="flex items-center space-x-2">
          <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase ${
            pedido.estado_pedido === 'PAGADO' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
          }`}>
            {pedido.estado_pedido.replace('_', ' ')}
          </span>
          <span className="text-base font-black text-slate-900 font-mono">
            S/ {Number(pedido.total_pagar).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <span className="text-slate-400 font-semibold block mb-0.5">Juguetes adquiridos:</span>
          <p className="font-bold text-slate-800 leading-relaxed line-clamp-2">
            {pedido.resumen_items || 'Productos del catálogo oficial'}
          </p>
        </div>

        <div>
          <span className="text-slate-400 font-semibold block mb-0.5">Lugar de Entrega:</span>
          <p className="font-semibold text-slate-700 flex items-center space-x-1">
            <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span className="truncate">{pedido.direccion_destino}</span>
          </p>
          <span className="text-[11px] text-slate-400 font-mono pl-4.5">Distancia: {pedido.distancia_km} km</span>
        </div>
      </div>

      {pedido.repartidor_asignado && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs flex items-center justify-between text-blue-950">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Motorizado asignado: <strong>{pedido.repartidor_asignado}</strong>
            </span>
          </div>
          {pedido.telefono_repartidor && (
            <span className="font-mono font-bold text-blue-700">{pedido.telefono_repartidor}</span>
          )}
        </div>
      )}

      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-rose-600" />
            <span>Seguimiento de Reparto en Vivo:</span>
          </span>
          <span className={`text-[11px] font-black uppercase flex items-center space-x-1 ${
            paso === 3 ? 'text-emerald-600' : paso === 2 ? 'text-blue-600 animate-pulse' : 'text-amber-600'
          }`}>
            {paso === 2 && <span>🛵</span>}
            <span>{pedido.estado_envio.replace('_', ' ')}</span>
          </span>
        </div>

        <div className="flex items-center justify-between relative px-4 pt-2">
          <div className="absolute left-6 right-6 top-5 -translate-y-1/2 h-1.5 bg-slate-200 rounded-full z-0 overflow-hidden">
            <div 
              className="h-full bg-rose-600 transition-all duration-700"
              style={{ width: paso === 3 ? '100%' : paso === 2 ? '50%' : '0%' }}
            />
          </div>

          <div className="flex flex-col items-center space-y-1 relative z-10">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              paso >= 1 ? 'bg-rose-600 text-white shadow-md' : 'bg-slate-200 text-slate-500'
            }`}>
              <Package className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-600">Almacén</span>
          </div>

          <div className="flex flex-col items-center space-y-1 relative z-10">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
              paso === 2
                ? 'bg-blue-600 text-white shadow-lg ring-4 ring-blue-300/60 animate-bounce'
                : paso > 2
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-200 text-slate-500'
            }`}>
              {paso === 2 ? <span className="text-sm">🛵</span> : <Truck className="w-4 h-4" />}
            </div>
            <span className={`text-[10px] font-bold ${paso === 2 ? 'text-blue-600' : 'text-slate-600'}`}>
              {paso === 2 ? 'En Ruta...' : 'En Camino'}
            </span>
          </div>

          <div className="flex flex-col items-center space-y-1 relative z-10">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              paso >= 3 ? 'bg-emerald-600 text-white shadow-md ring-4 ring-emerald-200' : 'bg-slate-200 text-slate-500'
            }`}>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-600">Entregado</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <button
          onClick={() => onVerBoletaClick(pedido)}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
        >
          <Receipt className="w-3.5 h-3.5 text-rose-400" />
          <span>Ver Boleta Digital con QR</span>
        </button>

        <button
          onClick={abrirConsultaWhatsApp}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Consultar por WhatsApp</span>
        </button>
      </div>
    </div>
  );
};