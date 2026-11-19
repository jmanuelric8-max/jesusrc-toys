import React from 'react';
import { Sparkles } from 'lucide-react';

const ESTILOS_MARCA = {
  LEGO: { emoji: '🧱', gradiente: 'from-amber-400 to-red-500' },
  MARVEL: { emoji: '🦸', gradiente: 'from-red-600 to-rose-700' },
  HASBRO: { emoji: '⚡', gradiente: 'from-blue-600 to-indigo-700' },
  MATTEL: { emoji: '🌟', gradiente: 'from-rose-500 to-red-600' },
  'HOT WHEELS': { emoji: '🏎️', gradiente: 'from-orange-500 to-red-600' },
  FUNKO: { emoji: '👑', gradiente: 'from-sky-500 to-blue-700' },
  BANDAI: { emoji: '🤖', gradiente: 'from-rose-600 to-amber-600' },
  DISNEY: { emoji: '🏰', gradiente: 'from-indigo-500 to-purple-600' }
};

export const CintaMarcasOficiales = ({
  marcas = [],
  marcaSeleccionada = '',
  onSeleccionarMarca
}) => {
  if (!marcas || marcas.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
          <Sparkles className="w-3.5 h-3.5 text-rose-600" />
          <span>Explorar por Marca Oficial</span>
        </span>
        {marcaSeleccionada && (
          <button
            type="button"
            onClick={() => onSeleccionarMarca('')}
            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
          >
            Mostrar todas
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {marcas.map((marca) => {
          const cfg = ESTILOS_MARCA[marca.toUpperCase()] || {
            emoji: '🎁',
            gradiente: 'from-slate-700 to-slate-900'
          };
          const activa = marcaSeleccionada === marca;

          return (
            <button
              key={marca}
              type="button"
              onClick={() => onSeleccionarMarca(activa ? '' : marca)}
              className={`group flex items-center space-x-2.5 px-4 py-2.5 rounded-2xl border text-xs font-black whitespace-nowrap transition cursor-pointer shrink-0 ${
                activa
                  ? 'bg-slate-900 text-white border-rose-500 shadow-lg scale-[1.03]'
                  : 'bg-slate-50 hover:bg-white text-slate-800 border-slate-200 hover:border-rose-300 hover:shadow-md'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-xl bg-gradient-to-br ${cfg.gradiente} flex items-center justify-center text-sm shadow-sm group-hover:scale-110 transition`}
              >
                {cfg.emoji}
              </span>
              <span>{marca}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};