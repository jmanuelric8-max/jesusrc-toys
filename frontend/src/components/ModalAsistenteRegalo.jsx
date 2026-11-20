import React, { useState, useEffect } from 'react';
import { Gift, X, Sparkles, ArrowLeft, RotateCcw, Eye, ShoppingBag } from 'lucide-react';

function extraerEdadMinima(texto = '') {
  const match = String(texto).match(/\d+/);
  return match ? Number(match[0]) : 4;
}

export const ModalAsistenteRegalo = ({
  abierto,
  alCerrar,
  juguetes = [],
  categorias = [],
  alVerDetalle,
  alComprar
}) => {
  const [paso, setPaso] = useState(1);
  const [edadElegida, setEdadElegida] = useState(null);
  const [presupuestoElegido, setPresupuestoElegido] = useState(null);
  const [categoriaElegida, setCategoriaElegida] = useState(null);

  useEffect(() => {
    if (abierto) {
      setPaso(1);
      setEdadElegida(null);
      setPresupuestoElegido(null);
      setCategoriaElegida(null);
    }
  }, [abierto]);

  if (!abierto) return null;

  const opcionesEdad = [
    { id: 'peques', titulo: '0 a 4 años', sub: 'Primera infancia', emoji: '🍼', min: 0, max: 4 },
    { id: 'exploradores', titulo: '5 a 8 años', sub: 'Creatividad y juego', emoji: '🚀', min: 4, max: 8 },
    { id: 'aventureros', titulo: '9 a 13 años', sub: 'Acción y retos', emoji: '⚡', min: 8, max: 14 },
    { id: 'coleccion', titulo: '14+ / Coleccionista', sub: 'Ediciones especiales', emoji: '🏆', min: 12, max: 99 },
    { id: 'todas', titulo: 'Cualquier edad', sub: 'Ver todas las edades', emoji: '✨', min: 0, max: 99 }
  ];

  const opcionesPresupuesto = [
    { id: 'economico', titulo: 'Hasta S/ 100', sub: 'Detalles y sorpresas', emoji: '💵', min: 0, max: 100 },
    { id: 'estandar', titulo: 'S/ 100 a S/ 350', sub: 'Regalos clásicos', emoji: '🎁', min: 100, max: 350 },
    { id: 'premium', titulo: 'Más de S/ 350', sub: 'Colección y sets grandes', emoji: '💎', min: 350, max: 99999 },
    { id: 'todos', titulo: 'Sin límite', sub: 'Todos los precios', emoji: '✨', min: 0, max: 99999 }
  ];

  const obtenerRecomendados = () => {
    const disponibles = juguetes.filter((j) => Number(j.stock_actual) > 0);
    const edadObj = opcionesEdad.find((e) => e.id === edadElegida);
    const presObj = opcionesPresupuesto.find((p) => p.id === presupuestoElegido);

    const puntuados = disponibles.map((j) => {
      let puntaje = 0;
      const edadNum = extraerEdadMinima(j.edad_recomendada);
      const precio = Number(j.precio_oferta || j.precio_venta);

      if (!edadObj || edadObj.id === 'todas' || (edadNum >= edadObj.min && edadNum <= edadObj.max)) {
        puntaje += 3;
      }
      if (!presObj || presObj.id === 'todos' || (precio >= presObj.min && precio <= presObj.max)) {
        puntaje += 3;
      }
      if (!categoriaElegida || Number(j.categoria_id) === Number(categoriaElegida)) {
        puntaje += 4;
      }
      if (Number(j.es_destacado) === 1) puntaje += 1;

      return { ...j, puntaje };
    });

    puntuados.sort((a, b) => b.puntaje - a.puntaje || Number(b.calificacion_promedio || 5) - Number(a.calificacion_promedio || 5));
    return puntuados.slice(0, 4);
  };

  const recomendados = paso === 4 ? obtenerRecomendados() : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto relative">
        
        <button
          type="button"
          onClick={alCerrar}
          className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition absolute top-5 right-5 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Cabecera */}
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="p-3 bg-rose-600 text-white rounded-2xl shadow-lg shadow-rose-600/30">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 block">
              Asistente Personalizado • Paso {Math.min(paso, 3)} de 3
            </span>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">
              {paso === 1 && '¿Para qué edad es el regalo?'}
              {paso === 2 && '¿Cuál es tu presupuesto aproximado?'}
              {paso === 3 && '¿Qué temática le apasiona más?'}
              {paso === 4 && '✨ Tus Regalos Ideales Recomendados'}
            </h3>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-rose-600 rounded-full transition-all duration-500"
            style={{ width: `${(paso / 4) * 100}%` }}
          />
        </div>

        {/* PASO 1: EDAD */}
        {paso === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {opcionesEdad.map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => {
                  setEdadElegida(op.id);
                  setPaso(2);
                }}
                className="toy-card-elevate p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white text-left flex items-center space-x-3.5 cursor-pointer"
              >
                <span className="text-2xl">{op.emoji}</span>
                <div>
                  <div className="font-black text-sm text-slate-900">{op.titulo}</div>
                  <div className="text-[11px] text-slate-500">{op.sub}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* PASO 2: PRESUPUESTO */}
        {paso === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {opcionesPresupuesto.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => {
                    setPresupuestoElegido(op.id);
                    setPaso(3);
                  }}
                  className="toy-card-elevate p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white text-left flex items-center space-x-3.5 cursor-pointer"
                >
                  <span className="text-2xl">{op.emoji}</span>
                  <div>
                    <div className="font-black text-sm text-slate-900">{op.titulo}</div>
                    <div className="text-[11px] text-slate-500">{op.sub}</div>
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPaso(1)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center space-x-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al paso anterior</span>
            </button>
          </div>
        )}

        {/* PASO 3: CATEGORÍA */}
        {paso === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCategoriaElegida(null);
                  setPaso(4);
                }}
                className="toy-card-elevate p-4 rounded-2xl border border-rose-200 bg-rose-50/70 hover:bg-rose-50 text-left flex items-center space-x-3 cursor-pointer"
              >
                <span className="text-2xl">✨</span>
                <div>
                  <div className="font-black text-sm text-rose-700">Sorpréndeme (Todas)</div>
                  <div className="text-[11px] text-rose-600/80">Los mejor calificados del catálogo</div>
                </div>
              </button>

              {categorias.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategoriaElegida(cat.id);
                    setPaso(4);
                  }}
                  className="toy-card-elevate p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white text-left flex items-center space-x-3 cursor-pointer"
                >
                  <span className="text-2xl">🧸</span>
                  <div>
                    <div className="font-black text-sm text-slate-900">{cat.nombre}</div>
                    <div className="text-[11px] text-slate-500">{cat.total_juguetes} disponibles</div>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPaso(2)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center space-x-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al paso anterior</span>
            </button>
          </div>
        )}

        {/* PASO 4: RESULTADOS */}
        {paso === 4 && (
          <div className="space-y-4">
            {recomendados.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl">
                No encontramos productos disponibles en stock en este momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recomendados.map((j) => {
                  const precio = Number(j.precio_oferta || j.precio_venta);
                  return (
                    <div
                      key={j.id}
                      className="toy-card-elevate p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-center space-x-3">
                        <img
                          src={j.imagen_portada}
                          alt={j.nombre}
                          className="w-16 h-16 object-contain rounded-xl bg-white border border-slate-200 p-1 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex items-center space-x-1 text-[9px] font-black uppercase text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Ideal • {j.marca}</span>
                          </span>
                          <div className="font-black text-xs text-slate-900 truncate mt-1">{j.nombre}</div>
                          <div className="text-sm font-black text-rose-600 font-mono">S/ {precio.toFixed(2)}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            alCerrar();
                            alVerDetalle(j.id);
                          }}
                          className="py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver Ficha</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            alCerrar();
                            alComprar(j);
                          }}
                          className="py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Comprar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPaso(1)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Buscar otro regalo</span>
              </button>

              <button
                type="button"
                onClick={alCerrar}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};