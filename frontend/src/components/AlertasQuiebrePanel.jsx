import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export const AlertasQuiebrePanel = ({ recargarTrigger }) => {
  const [alertas, setAlertas] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarAlertas();
  }, [recargarTrigger]);

  const cargarAlertas = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/juguetes/alertas-quiebre');
      if (res.exito && res.datos) {
        setAlertas(res.datos);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) return null;

  if (alertas.length === 0) {
    return (
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center space-x-2">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        <span>Inventario saludable: No existen productos por debajo de su stock mínimo.</span>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>Alertas de Quiebre de Stock y Reposición ({alertas.length})</span>
        </h3>
        <span className="text-[11px] font-bold text-amber-700">Stock físico ≤ Stock mínimo</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {alertas.map((a) => (
          <div key={a.id} className="bg-white p-3.5 rounded-2xl border border-amber-200/80 shadow-xs flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-rose-600 uppercase">{a.marca} • {a.categoria_nombre}</div>
              <div className="text-xs font-extrabold text-slate-900 truncate" title={a.nombre}>{a.nombre}</div>
              <div className="text-[10px] text-slate-400 font-mono">SKU: {a.codigo_sku}</div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-xs font-black text-rose-600">{a.stock_actual} un.</div>
              <div className="text-[10px] text-slate-500">Mín: {a.stock_minimo} un.</div>
              {Number(a.unidades_deficitarias) > 0 && (
                <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[9px] font-black">
                  Faltan {a.unidades_deficitarias}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};