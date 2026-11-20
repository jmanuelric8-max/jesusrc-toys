import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { 
  X, Star, ShieldCheck, MessageSquare, Send, 
  Sparkles, ShoppingBag, Plus, Minus, Lock, ZoomIn, MessageCircle, ArrowRight
} from 'lucide-react';

export const ModalDetalleJuguete = ({
  abierto,
  alCerrar,
  jugueteId,
  alConsultarEnChat,
  alSeleccionarRelacionado
}) => {
  const { usuario } = useAuth();
  const { agregarAlCarrito, setBolsaAbierta } = useCart();
  const { mostrarToast } = useToast();
  const contenedorModalRef = useRef(null);

  const [juguete, setJuguete] = useState(null);
  const [resenasData, setResenasData] = useState({ promedio: 5.0, total_opiniones: 0, resenas: [] });
  const [cargando, setCargando] = useState(true);
  const [cantidad, setCantidad] = useState(1);

  const [lupa, setLupa] = useState({ activo: false, x: 50, y: 50 });

  const [estrellasSeleccionadas, setEstrellasSeleccionadas] = useState(5);
  const [hoverEstrellas, setHoverEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviandoResena, setEnviandoResena] = useState(false);

  useEffect(() => {
    if (!abierto || !jugueteId) return;
    setCantidad(1);
    setLupa({ activo: false, x: 50, y: 50 });
    if (contenedorModalRef.current) {
      contenedorModalRef.current.scrollTop = 0;
    }
    cargarDetalle();
    cargarResenas();
  }, [abierto, jugueteId]);

  const cargarDetalle = async () => {
    setCargando(true);
    try {
      const res = await apiFetch(`/juguetes/detalle?id=${jugueteId}`);
      if (res.exito) setJuguete(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const cargarResenas = async () => {
    try {
      const res = await apiFetch(`/resenas?juguete_id=${jugueteId}`);
      if (res.exito) setResenasData(res.datos);
    } catch (err) {}
  };

  const handleEnviarResena = async (e) => {
    e.preventDefault();
    if (!usuario || !comentario.trim()) return;

    setEnviandoResena(true);
    try {
      const res = await apiFetch('/resenas', {
        method: 'POST',
        body: JSON.stringify({
          juguete_id: jugueteId,
          calificacion: estrellasSeleccionadas,
          comentario: comentario.trim()
        })
      });

      if (res.exito) {
        mostrarToast('⭐ ¡Gracias por tu opinión! Tu reseña fue publicada.', 'exito');
        setComentario('');
        cargarResenas();
      }
    } catch (err) {
      mostrarToast(err.message || 'Error al enviar reseña.', 'error');
    } finally {
      setEnviandoResena(false);
    }
  };

  const handleConsultarChat = () => {
    if (!usuario) {
      mostrarToast('Inicia sesión o crea una cuenta para conversar por chat con un asesor.', 'aviso');
      return;
    }
    if (!juguete) return;

    const precio = Number(juguete.precio_oferta || juguete.precio_venta).toFixed(2);
    const mensajeAutogenerado = `¡Hola! Deseo consultar sobre el juguete *${juguete.nombre}* (${juguete.marca}, SKU: ${juguete.codigo_sku}) con precio de S/ ${precio}. ¿Tienen stock disponible para entrega inmediata?`;

    sessionStorage.setItem('chat_borrador_mensaje', mensajeAutogenerado);
    alCerrar();

    if (alConsultarEnChat) {
      alConsultarEnChat(mensajeAutogenerado);
    } else {
      mostrarToast('💬 Consulta cargada en el chat con la tienda.', 'info');
    }
  };

  if (!abierto) return null;

  const tieneOferta = juguete && juguete.precio_oferta !== null && Number(juguete.precio_oferta) > 0;
  const precioOficial = juguete ? Number(tieneOferta ? juguete.precio_oferta : juguete.precio_venta) : 0;
  const descuentoPct =
    tieneOferta && Number(juguete.precio_venta) > 0
      ? Math.round((1 - Number(juguete.precio_oferta) / Number(juguete.precio_venta)) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in"
      onClick={alCerrar}
    >
      <div
        ref={contenedorModalRef}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-8 shadow-2xl border border-slate-200 relative space-y-6"
      >
        
        <button
          onClick={alCerrar}
          className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition absolute top-4 right-4 sm:top-5 sm:right-5 z-10 cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>

        {cargando ? (
          <div className="text-center py-20 text-xs text-slate-500 font-semibold">
            Cargando ficha técnica y opiniones verificadas...
          </div>
        ) : juguete ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-center">
              {/* Foto con Lupa Interactiva HD */}
              <div
                className="h-60 sm:h-80 md:h-96 bg-slate-50 rounded-3xl overflow-hidden relative border border-slate-200 flex items-center justify-center p-4 sm:p-5 cursor-zoom-in"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientX - rect.left) / rect.width) * 100;
                  const y = ((e.clientY - rect.top) / rect.height) * 100;
                  setLupa({ activo: true, x, y });
                }}
                onMouseLeave={() => setLupa({ activo: false, x: 50, y: 50 })}
              >
                <img
                  src={juguete.imagen_portada}
                  alt={juguete.nombre}
                  className="max-h-full max-w-full object-contain rounded-2xl transition-transform duration-150 ease-out pointer-events-none"
                  style={{
                    transform: lupa.activo ? 'scale(2.15)' : 'scale(1)',
                    transformOrigin: `${lupa.x}% ${lupa.y}%`
                  }}
                />
                <span className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-slate-900/85 backdrop-blur-md text-white text-[11px] sm:text-xs font-bold px-3 py-1 rounded-xl">
                  {juguete.marca}
                </span>

                {tieneOferta && descuentoPct > 0 && (
                  <span className="absolute top-3 right-12 sm:top-4 sm:right-4 bg-rose-600 text-white text-[11px] sm:text-xs font-black px-3 py-1 rounded-xl shadow-md">
                    -{descuentoPct}% OFF
                  </span>
                )}

                <span className="hidden sm:flex absolute bottom-3 right-3 bg-slate-900/75 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-xl items-center space-x-1 pointer-events-none">
                  <ZoomIn className="w-3.5 h-3.5 text-rose-400" />
                  <span>{lupa.activo ? 'Lupa HD 2.1x' : 'Pasa el mouse para zoom'}</span>
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                    {juguete.categoria_nombre}
                  </span>
                  <span className="text-slate-500 font-semibold">• {juguete.edad_recomendada}</span>
                  <span className="text-[11px] font-mono text-slate-400">• SKU: {juguete.codigo_sku}</span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  {juguete.nombre}
                </h2>

                <div className="flex items-center space-x-2">
                  <div className="flex text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= Math.round(resenasData.promedio) ? 'fill-amber-400' : 'text-slate-200'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-black text-slate-800 font-mono">
                    {resenasData.promedio} / 5.0
                  </span>
                  <span className="text-xs text-slate-400">
                    ({resenasData.total_opiniones} opiniones)
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {juguete.descripcion}
                </p>

                <div className="pt-3 border-t flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-400 font-semibold block">
                      {tieneOferta ? 'Precio Oferta Exclusiva:' : 'Precio Oficial:'}
                    </span>
                    <div className="flex items-baseline space-x-2">
                      <span className="text-2xl font-black text-rose-600 font-mono">
                        S/ {precioOficial.toFixed(2)}
                      </span>
                      {tieneOferta && (
                        <span className="text-sm text-slate-400 line-through font-mono">
                          S/ {Number(juguete.precio_venta).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 font-semibold block">Stock Disponible:</span>
                    <span className={`text-xs font-extrabold ${juguete.stock_actual <= juguete.stock_minimo ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {juguete.stock_actual} un. en almacén
                    </span>
                  </div>
                </div>

                {/* Acciones: Cantidad + Comprar + Consultar por Chat */}
                <div className="pt-2 space-y-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                    <div className="flex items-center justify-center space-x-3 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                      <button
                        onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                        className="p-1.5 bg-white hover:bg-slate-200 rounded-lg transition cursor-pointer text-slate-700"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-black">{cantidad}</span>
                      <button
                        onClick={() => setCantidad(Math.min(juguete.stock_actual, cantidad + 1))}
                        className="p-1.5 bg-white hover:bg-slate-200 rounded-lg transition cursor-pointer text-slate-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        agregarAlCarrito(juguete, cantidad);
                        mostrarToast(`🛍️ ${cantidad}x "${juguete.nombre}" agregado a tu bolsa`, 'exito');
                        alCerrar();
                        setBolsaAbierta(true);
                      }}
                      disabled={juguete.stock_actual <= 0}
                      className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>{juguete.stock_actual <= 0 ? 'Sin Stock' : 'Agregar a Mi Bolsa'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleConsultarChat}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 cursor-pointer shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Consultar este juguete por Chat</span>
                  </button>
                </div>

              </div>
            </div>

            {juguete.venta_cruzada && juguete.venta_cruzada.length > 0 && (
              <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 space-y-3">
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>Productos Frecuentemente Comprados Juntos</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {juguete.venta_cruzada.map((rel) => (
                    <div
                      key={rel.id}
                      onClick={() => {
                        if (alSeleccionarRelacionado) {
                          alSeleccionarRelacionado(rel.id);
                        }
                      }}
                      className={`flex items-center space-x-3 bg-white p-3 rounded-2xl border border-slate-200 transition ${
                        alSeleccionarRelacionado ? 'cursor-pointer hover:border-rose-300 hover:shadow-md' : ''
                      }`}
                    >
                      <img src={rel.imagen_portada} alt={rel.nombre} className="w-14 h-14 object-contain rounded-xl bg-slate-50 p-1 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] text-rose-600 font-bold uppercase">{rel.marca}</div>
                        <div className="text-xs font-bold text-slate-900 line-clamp-1">{rel.nombre}</div>
                        <div className="text-xs font-black text-slate-800 font-mono mt-0.5">
                          S/ {Number(rel.precio_oferta || rel.precio_venta).toFixed(2)}
                        </div>
                      </div>
                      {alSeleccionarRelacionado && (
                        <span className="text-[11px] font-bold text-rose-600 flex items-center space-x-0.5 shrink-0">
                          <span>Ver</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t pt-6 space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5 text-rose-600" />
                  <span>Calificaciones y Opiniones Verificadas</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Opiniones reales de clientes que han adquirido este producto.</p>
              </div>

              {usuario ? (
                <form onSubmit={handleEnviarResena} className="bg-slate-50 p-4 sm:p-5 rounded-3xl border border-slate-100 space-y-3">
                  <span className="text-xs font-extrabold text-slate-800 block">
                    ¿Cómo calificarías este juguete? Selecciona tus estrellas:
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex space-x-1 cursor-pointer">
                      {[1, 2, 3, 4, 5].map((estrella) => (
                        <button
                          key={estrella}
                          type="button"
                          onClick={() => setEstrellasSeleccionadas(estrella)}
                          onMouseEnter={() => setHoverEstrellas(estrella)}
                          onMouseLeave={() => setHoverEstrellas(0)}
                          className="p-1 text-amber-400 hover:scale-110 transition cursor-pointer"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              estrella <= (hoverEstrellas || estrellasSeleccionadas)
                                ? 'fill-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-xs font-black text-slate-800 font-mono">
                      {hoverEstrellas || estrellasSeleccionadas} de 5 Estrellas
                    </span>
                  </div>

                  <textarea
                    rows="2"
                    required
                    placeholder="Comparte tu experiencia con la calidad del producto, acabados y empaque..."
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    className="w-full p-3 bg-white border border-slate-200 rounded-2xl text-xs leading-relaxed"
                  />

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={enviandoResena || !comentario.trim()}
                      className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/20 disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{enviandoResena ? 'Publicando...' : 'Publicar Mi Calificación'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 font-bold flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Inicia sesión o regístrate en el Club para publicar tu calificación sobre este juguete.</span>
                </div>
              )}

              <div className="space-y-3">
                {resenasData.resenas.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-2xl">
                    Aún no hay opiniones registradas para este juguete. ¡Sé el primero en calificarlo!
                  </div>
                ) : (
                  resenasData.resenas.map((r) => (
                    <div key={r.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{r.cliente_nombre}</span>
                          <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-bold flex items-center space-x-1 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Compra Verificada</span>
                          </span>
                        </div>
                        <div className="flex text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${s <= r.calificacion ? 'fill-amber-400' : 'text-slate-200'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{r.comentario}</p>
                      <div className="text-[10px] text-slate-400 font-mono">{r.created_at}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        ) : null}

      </div>
    </div>
  );
};