import React, { useState, useEffect } from 'react';
import { Truck, UserCheck, Phone, X } from 'lucide-react';

export const ModalAsignarRepartidor = ({ abierto, despacho, guardando, alCerrar, alGuardar }) => {
  const [repartidor, setRepartidor] = useState('');
  const [telefono, setTelefono] = useState('');
  const [estado, setEstado] = useState('EN_CAMINO');

  useEffect(() => {
    if (abierto && despacho) {
      setRepartidor(despacho.repartidor_asignado || '');
      setTelefono(despacho.telefono_repartidor || '');
      setEstado(despacho.estado_envio === 'POR_DESPACHAR' ? 'EN_CAMINO' : despacho.estado_envio);
    }
  }, [abierto, despacho]);

  if (!abierto || !despacho) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    alGuardar(despacho.despacho_id, estado, repartidor.trim(), telefono.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900">Asignar Repartidor y Estado</h3>
              <p className="text-[11px] text-slate-500 font-mono">{despacho.codigo_pedido} • {despacho.cliente_nombre}</p>
            </div>
          </div>
          <button type="button" onClick={alCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
              <UserCheck className="w-3.5 h-3.5 text-rose-600" />
              <span>Nombre del Motorizado / Courier</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Jorge Mendoza"
              value={repartidor}
              onChange={(e) => setRepartidor(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
              <Phone className="w-3.5 h-3.5 text-rose-600" />
              <span>Teléfono del Repartidor</span>
            </label>
            <input
              type="tel"
              required
              placeholder="Ej: 981992993"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Estado del Despacho</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            >
              <option value="POR_DESPACHAR">Por Despachar</option>
              <option value="EN_CAMINO">En Camino</option>
              <option value="ENTREGADO">Entregado</option>
              <option value="NO_ENTREGADO">No Entregado</option>
            </select>
          </div>

          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={alCerrar}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
            >
              {guardando ? 'Guardando...' : 'Guardar Asignación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};