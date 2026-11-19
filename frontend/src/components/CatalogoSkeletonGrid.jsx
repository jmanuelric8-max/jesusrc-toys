import React from 'react';

export const CatalogoSkeletonGrid = ({ cantidad = 6 }) => {
  const tarjetas = Array.from({ length: cantidad });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {tarjetas.map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm animate-pulse"
        >
          <div className="h-64 bg-slate-200/80 relative flex items-center justify-center">
            <div className="w-20 h-20 rounded-3xl bg-slate-300/70" />
          </div>
          <div className="p-5 space-y-3">
            <div className="flex justify-between">
              <div className="h-3 w-28 bg-slate-200 rounded-full" />
              <div className="h-4 w-16 bg-slate-200 rounded-lg" />
            </div>
            <div className="h-5 w-3/4 bg-slate-200 rounded-full" />
            <div className="space-y-1.5">
              <div className="h-3 w-full bg-slate-100 rounded-full" />
              <div className="h-3 w-2/3 bg-slate-100 rounded-full" />
            </div>
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
              <div className="h-6 w-24 bg-slate-200 rounded-xl" />
              <div className="h-4 w-16 bg-slate-200 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="h-9 bg-slate-100 rounded-xl" />
              <div className="h-9 bg-slate-200 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};