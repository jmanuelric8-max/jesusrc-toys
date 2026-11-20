import React from 'react';
import { CintaMarcasOficiales } from './CintaMarcasOficiales';
import {
  Search,
  X,
  Gift,
  Flame,
  Sparkles,
  ArrowUpDown,
  Tag
} from 'lucide-react';

export const CatalogoControlBar = ({
  busqueda,
  setBusqueda,
  onBuscarSubmit,
  onLimpiarBusqueda,
  orden,
  setOrden,
  categorias = [],
  categoriaSeleccionada,
  onFiltrarCategoria,
  marcasDisponibles = [],
  marcaSeleccionada,
  onFiltrarMarca,
  soloOfertas,
  setSoloOfertas,
  soloDestacados,
  onToggleDestacados,
  onAbrirAsistente,
  onLimpiarFiltros,
  totalResultados,
  obtenerEmojiCategoria
}) => {
  const categoriasVisibles = categorias.filter(
    (cat) => Number(cat.activo) !== 0 && Number(cat.total_juguetes) > 0
  );

  const hayFiltros = Boolean(
    categoriaSeleccionada || marcaSeleccionada || soloDestacados || soloOfertas || busqueda.trim()
  );

  const categoriaNombreActiva = categorias.find((c) => c.id === categoriaSeleccionada)?.nombre;

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-3xl p-3.5 sm:p-5 border border-slate-200 shadow-sm space-y-3.5">
        
        {/* Fila 1: Buscador + Orden + Botones Rápidos */}
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2.5">
          <form onSubmit={onBuscarSubmit} className="flex-1 flex items-center gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <input
                type="text"
                placeholder="Buscar juguete, marca o SKU..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-9 sm:pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              {busqueda && (
                <button
                  type="button"
                  onClick={onLimpiarBusqueda}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200 transition absolute right-2 top-2 cursor-pointer"
                  title="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-3.5 sm:px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition cursor-pointer shrink-0"
            >
              Buscar
            </button>
          </form>

          {/* Selector de Ordenamiento + Filtros Rápidos */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center w-full sm:w-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                value={orden}
                onChange={(e) => setOrden(e.target.value)}
                className="w-full sm:w-auto pl-8 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                <option value="recientes">Más recientes</option>
                <option value="precio_asc">Menor precio</option>
                <option value="precio_desc">Mayor precio</option>
                <option value="calificacion">Mejor valorados</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSoloOfertas(!soloOfertas)}
              className={`flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-2xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                soloOfertas
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Ofertas</span>
            </button>

            <button
              type="button"
              onClick={onToggleDestacados}
              className={`flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-2xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                soloDestacados
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Destacados</span>
            </button>

            <button
              type="button"
              onClick={onAbrirAsistente}
              className="w-full sm:w-auto justify-center px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-rose-400" />
              <span>¿Qué regalar?</span>
            </button>
          </div>
        </div>

        {/* Fila 2: Categorías en una sola tira horizontal ordenada */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1 shrink-0 pr-1">
            <Tag className="w-3.5 h-3.5 text-rose-600" />
            <span>Categorías:</span>
          </span>

          <button
            type="button"
            onClick={() => onFiltrarCategoria(null)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
              categoriaSeleccionada === null
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Todas
          </button>

          {categoriasVisibles.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onFiltrarCategoria(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                categoriaSeleccionada === cat.id
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {obtenerEmojiCategoria(cat.nombre)} {cat.nombre} ({cat.total_juguetes})
            </button>
          ))}
        </div>

        {/* Fila 3: Marcas Oficiales integradas */}
        <div className="pt-2 border-t border-slate-100">
          <CintaMarcasOficiales
            marcas={marcasDisponibles}
            marcaSeleccionada={marcaSeleccionada}
            onSeleccionarMarca={onFiltrarMarca}
          />
        </div>
      </div>

      {/* Barra de Resumen de Resultados y Chips de Filtros Activos */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600">
            Mostrando <strong className="text-slate-900 font-black">{totalResultados}</strong>{' '}
            {totalResultados === 1 ? 'juguete' : 'juguetes'}
          </span>

          {categoriaNombreActiva && (
            <button
              type="button"
              onClick={() => onFiltrarCategoria(null)}
              className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>{categoriaNombreActiva}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {marcaSeleccionada && (
            <button
              type="button"
              onClick={() => onFiltrarMarca('')}
              className="px-2.5 py-1 bg-slate-100 text-slate-800 border border-slate-200 rounded-lg text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>Marca: {marcaSeleccionada}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {soloOfertas && (
            <button
              type="button"
              onClick={() => setSoloOfertas(false)}
              className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>Solo Ofertas</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {soloDestacados && (
            <button
              type="button"
              onClick={onToggleDestacados}
              className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>Destacados</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {hayFiltros && (
          <button
            type="button"
            onClick={onLimpiarFiltros}
            className="text-xs font-bold text-rose-600 hover:underline flex items-center space-x-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Limpiar todo</span>
          </button>
        )}
      </div>
    </div>
  );
};