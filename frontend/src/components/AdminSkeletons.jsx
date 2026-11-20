import React from 'react';

export const DashboardSkeleton = () => {
  return (
    <div className="space-y-8 animate-pulse">
      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-200 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3 w-24 bg-slate-200 rounded-full" />
              <div className="h-6 w-32 bg-slate-200 rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Gráficos Semanales + Dona */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <div className="h-4 w-56 bg-slate-200 rounded-full" />
            <div className="h-3 w-72 bg-slate-100 rounded-full" />
          </div>
          <div className="h-52 flex items-end justify-between gap-4 pt-4 px-2">
            {[45, 72, 38, 88, 60, 95, 52].map((h, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full space-y-2">
                <div
                  className="w-full max-w-[44px] bg-slate-200 rounded-2xl"
                  style={{ height: `${h}%` }}
                />
                <div className="h-2.5 w-10 bg-slate-100 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5 flex flex-col justify-between">
          <div className="space-y-2 border-b border-slate-100 pb-3">
            <div className="h-4 w-44 bg-slate-200 rounded-full" />
            <div className="h-3 w-52 bg-slate-100 rounded-full" />
          </div>
          <div className="flex justify-center py-4">
            <div className="w-36 h-36 rounded-full border-[16px] border-slate-200" />
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between">
                <div className="h-3 w-28 bg-slate-100 rounded-full" />
                <div className="h-3 w-16 bg-slate-200 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Resúmenes Inferiores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2].map((card) => (
          <div
            key={card}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3"
          >
            <div className="h-4 w-56 bg-slate-200 rounded-full mb-4" />
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center"
              >
                <div className="h-3.5 w-40 bg-slate-200 rounded-full" />
                <div className="h-4 w-20 bg-slate-200 rounded-lg" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const TablaSkeleton = ({ filas = 6, columnas = 6 }) => {
  const arrFilas = Array.from({ length: filas });
  const arrColumnas = Array.from({ length: columnas });

  return (
    <div className="animate-pulse">
      <div className="bg-slate-900 py-4 px-4 flex items-center justify-between gap-4">
        {arrColumnas.map((_, idx) => (
          <div key={idx} className="h-2.5 flex-1 max-w-[110px] bg-slate-700 rounded-full" />
        ))}
      </div>

      <div className="divide-y divide-slate-100">
        {arrFilas.map((_, fIdx) => (
          <div key={fIdx} className="py-4 px-4 flex items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-[120px]">
              <div className="h-3.5 w-32 bg-slate-200 rounded-full" />
              <div className="h-2.5 w-20 bg-slate-100 rounded-full" />
            </div>

            {arrColumnas.slice(1).map((__, cIdx) => (
              <div
                key={cIdx}
                className="h-3 flex-1 max-w-[95px] bg-slate-100 rounded-full hidden sm:block"
              />
            ))}

            <div className="h-7 w-20 bg-slate-200 rounded-xl shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const TarjetasListaSkeleton = ({ cantidad = 3 }) => {
  const tarjetas = Array.from({ length: cantidad });

  return (
    <div className="grid gap-4 animate-pulse">
      {tarjetas.map((_, idx) => (
        <div
          key={idx}
          className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-3">
              <div className="h-6 w-28 bg-slate-200 rounded-lg" />
              <div className="h-4 w-36 bg-slate-100 rounded-full" />
            </div>
            <div className="h-6 w-24 bg-slate-200 rounded-lg" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((col) => (
              <div key={col} className="space-y-2">
                <div className="h-2.5 w-24 bg-slate-100 rounded-full" />
                <div className="h-3.5 w-32 bg-slate-200 rounded-full" />
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
            <div className="flex gap-2">
              <div className="h-8 w-32 bg-slate-100 rounded-lg" />
              <div className="h-8 w-24 bg-slate-100 rounded-lg" />
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-28 bg-slate-200 rounded-xl" />
              <div className="h-9 w-24 bg-slate-200 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};