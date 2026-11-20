import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import confetti from 'canvas-confetti';
import { useToast } from '../context/ToastContext';
import { ModalEscanerPos } from '../components/ModalEscanerPos';
import { ModalTicketPos } from '../components/ModalTicketPos';
import { ModalProformaPos } from '../components/ModalProformaPos';
import { ModalRegistroClientePos } from '../components/ModalRegistroClientePos';
import { 
  Barcode, Search, Plus, Minus, CreditCard, 
  Banknote, Smartphone, Camera, FileText, UserPlus 
} from 'lucide-react';

export const PosView = () => {
  const { mostrarToast } = useToast();

  const [catalogo, setCatalogo] = useState([]);
  const [empresa, setEmpresa] = useState(null);
  const [carrito, setCarrito] = useState([]);
  const [codigoBarras, setCodigoBarras] = useState('');
  const [dniBusqueda, setDniBusqueda] = useState('');
  const [cliente, setCliente] = useState(null);
  const [clienteNoEncontrado, setClienteNoEncontrado] = useState(false);

  const [tipoComprobante, setTipoComprobante] = useState('BOLETA');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [numeroOperacion, setNumeroOperacion] = useState('');
  const [codigoCupon, setCodigoCupon] = useState('');
  const [descuentoCupon, setDescuentoCupon] = useState(0);
  const [usarPuntos, setUsarPuntos] = useState(false);
  const [cargandoVenta, setCargandoVenta] = useState(false);
  const [ticketEmitido, setTicketEmitido] = useState(null);
  const [proformaEmitida, setProformaEmitida] = useState(null);

  const [modalCamaraAbierto, setModalCamaraAbierto] = useState(false);

  const [modalRegistroRapidoAbierto, setModalRegistroRapidoAbierto] = useState(false);
  const [regNombres, setRegNombres] = useState('');
  const [regApellidos, setRegApellidos] = useState('');
  const [regTelefono, setRegTelefono] = useState('');
  const [guardandoClienteRapido, setGuardandoClienteRapido] = useState(false);
  const [errorRegistroRapido, setErrorRegistroRapido] = useState('');

  useEffect(() => {
    apiFetch('/juguetes').then((res) => {
      if (res.exito) setCatalogo(res.datos);
    });
    apiFetch('/empresa/configuracion').then((res) => {
      if (res.exito) setEmpresa(res.datos);
    });
  }, []);

  const reproducirBip = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.09);
    } catch {}
  };

  const handleDetectarCodigo = async (codigoRaw) => {
    const codigo = String(codigoRaw || '').trim();
    if (!codigo) return;

    reproducirBip();

    if (codigo.includes('|')) {
      const partes = codigo.split('|');
      const doc = partes[0].trim();
      try {
        const res = await apiFetch(`/clientes/buscar-documento?doc=${encodeURIComponent(doc)}`);
        if (res.exito && res.datos) {
          setCliente(res.datos);
          setDniBusqueda(doc);
          setClienteNoEncontrado(false);
          setModalCamaraAbierto(false);
          mostrarToast(`👑 Cliente VIP vinculado por QR: ${res.datos.nombres} (${res.datos.nivel_fidelidad})`, 'exito');
          return;
        }
      } catch {}
    }

    const producto = catalogo.find(
      (j) => j.codigo_barras === codigo || j.codigo_sku.toUpperCase() === codigo.toUpperCase()
    );

    if (producto) {
      agregarAlCarrito(producto);
      mostrarToast(`📦 ${producto.nombre} agregado a la venta`, 'exito');
      return;
    }

    if (/^[0-9]{8}$/.test(codigo)) {
      try {
        const res = await apiFetch(`/clientes/buscar-documento?doc=${codigo}`);
        if (res.exito && res.datos) {
          setCliente(res.datos);
          setDniBusqueda(codigo);
          setClienteNoEncontrado(false);
          setModalCamaraAbierto(false);
          mostrarToast(`👤 Cliente identificado: ${res.datos.nombres}`, 'exito');
          return;
        }
      } catch {}
    }

    mostrarToast(`Código "${codigo}" no registrado en productos ni clientes.`, 'aviso');
  };

  const agregarPorCodigoManual = (e) => {
    e.preventDefault();
    if (!codigoBarras.trim()) return;
    handleDetectarCodigo(codigoBarras.trim());
    setCodigoBarras('');
  };

  const agregarAlCarrito = (producto) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        if (existe.cantidad >= producto.stock_actual) {
          mostrarToast(`Stock insuficiente. Solo quedan ${producto.stock_actual} unidades.`, 'aviso');
          return prev;
        }
        return prev.map((item) =>
          item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      if (producto.stock_actual <= 0) {
        mostrarToast('Este producto no cuenta con unidades disponibles en almacén.', 'aviso');
        return prev;
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
    reproducirBip();
  };

  const modificarCantidad = (id, delta) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nuevaCant = item.cantidad + delta;
            if (nuevaCant <= 0) return null;
            if (nuevaCant > item.stock_actual) {
              mostrarToast('Stock máximo alcanzado.', 'aviso');
              return item;
            }
            return { ...item, cantidad: nuevaCant };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const buscarCliente = async (e) => {
    e.preventDefault();
    setClienteNoEncontrado(false);
    if (!dniBusqueda.trim()) return;

    try {
      const res = await apiFetch(`/clientes/buscar-documento?doc=${dniBusqueda.trim()}`);
      if (res.exito && res.datos) {
        setCliente(res.datos);
        setClienteNoEncontrado(false);
      }
    } catch (err) {
      setCliente(null);
      setClienteNoEncontrado(true);
    }
  };

  const handleGuardarClienteRapido = async (e) => {
    e.preventDefault();
    setErrorRegistroRapido('');
    setGuardandoClienteRapido(true);

    try {
      const dniLimpio = dniBusqueda.trim();
      const payload = {
        nombres: regNombres.trim(),
        apellidos: regApellidos.trim(),
        numero_documento: dniLimpio,
        telefono: regTelefono.trim(),
        email: `cliente.${dniLimpio}@jesusrc-toys.com`,
        password: `Club${dniLimpio}`
      };

      const res = await apiFetch('/auth/registro-cliente', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito && res.datos) {
        setCliente({
          id: res.datos.usuario.cliente_id,
          nombres: res.datos.usuario.nombres,
          apellidos: res.datos.usuario.apellidos,
          numero_documento: dniLimpio,
          puntos_club: 50
        });
        setClienteNoEncontrado(false);
        setModalRegistroRapidoAbierto(false);
        setRegNombres('');
        setRegApellidos('');
        setRegTelefono('');
        mostrarToast(`¡Cliente ${payload.nombres} registrado con 50 Puntos de bienvenida!`, 'exito');
      }
    } catch (err) {
      setErrorRegistroRapido(err.message || 'Error al registrar cliente.');
    } finally {
      setGuardandoClienteRapido(false);
    }
  };

  const subtotalVenta = carrito.reduce(
    (sum, item) => sum + Number(item.precio_oferta || item.precio_venta) * item.cantidad,
    0
  );
  const solesPorPunto = Number(empresa?.soles_por_punto || 0.05);
  const puntosDisponibles = cliente ? Number(cliente.puntos_club) : 0;
  const descuentoPuntos =
    usarPuntos && cliente
      ? Math.min(puntosDisponibles * solesPorPunto, subtotalVenta - descuentoCupon)
      : 0;
  const totalPagar = Math.max(0, subtotalVenta - descuentoCupon - descuentoPuntos);
  const vuelto =
    metodoPago === 'EFECTIVO' && Number(montoRecibido) >= totalPagar
      ? Number(montoRecibido) - totalPagar
      : 0;

  const emitirProforma = () => {
    if (carrito.length === 0) {
      mostrarToast('Agregue al menos un producto para emitir la cotización.', 'aviso');
      return;
    }
    const correlativoCotizacion = 'COT-2026-' + String(Math.floor(Math.random() * 90000) + 10000);
    setProformaEmitida({
      codigo: correlativoCotizacion,
      cliente: cliente ? `${cliente.nombres} ${cliente.apellidos}` : 'CLIENTE INSTITUCIONAL / B2B',
      documento: cliente ? cliente.numero_documento : 'RUC / DNI PENDIENTE',
      items: [...carrito],
      subtotal: subtotalVenta,
      igv: subtotalVenta * 0.18,
      total: subtotalVenta * 1.18,
      fecha: new Date().toLocaleDateString(),
      validez: '15 días calendario conforme a políticas comerciales'
    });
  };

  const procesarVenta = async () => {
    if (carrito.length === 0) {
      mostrarToast('La bolsa POS se encuentra vacía.', 'aviso');
      return;
    }
    if (metodoPago === 'EFECTIVO' && Number(montoRecibido) < totalPagar) {
      mostrarToast('El monto recibido es menor al total a pagar.', 'aviso');
      return;
    }
    if (['YAPE', 'PLIN', 'TARJETA_POS'].includes(metodoPago) && !numeroOperacion.trim()) {
      mostrarToast('Ingrese el número de operación bancario / voucher.', 'aviso');
      return;
    }

    setCargandoVenta(true);
    try {
      const payload = {
        canal_venta: 'POS',
        tipo_comprobante: tipoComprobante,
        cliente_id: cliente ? cliente.id : null,
        metodo_pago: metodoPago,
        numero_operacion: numeroOperacion,
        cupon_codigo: descuentoCupon > 0 ? codigoCupon : null,
        canjear_puntos: usarPuntos && cliente ? Math.ceil(descuentoPuntos / solesPorPunto) : 0,
        items: carrito.map((item) => ({ juguete_id: item.id, cantidad: item.cantidad }))
      };

      const res = await apiFetch('/ventas/crear', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        confetti({ particleCount: 130, spread: 75, origin: { y: 0.6 } });

        setTicketEmitido({
          comprobante: res.datos.comprobante_correlativo,
          codigo_pedido: res.datos.codigo_pedido,
          tipo: tipoComprobante,
          cliente: cliente ? `${cliente.nombres} ${cliente.apellidos}` : 'CLIENTE VARIOS',
          documento: cliente ? cliente.numero_documento : '00000000',
          items: [...carrito],
          subtotal: subtotalVenta,
          descuento: descuentoCupon + descuentoPuntos,
          total: totalPagar,
          metodo: metodoPago,
          fecha: new Date().toLocaleString(),
          puntos_ganados: res.datos.puntos_ganados
        });

        setCarrito([]);
        setCliente(null);
        setDniBusqueda('');
        setCodigoCupon('');
        setDescuentoCupon(0);
        setMontoRecibido('');
        setNumeroOperacion('');
        setUsarPuntos(false);

        apiFetch('/juguetes').then((r) => r.exito && setCatalogo(r.datos));
      }
    } catch (err) {
      mostrarToast(err.message || 'Error procesando la venta POS.', 'error');
    } finally {
      setCargandoVenta(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de Entrada de Código de Barras y Cámara */}
      <div className="bg-slate-900 text-white p-4 sm:p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-rose-600 rounded-2xl shadow-lg shadow-rose-600/30 shrink-0">
            <Barcode className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black tracking-tight">Terminal Punto de Venta (POS)</h2>
            <p className="text-xs text-slate-400">Escaneo óptico por lector láser, teclado o cámara web</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <form onSubmit={agregarPorCodigoManual} className="flex-1 md:w-80 flex space-x-2">
            <input
              type="text"
              placeholder="Escanear código de barras o SKU..."
              value={codigoBarras}
              onChange={(e) => setCodigoBarras(e.target.value)}
              className="flex-1 min-w-0 px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 font-mono"
              autoFocus
            />
            <button type="submit" className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 rounded-xl text-xs font-bold transition cursor-pointer shrink-0">
              Agregar
            </button>
          </form>

          <button
            type="button"
            onClick={() => setModalCamaraAbierto(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 shrink-0 shadow-md cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Escanear con Cámara</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Catálogo Rápido */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-800">Selección Rápida de Catálogo</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[360px] lg:max-h-[500px] overflow-y-auto pr-1 sm:pr-2">
            {catalogo.map((j) => (
              <div
                key={j.id}
                onClick={() => agregarAlCarrito(j)}
                className="toy-card-elevate p-3 rounded-2xl border border-slate-100 cursor-pointer transition flex flex-col justify-between bg-slate-50/50 group"
              >
                <div className="h-24 bg-white rounded-xl overflow-hidden mb-2 flex items-center justify-center p-1">
                  <img src={j.imagen_portada} alt={j.nombre} className="h-full object-contain group-hover:scale-105 transition" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">{j.marca}</div>
                  <div className="text-xs font-bold text-slate-800 line-clamp-1">{j.nombre}</div>
                  <div className="text-xs font-black text-slate-900 font-mono mt-1">S/ {Number(j.precio_oferta || j.precio_venta).toFixed(2)}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Stock: {j.stock_actual} un.</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Panel de Cobro y Facturación */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Vincular Cliente (DNI / QR VIP)</label>
              <form onSubmit={buscarCliente} className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Ej: 72345678"
                  value={dniBusqueda}
                  onChange={(e) => { setDniBusqueda(e.target.value); setClienteNoEncontrado(false); }}
                  className="flex-1 min-w-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
                <button type="submit" className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer shrink-0">
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {cliente && (
                <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs flex items-center justify-between animate-in fade-in">
                  <div className="min-w-0 pr-2">
                    <span className="font-bold text-slate-900 block truncate">{cliente.nombres} {cliente.apellidos}</span>
                    <span className="text-rose-600 font-extrabold text-[11px]">Puntos Club: {cliente.puntos_club} pts</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUsarPuntos(!usarPuntos)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer shrink-0 ${usarPuntos ? 'bg-rose-600 text-white' : 'bg-white text-slate-700 border'}`}
                  >
                    {usarPuntos ? 'Canjeando' : 'Canjear'}
                  </button>
                </div>
              )}

              {clienteNoEncontrado && (
                <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs animate-in fade-in">
                  <div className="text-amber-800 font-medium">DNI <strong className="font-mono">{dniBusqueda}</strong> no registrado.</div>
                  <button
                    type="button"
                    onClick={() => { setModalRegistroRapidoAbierto(true); setRegNombres(''); setRegApellidos(''); setRegTelefono(''); }}
                    className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1 transition cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Registrar Cliente Rápido en Caja</span>
                  </button>
                </div>
              )}
            </div>

            <div className="border border-slate-100 rounded-2xl p-3 bg-slate-50/50 max-h-48 overflow-y-auto space-y-2">
              {carrito.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">Escanee o seleccione productos</div>
              ) : (
                carrito.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs bg-white p-2 rounded-xl shadow-xs border border-slate-100">
                    <div className="flex-1 pr-2 min-w-0">
                      <div className="font-bold text-slate-800 line-clamp-1">{item.nombre}</div>
                      <div className="text-slate-400 text-[11px] font-mono">S/ {Number(item.precio_oferta || item.precio_venta).toFixed(2)} c/u</div>
                    </div>
                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button onClick={() => modificarCantidad(item.id, -1)} className="p-1 hover:bg-slate-100 rounded cursor-pointer"><Minus className="w-3 h-3 text-slate-600" /></button>
                      <span className="font-bold w-4 text-center">{item.cantidad}</span>
                      <button onClick={() => modificarCantidad(item.id, 1)} className="p-1 hover:bg-slate-100 rounded cursor-pointer"><Plus className="w-3 h-3 text-slate-600" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Comprobante</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['BOLETA', 'FACTURA', 'TICKET_POS'].map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => setTipoComprobante(tipo)}
                    className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${tipoComprobante === tipo ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {tipo.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Método de Pago</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-1">
                {[
                  { id: 'EFECTIVO', icon: Banknote },
                  { id: 'TARJETA_POS', icon: CreditCard },
                  { id: 'YAPE', icon: Smartphone },
                  { id: 'PLIN', icon: Smartphone },
                ].map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMetodoPago(id)}
                    className={`py-2 rounded-xl text-[10px] font-bold flex flex-col items-center justify-center space-y-1 transition cursor-pointer ${metodoPago === id ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{id.replace('_POS', '')}</span>
                  </button>
                ))}
              </div>
            </div>

            {metodoPago === 'EFECTIVO' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Monto Entregado por Cliente (S/)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={montoRecibido}
                  onChange={(e) => setMontoRecibido(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 font-mono"
                />
                {vuelto > 0 && (
                  <div className="mt-1 text-xs font-black text-emerald-600 font-mono">
                    Vuelto a Entregar: S/ {vuelto.toFixed(2)}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nº Operación Bancario / Voucher</label>
                <input
                  type="text"
                  placeholder="Ej: OP-9812401"
                  value={numeroOperacion}
                  onChange={(e) => setNumeroOperacion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Subtotal:</span>
              <span className="font-mono">S/ {subtotalVenta.toFixed(2)}</span>
            </div>
            {descuentoCupon > 0 && (
              <div className="flex justify-between text-xs text-rose-600 font-bold">
                <span>Cupón Descuento:</span>
                <span className="font-mono">- S/ {descuentoCupon.toFixed(2)}</span>
              </div>
            )}
            {descuentoPuntos > 0 && (
              <div className="flex justify-between text-xs text-rose-600 font-bold">
                <span>Canje Puntos Club:</span>
                <span className="font-mono">- S/ {descuentoPuntos.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-dashed">
              <span>TOTAL A COBRAR:</span>
              <span className="font-mono">S/ {totalPagar.toFixed(2)}</span>
            </div>

            <button
              onClick={procesarVenta}
              disabled={cargandoVenta || carrito.length === 0}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 mt-2 cursor-pointer"
            >
              {cargandoVenta ? 'Emitiendo Comprobante...' : 'Cobrar & Emitir Ticket'}
            </button>

            <button
              onClick={emitirProforma}
              disabled={carrito.length === 0}
              type="button"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-slate-600" />
              <span>Emitir Proforma B2B (Sin descontar stock)</span>
            </button>
          </div>
        </div>
      </div>

      <ModalEscanerPos
        abierto={modalCamaraAbierto}
        catalogo={catalogo}
        alCerrar={() => setModalCamaraAbierto(false)}
        alDetectarCodigo={handleDetectarCodigo}
      />

      <ModalTicketPos
        ticket={ticketEmitido}
        empresa={empresa}
        onCerrar={() => setTicketEmitido(null)}
      />

      <ModalProformaPos
        proforma={proformaEmitida}
        onCerrar={() => setProformaEmitida(null)}
      />

      <ModalRegistroClientePos
        abierto={modalRegistroRapidoAbierto}
        dniBusqueda={dniBusqueda}
        regNombres={regNombres}
        setRegNombres={setRegNombres}
        regApellidos={regApellidos}
        setRegApellidos={setRegApellidos}
        regTelefono={regTelefono}
        setRegTelefono={setRegTelefono}
        guardando={guardandoClienteRapido}
        error={errorRegistroRapido}
        onCerrar={() => setModalRegistroRapidoAbierto(false)}
        onSubmit={handleGuardarClienteRapido}
      />
    </div>
  );
};