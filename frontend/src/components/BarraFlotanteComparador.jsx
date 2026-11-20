import React from 'react';
import { Scale, X, ArrowRight } from 'lucide-react';

export const BarraFlotanteComparador = ({
  seleccionados = [],
  onAbrirComparador,
  onRemoverDeComparador,
  onLimpiarComparador
}) => {
  if (seleccionados.length === 0) return null;

  return (
    <div className="fixed bottom-6 inset-x-4 max-w-xl mx-auto z-40 animate-in slide-in-from-bottom-5 fade-in">
      <div className="bg-slate-900/95 backdrop-blur-xl text-white rounded-3xl p-3 sm:p-3.5 shadow-2xl border border-slate-800 flex items-center justify-between gap-3">
        
        {/* Lista de miniaturas */}
        <div className="flex items-center space-x-2.5 overflow-x-auto min-w-0 py-0.5">
          <div className="flex items-center space-x-1.5 shrink-0 pl-1">
            <div className="p-2 bg-rose-600 rounded-xl">
              <Scale className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-black hidden sm:inline">
              {seleccionados.length}/4
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {seleccionados.map((j) => (
              <div key={j.id} className="relative group shrink-0">
                <img
                  src={j.imagen_portada}
                  alt={j.nombre}
                  className="w-11 h-11 object-contain rounded-xl bg-white border border-slate-700 p-0.5"
                />
                <button
                  type="button"
                  onClick={() => onRemoverDeComparador(j.id)}
                  title="Quitar de comparativa"
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-[10px] shadow cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Acciones */}
        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={onLimpiarComparador}
            className="text-[11px] font-bold text-slate-400 hover:text-white px-2 py-1 cursor-pointer transition"
          >
            Limpiar
          </button>

          <button
            type="button"
            onClick={onAbrirComparador}
            disabled={seleccionados.length < 2}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
          >
            <span>{seleccionados.length < 2 ? 'Elige 2+' : 'Comparar'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
};