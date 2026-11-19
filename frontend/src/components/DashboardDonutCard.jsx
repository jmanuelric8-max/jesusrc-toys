import React, { useState } from 'react';
import { PieChart } from 'lucide-react';

const COLORES = ['#E11D48', '#2563EB', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899'];

export const DashboardDonutCard = ({ ventasCategorias = [] }) => {
  const [indiceHover, setIndiceHover] = useState(null);

  const totalGeneral = ventasCategorias.reduce((sum, cat) => sum + Number(cat.total || 0), 0);

  let acumulado = 0;
  const segmentos = ventasCategorias.map((cat, idx) => {
    const monto = Number(cat.total || 0);
    const porcentaje = totalGeneral > 0 ? Math.round((monto / totalGeneral) * 1000) / 10 : 0;
    const offset = -acumulado;
    acumulado += porcentaje;
    return {
      nombre: cat.nombre,
      monto,
      porcentaje,
      offset,
      color: COLORES[idx % COLORES.length]
    };
  });

  const segmentoActivo = indiceHover !== null ? segmentos[indiceHover] : null;

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5 flex flex-col justify-between">
      <div>
        <h3 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2 border-b pb-3">
          <PieChart className="w-5 h-5 text-indigo-600" />
          <span>Cuota Real por Categoría</span>
        </h3>
        <p className="text-xs text-slate-500 mt-1">Pasa el mouse sobre el aro o leyenda para inspeccionar.</p>
      </div>

      {totalGeneral <= 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Sin ventas registradas para graficar por categoría.
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center relative py-2">
            <svg className="w-40 h-40 transform -rotate-90 overflow-visible" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              {segmentos.map((seg, idx) => {
                const esHover = indiceHover === idx;
                const hayOtroHover = indiceHover !== null && !esHover;

                return (
                  <path
                    key={idx}
                    stroke={seg.color}
                    strokeWidth={esHover ? '6.8' : '5'}
                    strokeDasharray={`${seg.porcentaje}, 100`}
                    strokeDashoffset={seg.offset}
                    strokeLinecap="butt"
                    fill="none"
                    className="transition-all duration-300 cursor-pointer"
                    style={{ opacity: hayOtroHover ? 0.35 : 1 }}
                    onMouseEnter={() => setIndiceHover(idx)}
                    onMouseLeave={() => setIndiceHover(null)}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                );
              })}
            </svg>

            <div className="absolute text-center pointer-events-none px-4 max-w-[115px]">
              {segmentoActivo ? (
                <>
                  <span
                    className="text-sm font-black block leading-none font-mono"
                    style={{ color: segmentoActivo.color }}
                  >
                    {segmentoActivo.porcentaje}%
                  </span>
                  <span className="text-[10px] font-bold text-slate-700 block truncate mt-0.5">
                    {segmentoActivo.nombre}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    S/ {segmentoActivo.monto.toFixed(0)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-sm font-black text-slate-900 block leading-none font-mono">
                    S/ {totalGeneral.toFixed(0)}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase mt-0.5 block">
                    Total Ventas
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            {segmentos.map((seg, idx) => {
              const esHover = indiceHover === idx;
              return (
                <div
                  key={idx}
                  onMouseEnter={() => setIndiceHover(idx)}
                  onMouseLeave={() => setIndiceHover(null)}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl transition cursor-pointer ${
                    esHover ? 'bg-slate-100 scale-[1.01]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                    <span className="font-semibold text-slate-700 truncate">{seg.nombre}</span>
                  </div>
                  <span className="font-mono font-black text-slate-900 shrink-0">
                    {seg.porcentaje}%{' '}
                    <span className="text-[10px] text-slate-400 font-normal">(S/ {seg.monto.toFixed(0)})</span>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};