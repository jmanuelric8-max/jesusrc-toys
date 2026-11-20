import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { CatalogoHeroBanner } from '../components/CatalogoHeroBanner';
import { CintaMarcasOficiales } from '../components/CintaMarcasOficiales';
import { CatalogoSkeletonGrid } from '../components/CatalogoSkeletonGrid';
import { BarraFlotanteComparador } from '../components/BarraFlotanteComparador';
import { ModalComparadorJuguetes } from '../components/ModalComparadorJuguetes';
import { ModalAsistenteRegalo } from '../components/ModalAsistenteRegalo';
import { ModalDetalleJuguete } from '../components/ModalDetalleJuguete';
import { ModalNuevoJuguete } from '../components/ModalNuevoJuguete';
import { ModalEditarFotoJuguete } from '../components/ModalEditarFotoJuguete';
import { ModalEditarJuguete } from '../components/ModalEditarJuguete';
import { 
  Search, AlertTriangle, Star, Eye, Heart, Gift, Scale,
  CheckCircle2, ShoppingBag, Camera, Pencil, Flame, Sparkles
} from 'lucide-react';

function obtenerEmojiCategoria(nombre = '') {
  const n = nombre.toLowerCase();
  if (n.includes('bloque') || n.includes('construc')) return '🧱';
  if (n.includes('figura') || n.includes('marvel')) return '🦸';
  if (n.includes('mesa') || n.includes('estrategia')) return '🎲';
  if (n.includes('muñec') || n.includes('accesorio')) return '🎎';
  if (n.includes('vehícul') || n.includes('pista') || n.includes('carrera')) return '🏎️';
  if (n.includes('robót') || n.includes('stem')) return '🤖';
  return '🧸';
}

export const CatalogoView = ({ setVistaActual }) => {
  const { usuario } = useAuth();
  const { agregarAlCarrito, setBolsaAbierta } = useCart();
  const { mostrarToast } = useToast();

  const [juguetes, setJuguetes] = useState([]);
  const [todosJuguetes, setTodosJuguetes] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [marcasDisponibles, setMarcasDisponibles] = useState([]);

  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);
  const [marcaSeleccionada, setMarcaSeleccionada] = useState('');
  const [soloDestacados, setSoloDestacados] = useState(false);
  const [soloOfertas, setSoloOfertas] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [deseosSet, setDeseosSet] = useState(new Set());

  const [compararLista, setCompararLista] = useState([]);
  const [modalComparadorAbierto, setModalComparadorAbierto] = useState(false);

  const [jugueteSeleccionadoId, setJugueteSeleccionadoId] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [asistenteAbierto, setAsistenteAbierto] = useState(false);
  const [modalNuevoJugueteAbierto, setModalNuevoJugueteAbierto] = useState(false);
  const [jugueteEditarFoto, setJugueteEditarFoto] = useState(null);
  const [jugueteEditarDatos, setJugueteEditarDatos] = useState(null);
  const [mensajeExito, setMensajeExito] = useState('');

  const puedeEditarCatalogo = usuario && ['ADMINISTRADOR', 'ALMACENERO'].includes(usuario.rol_nombre);

  useEffect(() => {
    cargarCategorias();
    cargarJuguetes(null, '', '', false, true);
  }, []);

  useEffect(() => {
    if (usuario) {
      cargarDeseosUsuario();
    } else {
      setDeseosSet(new Set());
    }
  }, [usuario]);

  const cargarCategorias = async () => {
    try {
      const res = await apiFetch('/categorias');
      if (res.exito) setCategorias(res.datos);
    } catch (err) {}
  };

  const cargarDeseosUsuario = async () => {
    try {
      const res = await apiFetch('/deseos');
      if (res.exito && res.datos) {
        setDeseosSet(new Set(res.datos.map((d) => d.juguete_id)));
      }
    } catch (err) {}
  };

  const toggleDeseo = async (jugueteId, e) => {
    e.stopPropagation();
    if (!usuario) {
      mostrarToast('Inicia sesión o regístrate en el Club para guardar tus juguetes favoritos.', 'aviso');
      return;
    }

    try {
      const res = await apiFetch('/deseos/toggle', {
        method: 'POST',
        body: JSON.stringify({ juguete_id: jugueteId })
      });

      if (res.exito) {
        setDeseosSet((prev) => {
          const nuevo = new Set(prev);
          if (res.datos.en_lista) nuevo.add(jugueteId);
          else nuevo.delete(jugueteId);
          return nuevo;
        });
        mostrarToast(
          res.datos.en_lista ? '❤️ Juguete guardado en tus favoritos' : 'Juguete removido de favoritos',
          res.datos.en_lista ? 'exito' : 'info'
        );
      }
    } catch (err) {
      mostrarToast(err.message || 'Inicia sesión para guardar favoritos.', 'error');
    }
  };

  const toggleComparar = (juguete, e) => {
    e.stopPropagation();
    const yaEsta = compararLista.some((item) => item.id === juguete.id);
    if (yaEsta) {
      setCompararLista((prev) => prev.filter((item) => item.id !== juguete.id));
      mostrarToast(`⚖️ "${juguete.nombre}" removido de la comparativa.`, 'info');
    } else {
      if (compararLista.length >= 4) {
        mostrarToast('Puedes comparar hasta un máximo de 4 juguetes a la vez.', 'aviso');
        return;
      }
      setCompararLista((prev) => [...prev, juguete]);
      mostrarToast(`⚖️ "${juguete.nombre}" agregado para comparar (${compararLista.length + 1}/4).`, 'exito');
    }
  };

  const cargarJuguetes = async (
    catId = categoriaSeleccionada,
    query = busqueda,
    marca = marcaSeleccionada,
    destacados = soloDestacados,
    esInicial = false
  ) => {
    setCargando(true);
    try {
      let url = '/juguetes';
      const params = new URLSearchParams();
      if (catId) params.append('categoria', catId);
      if (query.trim()) params.append('buscar', query.trim());
      if (marca) params.append('marca', marca);
      if (destacados) params.append('destacados', '1');

      const queryString = params.toString();
      if (queryString) url += `?${queryString}`;

      const res = await apiFetch(url);
      if (res.exito && res.datos) {
        setJuguetes(res.datos);
        if (esInicial) {
          setTodosJuguetes(res.datos);
          const unicas = [...new Set(res.datos.map((j) => j.marca).filter(Boolean))].sort();
          setMarcasDisponibles(unicas);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const mostrarExitoTemporal = (texto) => {
    setMensajeExito(texto);
    mostrarToast(texto, 'exito');
    cargarJuguetes(categoriaSeleccionada, busqueda, marcaSeleccionada, soloDestacados, true);
    setTimeout(() => setMensajeExito(''), 5500);
  };

  const handleBuscar = (e) => {
    e.preventDefault();
    cargarJuguetes(categoriaSeleccionada, busqueda, marcaSeleccionada, soloDestacados);
  };

  const handleFiltrarCategoria = (id) => {
    const nuevoId = categoriaSeleccionada === id ? null : id;
    setCategoriaSeleccionada(nuevoId);
    cargarJuguetes(nuevoId, busqueda, marcaSeleccionada, soloDestacados);
  };

  const handleFiltrarMarca = (marca) => {
    setMarcaSeleccionada(marca);
    cargarJuguetes(categoriaSeleccionada, busqueda, marca, soloDestacados);
  };

  const handleToggleDestacados = () => {
    const nuevo = !soloDestacados;
    setSoloDestacados(nuevo);
    cargarJuguetes(categoriaSeleccionada, busqueda, marcaSeleccionada, nuevo);
  };

  const limpiarFiltros = () => {
    setCategoriaSeleccionada(null);
    setMarcaSeleccionada('');
    setSoloDestacados(false);
    setSoloOfertas(false);
    setBusqueda('');
    cargarJuguetes(null, '', '', false);
  };

  const juguetesMostrados = soloOfertas
    ? juguetes.filter((j) => j.precio_oferta !== null && Number(j.precio_oferta) > 0)
    : juguetes;

  return (
    <div className="space-y-6">
      <CatalogoHeroBanner
        puedeEditarCatalogo={puedeEditarCatalogo}
        onNuevoProductoClick={() => setModalNuevoJugueteAbierto(true)}
      />

      <CintaMarcasOficiales
        marcas={marcasDisponibles}
        marcaSeleccionada={marcaSeleccionada}
        onSeleccionarMarca={handleFiltrarMarca}
      />

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleFiltrarCategoria(null)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer ${
                categoriaSeleccionada === null
                  ? 'bg-rose-600 text-white shadow-rose-600/30'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              ✨ Todas las Categorías
            </button>
            {categorias.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleFiltrarCategoria(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer ${
                  categoriaSeleccionada === cat.id
                    ? 'bg-rose-600 text-white shadow-rose-600/30'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {obtenerEmojiCategoria(cat.nombre)} {cat.nombre} ({cat.total_juguetes})
              </button>
            ))}
          </div>

          <form onSubmit={handleBuscar} className="w-full lg:w-72 relative shrink-0">
            <input
              type="text"
              placeholder="Buscar juguete, marca o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 shadow-sm"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAsistenteAbierto(true)}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition flex items-center space-x-1.5 shadow-md cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5 text-rose-400" />
            <span>🎁 ¿No sabes qué regalar?</span>
          </button>

          <button
            type="button"
            onClick={() => setSoloOfertas(!soloOfertas)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              soloOfertas
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>🔥 Solo Ofertas</span>
          </button>

          <button
            type="button"
            onClick={handleToggleDestacados}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              soloDestacados
                ? 'bg-amber-500 text-white shadow-sm'
                : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>⭐ Destacados</span>
          </button>

          {(categoriaSeleccionada || marcaSeleccionada || soloDestacados || soloOfertas || busqueda) && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              ✖ Limpiar Filtros
            </button>
          )}
        </div>
      </div>

      {cargando ? (
        <CatalogoSkeletonGrid cantidad={6} />
      ) : juguetesMostrados.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
          <p className="text-slate-600 font-semibold text-base">No se encontraron juguetes con los criterios seleccionados.</p>
          <button
            onClick={limpiarFiltros}
            className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
          >
            Restablecer Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {juguetesMostrados.map((j) => {
            const esDeseado = deseosSet.has(j.id);
            const estaEnComparador = compararLista.some((item) => item.id === j.id);
            const tieneOferta = j.precio_oferta !== null && Number(j.precio_oferta) > 0;
            const precioOficial = Number(tieneOferta ? j.precio_oferta : j.precio_venta);
            const descuentoPct = tieneOferta
              ? Math.round((1 - Number(j.precio_oferta) / Number(j.precio_venta)) * 100)
              : 0;

            return (
              <div
                key={j.id}
                className="toy-card-elevate bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between group"
              >
                <div>
                  <div className="h-64 bg-slate-50 relative overflow-hidden flex items-center justify-center p-4 border-b border-slate-100">
                    <img
                      src={j.imagen_portada}
                      alt={j.nombre}
                      className="max-h-full max-w-full object-contain rounded-xl group-hover:scale-110 transition duration-500"
                    />

                    <span className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1 rounded-xl shadow-sm">
                      {j.marca}
                    </span>

                    {tieneOferta && descuentoPct > 0 && (
                      <span className="absolute top-3 right-3 bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-xl shadow-md">
                        🔥 -{descuentoPct}% OFF
                      </span>
                    )}

                    {puedeEditarCatalogo && (
                      <div className="absolute bottom-3 left-3 flex items-center space-x-1.5 opacity-95 group-hover:opacity-100 transition">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setJugueteEditarFoto(j); }}
                          title="Cambiar foto del juguete"
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900/85 hover:bg-rose-600 text-white backdrop-blur-md shadow-md text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Foto</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setJugueteEditarDatos(j); }}
                          title="Editar nombre, precio, oferta o relacionados"
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900/85 hover:bg-indigo-600 text-white backdrop-blur-md shadow-md text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      </div>
                    )}

                    <div className="absolute bottom-3 right-3 flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={(e) => toggleComparar(j, e)}
                        title={estaEnComparador ? 'Quitar de comparativa' : 'Comparar con otros juguetes'}
                        className={`p-2 rounded-2xl backdrop-blur-md shadow-md transition cursor-pointer ${
                          estaEnComparador
                            ? 'bg-rose-600 text-white'
                            : 'bg-white/95 text-slate-500 hover:text-rose-600'
                        }`}
                      >
                        <Scale className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => toggleDeseo(j.id, e)}
                        title={esDeseado ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                        className="p-2 rounded-2xl bg-white/95 backdrop-blur-md shadow-md text-slate-400 hover:text-rose-600 hover:scale-110 transition cursor-pointer"
                      >
                        <Heart className={`w-4 h-4 ${esDeseado ? 'text-rose-600 fill-rose-600' : ''}`} />
                      </button>
                    </div>

                    {!tieneOferta && j.quiebre_stock === 1 && (
                      <span className="absolute top-3 right-3 bg-amber-500 text-white text-[10px] font-black px-2.5 py-1 rounded-xl flex items-center space-x-1 shadow-sm">
                        <AlertTriangle className="w-3 h-3" />
                        <span>STOCK CRÍTICO</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold">
                        {obtenerEmojiCategoria(j.categoria_nombre)} {j.categoria_nombre}
                      </span>
                      <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg">
                        {j.edad_recomendada}
                      </span>
                    </div>

                    <h3 className="font-black text-slate-900 text-base line-clamp-1 group-hover:text-rose-600 transition">
                      {j.nombre}
                    </h3>
                    <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed">{j.descripcion}</p>

                    <div className="flex items-center space-x-1.5 pt-1">
                      <div className="flex text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${s <= Math.round(Number(j.calificacion_promedio || 5)) ? 'fill-amber-400' : 'text-slate-200'}`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">
                        {Number(j.calificacion_promedio || 5).toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-3 border-t border-slate-100 mt-2 flex flex-col space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium">
                        {tieneOferta ? 'Precio Oferta:' : 'Precio Oficial:'}
                      </div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-lg font-black text-rose-600">S/ {precioOficial.toFixed(2)}</span>
                        {tieneOferta && (
                          <span className="text-xs text-slate-400 line-through font-mono">
                            S/ {Number(j.precio_venta).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] text-slate-500 font-medium">Stock:</div>
                      <div className={`text-xs font-extrabold ${j.stock_actual <= j.stock_minimo ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {j.stock_actual} unidades
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setJugueteSeleccionadoId(j.id); setModalAbierto(true); }}
                      className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Ficha</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        agregarAlCarrito(j, 1);
                        setBolsaAbierta(true);
                        mostrarToast(`🛍️ "${j.nombre}" agregado a tu bolsa`, 'exito');
                      }}
                      disabled={j.stock_actual <= 0}
                      className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-md shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{j.stock_actual <= 0 ? 'Agotado' : 'Comprar'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BarraFlotanteComparador
        seleccionados={compararLista}
        onAbrirComparador={() => setModalComparadorAbierto(true)}
        onRemoverDeComparador={(id) => setCompararLista((prev) => prev.filter((item) => item.id !== id))}
        onLimpiarComparador={() => setCompararLista([])}
      />

      <ModalComparadorJuguetes
        abierto={modalComparadorAbierto}
        alCerrar={() => setModalComparadorAbierto(false)}
        juguetes={compararLista}
        alComprar={(j) => {
          agregarAlCarrito(j, 1);
          setBolsaAbierta(true);
          mostrarToast(`🛍️ "${j.nombre}" agregado a tu bolsa`, 'exito');
        }}
      />

      <ModalAsistenteRegalo
        abierto={asistenteAbierto}
        alCerrar={() => setAsistenteAbierto(false)}
        juguetes={todosJuguetes}
        categorias={categorias}
        alVerDetalle={(id) => {
          setJugueteSeleccionadoId(id);
          setModalAbierto(true);
        }}
        alComprar={(j) => {
          agregarAlCarrito(j, 1);
          setBolsaAbierta(true);
          mostrarToast(`🛍️ "${j.nombre}" agregado a tu bolsa`, 'exito');
        }}
      />

      <ModalDetalleJuguete
        abierto={modalAbierto}
        alCerrar={() => {
          setModalAbierto(false);
          cargarJuguetes(categoriaSeleccionada, busqueda, marcaSeleccionada, soloDestacados);
        }}
        jugueteId={jugueteSeleccionadoId}
        alConsultarEnChat={(mensaje) => {
          if (setVistaActual) setVistaActual('chat');
        }}
      />

      <ModalNuevoJuguete
        abierto={modalNuevoJugueteAbierto}
        categorias={categorias}
        alCerrar={() => setModalNuevoJugueteAbierto(false)}
        alCreado={mostrarExitoTemporal}
      />

      <ModalEditarFotoJuguete
        abierto={jugueteEditarFoto !== null}
        juguete={jugueteEditarFoto}
        alCerrar={() => setJugueteEditarFoto(null)}
        alGuardado={mostrarExitoTemporal}
      />

      <ModalEditarJuguete
        abierto={jugueteEditarDatos !== null}
        juguete={jugueteEditarDatos}
        categorias={categorias}
        todosJuguetes={todosJuguetes}
        alCerrar={() => setJugueteEditarDatos(null)}
        alGuardado={mostrarExitoTemporal}
      />
    </div>
  );
};