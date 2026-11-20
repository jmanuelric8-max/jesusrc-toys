import React from 'react';
import { Sparkles, X } from 'lucide-react';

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
    <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5">
      <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1 shrink-0 pr-1">
        <Sparkles className="w-3.5 h-3.5 text-rose-600" />
        <span>Marcas:</span>
      </span>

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
            className={`group flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
              activa
                ? 'bg-slate-900 text-white border-rose-500 shadow-md'
                : 'bg-slate-50 hover:bg-white text-slate-700 border-slate-200 hover:border-rose-300'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-lg bg-gradient-to-br ${cfg.gradiente} flex items-center justify-center text-[11px] shadow-xs group-hover:scale-110 transition`}
            >
              {cfg.emoji}
            </span>
            <span>{marca}</span>
          </button>
        );
      })}

      {marcaSeleccionada && (
        <button
          type="button"
          onClick={() => onSeleccionarMarca('')}
          className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold flex items-center space-x-1 shrink-0 cursor-pointer"
        >
          <X className="w-3 h-3" />
          <span>Todas</span>
        </button>
      )}
    </div>
  );
};