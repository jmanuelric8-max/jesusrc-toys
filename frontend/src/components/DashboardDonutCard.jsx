import React from 'react';
import { PieChart } from 'lucide-react';

const COLORES = ['#E11D48', '#2563EB', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899'];

export const DashboardDonutCard = ({ ventasCategorias = [] }) => {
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

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5 flex flex-col justify-between">
      <div>
        <h3 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2 border-b pb-3">
          <PieChart className="w-5 h-5 text-indigo-600" />
          <span>Cuota Real por Categoría</span>
        </h3>
        <p className="text-xs text-slate-500 mt-1">Participación calculada desde MySQL en soles.</p>
      </div>

      {totalGeneral <= 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Sin ventas registradas para graficar por categoría.
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center relative py-2">
            <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              {segmentos.map((seg, idx) => (
                <path
                  key={idx}
                  stroke={seg.color}
                  strokeWidth="5"
                  strokeDasharray={`${seg.porcentaje}, 100`}
                  strokeDashoffset={seg.offset}
                  strokeLinecap="butt"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              ))}
            </svg>
            <div className="absolute text-center">
              <span className="text-sm font-black text-slate-900 block leading-none font-mono">
                S/ {totalGeneral.toFixed(0)}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase">Ventas</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
            {segmentos.map((seg, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }}></span>
                  <span className="font-semibold text-slate-700 truncate">{seg.nombre}</span>
                </div>
                <span className="font-mono font-black text-slate-900 shrink-0">
                  {seg.porcentaje}% <span className="text-[10px] text-slate-400 font-normal">(S/ {seg.monto.toFixed(0)})</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};