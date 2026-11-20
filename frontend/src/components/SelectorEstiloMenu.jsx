import React, { useState } from 'react';
import { useTheme, ESTILOS_DECORACION } from '../context/ThemeContext';
import { Palette, Check } from 'lucide-react';

export const SelectorEstiloMenu = () => {
  const { estiloId, setEstiloId, estiloActual } = useTheme();
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        className="flex items-center space-x-1.5 px-2.5 xl:px-3 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white transition border border-slate-800 text-xs font-bold cursor-pointer"
        title="Decorar y cambiar paleta de colores"
      >
        <Palette className="w-4 h-4 text-rose-400" />
        <span className="hidden xl:inline">{estiloActual.emoji} Decorar</span>
      </button>

      {abierto && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setAbierto(false)}
          />
          <div className="absolute right-0 mt-3 w-64 bg-white rounded-3xl shadow-2xl border border-slate-200 p-3.5 text-slate-900 z-50 animate-in fade-in zoom-in-95 space-y-2">
            <div className="border-b border-slate-100 pb-2 px-1">
              <div className="font-black text-xs text-slate-900">✨ Decoración de la Tienda</div>
              <div className="text-[10px] text-slate-500">Elige un estilo para todas las vistas</div>
            </div>

            <div className="space-y-1.5">
              {ESTILOS_DECORACION.map((est) => {
                const activo = estiloId === est.id;
                return (
                  <button
                    key={est.id}
                    type="button"
                    onClick={() => {
                      setEstiloId(est.id);
                      setAbierto(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      activo
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <span
                        className="w-5 h-5 rounded-lg shadow-sm border border-white/40 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${est.hex1}, ${est.hex2})`
                        }}
                      />
                      <span>
                        {est.emoji} {est.nombre}
                      </span>
                    </div>
                    {activo && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};