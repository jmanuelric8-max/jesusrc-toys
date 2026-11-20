import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../services/api';
import { obtenerDireccionPorCoordenadas } from '../utils/geocoding';
import { BolsaCheckoutFormWeb } from './BolsaCheckoutFormWeb';
import { ModalSelectorMapaWeb } from './ModalSelectorMapaWeb';
import { 
  X, Trash2, Plus, Minus, ShoppingBag, CheckCircle2, 
  AlertCircle, ArrowRight, Lock, UserCheck
} from 'lucide-react';

export const BolsaDrawerWeb = ({ onRequiereLogin }) => {
  const { 
    carrito, bolsaAbierta, setBolsaAbierta, modificarCantidad, 
    removerDelCarrito, vaciarCarrito, subtotal 
  } = useCart();

  const { usuario, refrescarPerfil } = useAuth();
  const { mostrarToast, lanzarConfeti } = useToast();

  const distritos = [
    { nombre: 'Jesús María (Tienda Central)', flete: 0.00, distKm: 0.50, lat: -12.07452800, lng: -77.04944800 },
    { nombre: 'Miraflores', flete: 13.93, distKm: 5.95, lat: -12.12450000, lng: -77.02980000 },
    { nombre: 'San Isidro', flete: 11.50, distKm: 4.30, lat: -12.09690000, lng: -77.03530000 },
    { nombre: 'Santiago de Surco', flete: 16.50, distKm: 7.60, lat: -12.13840000, lng: -76.98180000 },
    { nombre: 'San Miguel', flete: 12.00, distKm: 4.80, lat: -12.07890000, lng: -77.09110000 },
    { nombre: 'Los Olivos', flete: 18.00, distKm: 8.90, lat: -11.99610000, lng: -77.07220000 }
  ];

  const [distritoSeleccionado, setDistritoSeleccionado] = useState(distritos[1]);
  const [fleteCalculado, setFleteCalculado] = useState(13.93);
  const [distanciaKmCalculada, setDistanciaKmCalculada] = useState(5.95);
  const [calculandoFlete, setCalculandoFlete] = useState(false);

  const [direccionExacta, setDireccionExacta] = useState('');
  const [referenciaEntrega, setReferenciaEntrega] = useState('');
  const [modalMapaWebAbierto, setModalMapaWebAbierto] = useState(false);

  const [tipoComprobante, setTipoComprobante] = useState('BOLETA');
  const [metodoPago, setMetodoPago] = useState('YAPE');
  const [numeroOperacion, setNumeroOperacion] = useState('');
  const [voucherUrl, setVoucherUrl] = useState('');
  const [subiendoVoucher, setSubiendoVoucher] = useState(false);

  const [telefonoEmpresa, setTelefonoEmpresa] = useState('+51 956 785 869');
  const [nombreEmpresa, setNombreEmpresa] = useState('JJ Toys');
  const [solesPorPunto, setSolesPorPunto] = useState(0.05);
  const [usarPuntos, setUsarPuntos] = useState(false);

  const [codigoCupon, setCodigoCupon] = useState('');
  const [descuentoCupon, setDescuentoCupon] = useState(0);
  const [mensajeCupon, setMensajeCupon] = useState('');
  const [validandoCupon, setValidandoCupon] = useState(false);

  const [procesando, setProcesando] = useState(false);
  const [pedidoCompletado, setPedidoCompletado] = useState(null);
  const [errorVenta, setErrorVenta] = useState('');

  useEffect(() => {
    if (bolsaAbierta && usuario?.direccion_habitual && !direccionExacta) {
      setDireccionExacta(usuario.direccion_habitual);
    }
    if (bolsaAbierta) {
      apiFetch('/empresa/configuracion')
        .then((res) => {
          if (res.exito && res.datos) {
            if (res.datos.soles_por_punto) setSolesPorPunto(Number(res.datos.soles_por_punto));
            if (res.datos.telefono_contacto) setTelefonoEmpresa(res.datos.telefono_contacto);
            if (res.datos.nombre_comercial || res.datos.razon_social) {
              setNombreEmpresa(res.datos.nombre_comercial || res.datos.razon_social);
            }
          }
        })
        .catch(() => {});
      cotizarFleteDistrito(distritoSeleccionado);
    }
  }, [bolsaAbierta, usuario?.direccion_habitual]);

  if (!bolsaAbierta) return null;

  const cotizarFleteDistrito = async (dist) => {
    setDistritoSeleccionado(dist);
    if (dist.nombre.includes('Tienda Central')) {
      setFleteCalculado(0);
      setDistanciaKmCalculada(0.00);
      return;
    }

    setCalculandoFlete(true);
    try {
      const res = await apiFetch(`/ventas/calcular-flete?lat=${dist.lat}&lng=${dist.lng}`);
      if (res.exito && res.datos) {
        setFleteCalculado(Number(res.datos.total_flete));
        setDistanciaKmCalculada(Number(res.datos.distancia_km));
      } else {
        setFleteCalculado(dist.flete);
        setDistanciaKmCalculada(dist.distKm);
      }
    } catch (e) {
      setFleteCalculado(dist.flete);
      setDistanciaKmCalculada(dist.distKm);
    } finally {
      setCalculandoFlete(false);
    }
  };

  const handleConfirmarMapa = ({ distrito, direccion, lat, lng, distanciaKm, flete }) => {
    setDistritoSeleccionado({
      nombre: distrito,
      flete,
      distKm: distanciaKm,
      lat,
      lng
    });
    setDireccionExacta(direccion);
    setDistanciaKmCalculada(distanciaKm);
    setFleteCalculado(flete);
    setModalMapaWebAbierto(false);
    mostrarToast(`📍 Ubicación fijada: ${distrito} (${distanciaKm} km)`, 'exito');
  };

  const handleDetectarGpsWeb = () => {
    if (!navigator.geolocation) {
      mostrarToast('Tu navegador no soporta geolocalización GPS.', 'aviso');
      return;
    }
    setCalculandoFlete(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const info = await obtenerDireccionPorCoordenadas(lat, lng);
          const res = await apiFetch(`/ventas/calcular-flete?lat=${lat}&lng=${lng}`);
          const flete = res.exito && res.datos ? Number(res.datos.total_flete) : 12.0;
          const distKm = res.exito && res.datos ? Number(res.datos.distancia_km) : 4.5;

          setDistritoSeleccionado({ nombre: info.distrito, flete, distKm, lat, lng });
          setDireccionExacta(info.direccion);
          setDistanciaKmCalculada(distKm);
          setFleteCalculado(flete);
          mostrarToast(`📍 GPS detectado: ${info.distrito} (${distKm} km)`, 'exito');
        } catch (e) {
          mostrarToast('No se pudo calcular el flete GPS.', 'error');
        } finally {
          setCalculandoFlete(false);
        }
      },
      () => {
        setCalculandoFlete(false);
        mostrarToast('Permiso de GPS denegado. Usa el botón "Elegir en Mapa".', 'aviso');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubirVoucher = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      const msg = 'Selecciona una imagen válida para el voucher (JPG, PNG o WEBP).';
      setErrorVenta(msg);
      mostrarToast(msg, 'error');
      return;
    }

    setErrorVenta('');
    setSubiendoVoucher(true);

    try {
      const formData = new FormData();
      formData.append('voucher', archivo);
      const res = await apiFetch('/ventas/subir-voucher', {
        method: 'POST',
        body: formData
      });
      if (res.exito && res.datos?.voucher_url) {
        setVoucherUrl(res.datos.voucher_url);
        mostrarToast('📸 Captura del voucher subida a Cloudinary.', 'exito');
      }
    } catch (err) {
      const msg = err.message || 'No se pudo subir la captura del comprobante.';
      setErrorVenta(msg);
      mostrarToast(msg, 'error');
    } finally {
      setSubiendoVoucher(false);
      if (e.target) e.target.value = '';
    }
  };

  const puntosDisponibles = usuario ? Number(usuario.puntos_club || 0) : 0;
  const montoPostCupon = Math.max(0, subtotal - descuentoCupon);
  const descuentoPuntos = (usuario && usarPuntos && puntosDisponibles > 0)
    ? Math.min(puntosDisponibles * solesPorPunto, montoPostCupon)
    : 0;
  const puntosACanjear = (descuentoPuntos > 0 && solesPorPunto > 0)
    ? Math.ceil(descuentoPuntos / solesPorPunto)
    : 0;

  const flete = carrito.length > 0 ? fleteCalculado : 0;
  const total = Math.max(0, subtotal - descuentoCupon - descuentoPuntos) + flete;

  const handleValidarCupon = async (e) => {
    e.preventDefault();
    if (!codigoCupon.trim()) return;

    setValidandoCupon(true);
    setMensajeCupon('');
    try {
      const res = await apiFetch('/cupones/validar', {
        method: 'POST',
        body: JSON.stringify({
          codigo: codigoCupon.trim().toUpperCase(),
          monto_compra: subtotal
        })
      });

      if (res.exito && res.datos) {
        setDescuentoCupon(Number(res.datos.descuento_soles));
        const txt = `¡Cupón aplicado! Ahorras S/ ${Number(res.datos.descuento_soles).toFixed(2)}`;
        setMensajeCupon(txt);
        lanzarConfeti(true);
        mostrarToast(`🎟️ ${txt}`, 'exito');
      }
    } catch (err) {
      setDescuentoCupon(0);
      const txt = err.message || 'Cupón no válido para esta compra.';
      setMensajeCupon(txt);
      mostrarToast(txt, 'error');
    } finally {
      setValidandoCupon(false);
    }
  };

  const handleConfirmarPedido = async (e) => {
    e.preventDefault();
    if (carrito.length === 0) return;

    if (!usuario) {
      const msg = 'Debes iniciar sesión o crear una cuenta en el Club para completar tu pedido.';
      setErrorVenta(msg);
      mostrarToast(msg, 'aviso');
      if (onRequiereLogin) onRequiereLogin();
      return;
    }

    if (!direccionExacta.trim()) {
      const msg = 'Por favor escribe tu dirección exacta o elígela en el mapa.';
      setErrorVenta(msg);
      mostrarToast(msg, 'aviso');
      return;
    }

    if (metodoPago !== 'EFECTIVO' && !numeroOperacion.trim()) {
      const msg = `Por favor ingresa el número de operación bancaria de tu pago por ${metodoPago}.`;
      setErrorVenta(msg);
      mostrarToast(msg, 'aviso');
      return;
    }

    setErrorVenta('');
    setProcesando(true);

    try {
      const payload = {
        canal_venta: 'WEB',
        tipo_comprobante: tipoComprobante,
        metodo_pago: metodoPago,
        numero_operacion: metodoPago !== 'EFECTIVO' ? `${metodoPago.substring(0, 3)}-WEB-${numeroOperacion.trim()}` : 'CONTRA-ENTREGA',
        voucher_url: metodoPago !== 'EFECTIVO' && voucherUrl ? voucherUrl : null,
        cupon_codigo: descuentoCupon > 0 ? codigoCupon.trim().toUpperCase() : null,
        canjear_puntos: puntosACanjear,
        despacho: {
          direccion: `${distritoSeleccionado.nombre}: ${direccionExacta.trim()}`,
          referencia: referenciaEntrega.trim() || `Pedido Web ${nombreEmpresa}`,
          lat: distritoSeleccionado.lat,
          lng: distritoSeleccionado.lng,
          distancia_km: distanciaKmCalculada,
          flete: flete
        },
        items: carrito.map((item) => ({
          juguete_id: item.id,
          cantidad: item.cantidad
        }))
      };

      const res = await apiFetch('/ventas/crear', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito && res.datos) {
        setPedidoCompletado(res.datos);
        vaciarCarrito();
        setDescuentoCupon(0);
        setCodigoCupon('');
        setNumeroOperacion('');
        setVoucherUrl('');
        setUsarPuntos(false);
        await refrescarPerfil();
        lanzarConfeti(false);
        mostrarToast(`🎉 ¡Pedido ${res.datos.codigo_pedido} emitido con éxito!`, 'exito');
      } else {
        throw new Error(res.mensaje || 'Error al procesar el pedido.');
      }
    } catch (err) {
      const msg = err.message || 'Error al procesar la compra en el servidor.';
      setErrorVenta(msg);
      mostrarToast(msg, 'error');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10">
        <div className="w-screen max-w-md h-[100dvh] bg-white shadow-2xl flex flex-col justify-between">
          
          <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-rose-600 text-white rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 tracking-tight">Mi Bolsa de Compras</h3>
                <span className="text-[11px] text-slate-500 font-medium">{nombreEmpresa}</span>
              </div>
            </div>
            <button
              onClick={() => { setBolsaAbierta(false); setPedidoCompletado(null); }}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {pedidoCompletado ? (
              <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-200 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-lg font-black text-emerald-950">¡Pedido Realizado con Éxito!</h4>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Código de Pedido: <strong className="text-rose-600 font-mono text-sm">{pedidoCompletado.codigo_pedido}</strong></div>
                  <div>Comprobante: <strong className="font-mono">{pedidoCompletado.comprobante_correlativo}</strong></div>
                  <div>Total Liquidado: <strong>S/ {Number(pedidoCompletado.total_pagado).toFixed(2)}</strong></div>
                  <div>Puntos Club Ganados: <strong className="text-emerald-700">+{pedidoCompletado.puntos_ganados} pts</strong></div>
                </div>
                <p className="text-[11px] text-slate-500 pt-2 leading-relaxed">
                  Tu orden ha sido registrada a tu nombre en nuestro almacén central. Puedes ver el estado en la sección <strong>Mis Pedidos</strong>.
                </p>
                <button
                  onClick={() => { setPedidoCompletado(null); setBolsaAbierta(false); }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer"
                >
                  Continuar Comprando
                </button>
              </div>
            ) : carrito.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-3">
                <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-xs font-medium">Tu bolsa de compras está vacía.</p>
                <p className="text-[11px] text-slate-400">Navega por nuestro catálogo y agrega los juguetes que más te gusten.</p>
              </div>
            ) : (
              <>
                {errorVenta && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorVenta}</span>
                  </div>
                )}

                {usuario ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs flex items-center space-x-2 text-emerald-900">
                    <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Comprando como: <strong>{usuario.nombres} {usuario.apellidos}</strong></span>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-1 text-amber-900">
                    <div className="font-bold flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Cuenta requerida para finalizar</span>
                    </div>
                    <p className="text-[11px] text-amber-800">
                      Inicia sesión o regístrate en el Club para emitir la boleta a tu nombre y seguir tu envío.
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Artículos seleccionados:</span>
                  {carrito.map((item) => {
                    const precio = Number(item.precio_oferta || item.precio_venta);
                    return (
                      <div key={item.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center space-x-3">
                        <img src={item.imagen_portada} alt={item.nombre} className="w-14 h-14 object-contain rounded-xl border border-slate-200 bg-white shrink-0 p-1" />
                        <div className="flex-1 min-w-0">
                          <h5 className="font-extrabold text-xs text-slate-900 truncate">{item.nombre}</h5>
                          <div className="text-xs font-black text-rose-600 mt-0.5">S/ {precio.toFixed(2)}</div>
                          <div className="flex items-center space-x-2 mt-2">
                            <button
                              onClick={() => modificarCantidad(item.id, -1)}
                              className="p-1 bg-white hover:bg-slate-200 rounded-lg border border-slate-200 text-slate-600 transition cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-black w-4 text-center">{item.cantidad}</span>
                            <button
                              onClick={() => modificarCantidad(item.id, 1)}
                              className="p-1 bg-white hover:bg-slate-200 rounded-lg border border-slate-200 text-slate-600 transition cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <button
                          onClick={() => removerDelCarrito(item.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                          title="Eliminar de la bolsa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {usuario && (
                  <BolsaCheckoutFormWeb
                    distritos={distritos}
                    distritoSeleccionado={distritoSeleccionado}
                    onSeleccionarDistrito={cotizarFleteDistrito}
                    onAbrirMapaClick={() => setModalMapaWebAbierto(true)}
                    onDetectarGpsClick={handleDetectarGpsWeb}
                    fleteCalculado={flete}
                    calculandoFlete={calculandoFlete}
                    direccionExacta={direccionExacta}
                    setDireccionExacta={setDireccionExacta}
                    referenciaEntrega={referenciaEntrega}
                    setReferenciaEntrega={setReferenciaEntrega}
                    puntosDisponibles={puntosDisponibles}
                    solesPorPunto={solesPorPunto}
                    usarPuntos={usarPuntos}
                    setUsarPuntos={setUsarPuntos}
                    codigoCupon={codigoCupon}
                    setCodigoCupon={setCodigoCupon}
                    descuentoCupon={descuentoCupon}
                    mensajeCupon={mensajeCupon}
                    validandoCupon={validandoCupon}
                    onValidarCupon={handleValidarCupon}
                    tipoComprobante={tipoComprobante}
                    setTipoComprobante={setTipoComprobante}
                    metodoPago={metodoPago}
                    setMetodoPago={setMetodoPago}
                    numeroOperacion={numeroOperacion}
                    setNumeroOperacion={setNumeroOperacion}
                    telefonoEmpresa={telefonoEmpresa}
                    nombreEmpresa={nombreEmpresa}
                    totalAPagar={total}
                    voucherUrl={voucherUrl}
                    subiendoVoucher={subiendoVoucher}
                    onSubirVoucher={handleSubirVoucher}
                  />
                )}
              </>
            )}
          </div>

          {!pedidoCompletado && carrito.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-slate-200 bg-white space-y-3 shrink-0">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal productos:</span>
                  <span className="font-mono">S/ {subtotal.toFixed(2)}</span>
                </div>
                {descuentoCupon > 0 && (
                  <div className="flex justify-between text-rose-600 font-bold">
                    <span>Descuento cupón:</span>
                    <span className="font-mono">- S/ {descuentoCupon.toFixed(2)}</span>
                  </div>
                )}
                {descuentoPuntos > 0 && (
                  <div className="flex justify-between text-amber-700 font-bold">
                    <span>Canje Puntos Club ({puntosACanjear} pts):</span>
                    <span className="font-mono">- S/ {descuentoPuntos.toFixed(2)}</span>
                  </div>
                )}
                {usuario && (
                  <div className="flex justify-between text-slate-500">
                    <span>Flete ({distritoSeleccionado.nombre}):</span>
                    <span className="font-mono font-bold">
                      {calculandoFlete ? '...' : flete === 0 ? 'Gratis' : `S/ ${flete.toFixed(2)}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t">
                  <span>{usuario ? 'TOTAL A PAGAR:' : 'SUBTOTAL:'}</span>
                  <span className="font-mono text-rose-600">S/ {(usuario ? total : subtotal).toFixed(2)}</span>
                </div>
              </div>

              {usuario ? (
                <button
                  onClick={handleConfirmarPedido}
                  disabled={procesando || subiendoVoucher}
                  className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <span>{procesando ? 'Procesando Pedido...' : 'Confirmar Pedido y Enviar'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { if (onRequiereLogin) onRequiereLogin(); }}
                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-rose-400" />
                  <span>Iniciar Sesión o Registrarme para Comprar</span>
                </button>
              )}
            </div>
          )}

        </div>
      </div>

      <ModalSelectorMapaWeb
        abierto={modalMapaWebAbierto}
        latInicial={distritoSeleccionado.lat}
        lngInicial={distritoSeleccionado.lng}
        alCerrar={() => setModalMapaWebAbierto(false)}
        alConfirmarUbicacion={handleConfirmarMapa}
      />
    </div>
  );
};