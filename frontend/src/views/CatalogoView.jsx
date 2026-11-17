import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { CatalogoHeroBanner } from '../components/CatalogoHeroBanner';
import { ModalDetalleJuguete } from '../components/ModalDetalleJuguete';
import { ModalNuevoJuguete } from '../components/ModalNuevoJuguete';
import { ModalEditarFotoJuguete } from '../components/ModalEditarFotoJuguete';
import { ModalEditarJuguete } from '../components/ModalEditarJuguete';
import { 
  Search, AlertTriangle, Star, Eye, Heart, 
  CheckCircle2, ShoppingBag, Camera, Pencil, Flame, Sparkles
} from 'lucide-react';

export const CatalogoView = () => {
  const { usuario } = useAuth();
  const { agregarAlCarrito, setBolsaAbierta } = useCart();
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

  const [jugueteSeleccionadoId, setJugueteSeleccionadoId] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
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
        setDeseosSet(new Set(res.datos.map(d => d.juguete_id)));
      }
    } catch (err) {}
  };

  const toggleDeseo = async (jugueteId, e) => {
    e.stopPropagation();
    if (!usuario) {
      alert('Inicia sesión o regístrate en el Club para guardar tus juguetes favoritos.');
      return;
    }

    try {
      const res = await apiFetch('/deseos/toggle', {
        method: 'POST',
        body: JSON.stringify({ juguete_id: jugueteId })
      });

      if (res.exito) {
        setDeseosSet(prev => {
          const nuevo = new Set(prev);
          if (res.datos.en_lista) nuevo.add(jugueteId);
          else nuevo.delete(jugueteId);
          return nuevo;
        });
      }
    } catch (err) {
      alert(err.message || 'Inicia sesión para guardar favoritos.');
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
          const unicas = [...new Set(res.datos.map(j => j.marca).filter(Boolean))].sort();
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
    ? juguetes.filter(j => j.precio_oferta !== null && Number(j.precio_oferta) > 0)
    : juguetes;

  return (
    <div className="space-y-8">
      <CatalogoHeroBanner
        puedeEditarCatalogo={puedeEditarCatalogo}
        onNuevoProductoClick={() => setModalNuevoJugueteAbierto(true)}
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
                  ? 'bg-rose-600 text-white shadow-rose-600/20'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Todas las Categorías
            </button>
            {categorias.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleFiltrarCategoria(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer ${
                  categoriaSeleccionada === cat.id
                    ? 'bg-rose-600 text-white shadow-rose-600/20'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat.nombre} ({cat.total_juguetes})
              </button>
            ))}
          </div>

          <form onSubmit={handleBuscar} className="w-full lg:w-72 relative shrink-0">
            <input
              type="text"
              placeholder="Buscar por nombre, marca o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 shadow-sm"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            <span>Solo Ofertas</span>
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
            <span>Destacados</span>
          </button>

          <select
            value={marcaSeleccionada}
            onChange={(e) => handleFiltrarMarca(e.target.value)}
            className="px-3.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
          >
            <option value="">Todas las Marcas</option>
            {marcasDisponibles.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          {(categoriaSeleccionada || marcaSeleccionada || soloDestacados || soloOfertas || busqueda) && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Limpiar Filtros
            </button>
          )}
        </div>
      </div>

      {cargando ? (
        <div className="text-center py-20 text-slate-500 font-medium text-sm">
          Cargando catálogo en tiempo real desde la base de datos...
        </div>
      ) : juguetesMostrados.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <p className="text-slate-600 font-semibold text-base">No se encontraron productos con los criterios seleccionados.</p>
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
            const tieneOferta = j.precio_oferta !== null && Number(j.precio_oferta) > 0;
            const precioOficial = Number(tieneOferta ? j.precio_oferta : j.precio_venta);

            return (
              <div
                key={j.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between group"
              >
                <div>
                  <div className="h-60 bg-slate-50 relative overflow-hidden flex items-center justify-center p-3 border-b border-slate-100">
                    <img
                      src={j.imagen_portada}
                      alt={j.nombre}
                      className="max-h-full max-w-full object-contain rounded-xl group-hover:scale-105 transition duration-300"
                    />
                    
                    <span className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
                      {j.marca}
                    </span>

                    {puedeEditarCatalogo && (
                      <div className="absolute bottom-3 left-3 flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setJugueteEditarFoto(j); }}
                          title="Cambiar foto del juguete"
                          className="px-2 py-1.5 rounded-xl bg-slate-900/85 hover:bg-rose-600 text-white backdrop-blur-md shadow-md text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Foto</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setJugueteEditarDatos(j); }}
                          title="Editar nombre, precio, oferta o relacionados"
                          className="px-2 py-1.5 rounded-xl bg-slate-900/85 hover:bg-indigo-600 text-white backdrop-blur-md shadow-md text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      </div>
                    )}

                    <button
                      onClick={(e) => toggleDeseo(j.id, e)}
                      title={esDeseado ? 'Quitar de lista de deseos' : 'Guardar en lista de deseos'}
                      className="absolute bottom-3 right-3 p-2 rounded-xl bg-white/90 backdrop-blur-md shadow-md text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    >
                      <Heart className={`w-4 h-4 ${esDeseado ? 'text-rose-600 fill-rose-600' : ''}`} />
                    </button>

                    {j.quiebre_stock === 1 && (
                      <span className="absolute top-3 right-3 bg-amber-500 text-white text-[10px] font-black px-2 py-1 rounded-lg flex items-center space-x-1 shadow-sm">
                        <AlertTriangle className="w-3 h-3" />
                        <span>STOCK CRÍTICO</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{j.categoria_nombre}</span>
                      <span className="font-semibold text-rose-600">{j.edad_recomendada}</span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base line-clamp-1">{j.nombre}</h3>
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

                <div className="p-5 pt-0 border-t border-slate-100 mt-4 flex flex-col space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium">
                        {tieneOferta ? 'Precio Oferta:' : 'Precio Oficial:'}
                      </div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-base font-black text-rose-600">S/ {precioOficial.toFixed(2)}</span>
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
                      onClick={() => { setJugueteSeleccionadoId(j.id); setModalAbierto(true); }}
                      className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Ficha</span>
                    </button>

                    <button
                      onClick={() => { agregarAlCarrito(j, 1); setBolsaAbierta(true); }}
                      disabled={j.stock_actual <= 0}
                      className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-sm shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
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

      <ModalDetalleJuguete
        abierto={modalAbierto}
        alCerrar={() => {
          setModalAbierto(false);
          cargarJuguetes(categoriaSeleccionada, busqueda, marcaSeleccionada, soloDestacados);
        }}
        jugueteId={jugueteSeleccionadoId}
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