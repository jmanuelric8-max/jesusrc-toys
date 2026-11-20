import React from 'react';
import { X, Scale, Star, ShoppingBag, Check, Trophy, DollarSign } from 'lucide-react';

export const ModalComparadorJuguetes = ({
  abierto,
  alCerrar,
  juguetes = [],
  alComprar
}) => {
  if (!abierto || juguetes.length === 0) return null;

  const precios = juguetes.map((j) => Number(j.precio_oferta || j.precio_venta));
  const menorPrecio = Math.min(...precios);

  const calificaciones = juguetes.map((j) => Number(j.calificacion_promedio || 5));
  const mayorCalificacion = Math.max(...calificaciones);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-5xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] space-y-4">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-rose-600 text-white rounded-2xl shadow-md shadow-rose-600/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                Comparativa Lado a Lado de Juguetes
              </h3>
              <p className="text-xs text-slate-500">
                Analiza especificaciones, precios y calificaciones para elegir la mejor opción
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={alCerrar}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Matriz Comparativa */}
        <div className="overflow-x-auto flex-1">
          <div className="min-w-[620px] grid" style={{ gridTemplateColumns: `160px repeat(${juguetes.length}, minmax(180px, 1fr))` }}>
            
            {/* Encabezado con imagen y nombre */}
            <div className="p-3 font-bold text-xs text-slate-400 uppercase tracking-wider flex items-end">
              Producto
            </div>
            {juguetes.map((j) => {
              const precio = Number(j.precio_oferta || j.precio_venta);
              const esMejorPrecio = precio === menorPrecio && juguetes.length > 1;

              return (
                <div key={j.id} className="p-3 text-center space-y-2 border-l border-slate-100">
                  <div className="h-32 bg-slate-50 rounded-2xl p-2 flex items-center justify-center relative">
                    <img
                      src={j.imagen_portada}
                      alt={j.nombre}
                      className="max-h-full max-w-full object-contain rounded-xl"
                    />
                    {esMejorPrecio && (
                      <span className="absolute top-2 right-2 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full flex items-center space-x-0.5 shadow-sm">
                        <DollarSign className="w-2.5 h-2.5" />
                        <span>Mejor Precio</span>
                      </span>
                    )}
                  </div>
                  <div className="font-black text-xs text-slate-900 line-clamp-2 h-8 leading-tight">
                    {j.nombre}
                  </div>
                  <div className="text-[10px] font-bold text-rose-600 uppercase">{j.marca}</div>
                </div>
              );
            })}

            {/* Fila: Precio */}
            <div className="p-3 font-bold text-xs text-slate-500 bg-slate-50 border-t border-slate-100 flex items-center">
              Precio Actual
            </div>
            {juguetes.map((j) => {
              const precio = Number(j.precio_oferta || j.precio_venta);
              const tieneOferta = j.precio_oferta !== null && Number(j.precio_oferta) > 0;
              const esMejorPrecio = precio === menorPrecio && juguetes.length > 1;

              return (
                <div
                  key={j.id}
                  className={`p-3 text-center border-t border-l border-slate-100 ${
                    esMejorPrecio ? 'bg-emerald-50/50' : 'bg-slate-50'
                  }`}
                >
                  <div className="text-base font-black font-mono text-rose-600">
                    S/ {precio.toFixed(2)}
                  </div>
                  {tieneOferta && (
                    <div className="text-[10px] text-slate-400 line-through font-mono">
                      S/ {Number(j.precio_venta).toFixed(2)}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Fila: Calificación */}
            <div className="p-3 font-bold text-xs text-slate-500 border-t border-slate-100 flex items-center">
              Calificación
            </div>
            {juguetes.map((j) => {
              const cal = Number(j.calificacion_promedio || 5);
              const esMejorCal = cal === mayorCalificacion && juguetes.length > 1;

              return (
                <div key={j.id} className="p-3 text-center border-t border-l border-slate-100">
                  <div className="flex items-center justify-center space-x-1 text-amber-500 font-black text-xs font-mono">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{cal.toFixed(1)} / 5.0</span>
                  </div>
                  {esMejorCal && (
                    <span className="inline-flex items-center space-x-1 text-[9px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md mt-1">
                      <Trophy className="w-2.5 h-2.5" />
                      <span>Más Valorada</span>
                    </span>
                  )}
                </div>
              );
            })}

            {/* Fila: Edad recomendada */}
            <div className="p-3 font-bold text-xs text-slate-500 bg-slate-50 border-t border-slate-100 flex items-center">
              Edad Recomendada
            </div>
            {juguetes.map((j) => (
              <div key={j.id} className="p-3 text-center text-xs font-bold text-slate-700 border-t border-l border-slate-100 bg-slate-50">
                {j.edad_recomendada}
              </div>
            ))}

            {/* Fila: Categoría */}
            <div className="p-3 font-bold text-xs text-slate-500 border-t border-slate-100 flex items-center">
              Línea / Categoría
            </div>
            {juguetes.map((j) => (
              <div key={j.id} className="p-3 text-center text-xs text-slate-600 border-t border-l border-slate-100">
                {j.categoria_nombre}
              </div>
            ))}

            {/* Fila: Stock */}
            <div className="p-3 font-bold text-xs text-slate-500 bg-slate-50 border-t border-slate-100 flex items-center">
              Disponibilidad
            </div>
            {juguetes.map((j) => (
              <div key={j.id} className="p-3 text-center text-xs font-extrabold border-t border-l border-slate-100 bg-slate-50">
                <span className={Number(j.stock_actual) <= Number(j.stock_minimo) ? 'text-amber-600' : 'text-emerald-600'}>
                  {j.stock_actual} unidades
                </span>
              </div>
            ))}

            {/* Fila: Botón de Compra */}
            <div className="p-3 border-t border-slate-100 flex items-center text-xs font-bold text-slate-400">
              Acción
            </div>
            {juguetes.map((j) => (
              <div key={j.id} className="p-3 text-center border-t border-l border-slate-100">
                <button
                  type="button"
                  disabled={Number(j.stock_actual) <= 0}
                  onClick={() => {
                    alComprar(j);
                    alCerrar();
                  }}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Comprar</span>
                </button>
              </div>
            ))}

          </div>
        </div>

        {/* Pie */}
        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={alCerrar}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer transition"
          >
            Cerrar Comparativa
          </button>
        </div>

      </div>
    </div>
  );
};