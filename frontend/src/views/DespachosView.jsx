import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { MapaRutaModal } from '../components/MapaRutaModal';
import { ModalAsignarRepartidor } from '../components/ModalAsignarRepartidor';
import { Truck, MapPin, Send, Map, UserCheck } from 'lucide-react';

export const DespachosView = () => {
  const [despachos, setDespachos] = useState([]);
  const [empresa, setEmpresa] = useState(null);
  const [despachoSeleccionado, setDespachoSeleccionado] = useState(null);
  const [modalMapaAbierto, setModalMapaAbierto] = useState(false);
  const [despachoAsignar, setDespachoAsignar] = useState(null);
  const [guardandoAsignacion, setGuardandoAsignacion] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [resDespachos, resEmpresa] = await Promise.all([
        apiFetch('/ventas/despachos'),
        apiFetch('/empresa/configuracion')
      ]);

      if (resDespachos.exito) setDespachos(resDespachos.datos);
      if (resEmpresa.exito) setEmpresa(resEmpresa.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const cambiarEstado = async (despachoId, nuevoEstado, repartidor = undefined, telRepartidor = undefined) => {
    setGuardandoAsignacion(true);
    try {
      const payload = { despacho_id: despachoId, nuevo_estado: nuevoEstado };
      if (repartidor !== undefined) payload.repartidor_asignado = repartidor;
      if (telRepartidor !== undefined) payload.telefono_repartidor = telRepartidor;

      const res = await apiFetch('/ventas/cambiar-estado-despacho', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      if (res.exito) {
        setDespachoAsignar(null);
        cargarDatos();
      }
    } catch (err) {
      alert(err.message || 'Error al actualizar despacho.');
    } finally {
      setGuardandoAsignacion(false);
    }
  };

  const abrirMapa = (d) => {
    setDespachoSeleccionado(d);
    setModalMapaAbierto(true);
  };

  const abrirWhatsApp = (d) => {
    const telefono = d.cliente_telefono ? d.cliente_telefono.replace(/[^0-9]/g, '') : '991223344';
    const infoCourier = d.repartidor_asignado
      ? `\nRepartidor asignado: ${d.repartidor_asignado} (${d.telefono_repartidor || ''}).`
      : '';
    const mensaje = encodeURIComponent(
      `¡Hola ${d.cliente_nombre}! Te saludamos de ${empresa?.nombre_comercial || 'Jesús RC Toys'}.\n` +
      `Te informamos que tu pedido ${d.codigo_pedido} con flete a ${d.direccion_destino} se encuentra en estado: ${d.estado_envio}.\n` +
      `Distancia geodésica de reparto: ${d.distancia_km} km.${infoCourier}\n` +
      `¡Gracias por tu preferencia!`
    );
    window.open(`https://wa.me/51${telefono}?text=${mensaje}`, '_blank');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Truck className="w-7 h-7 text-rose-600" />
            <span>Monitoreo Logístico y Despachos Geodésicos</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Asignación de motorizados, mapas interactivos GPS y notificación directa al cliente por WhatsApp.
          </p>
        </div>
        <button
          onClick={cargarDatos}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
        >
          Actualizar Rutas
        </button>
      </div>

      {cargando ? (
        <div className="text-center py-16 text-xs text-slate-500 font-semibold">
          Consultando rutas logísticas en la base de datos...
        </div>
      ) : despachos.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <p className="text-sm text-slate-500 font-medium">No hay despachos registrados pendientes.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {despachos.map((d) => (
            <div
              key={d.despacho_id}
              className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                <div className="flex items-center space-x-3">
                  <span className="font-mono font-black text-xs bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1 rounded-lg">
                    {d.codigo_pedido}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{d.cliente_nombre}</span>
                  <span className="text-xs text-slate-400 font-mono">Doc: {d.cliente_documento}</span>
                </div>

                <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg w-fit ${
                  d.estado_envio === 'ENTREGADO' 
                    ? 'bg-emerald-100 text-emerald-700' 
                    : d.estado_envio === 'EN_CAMINO'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  {d.estado_envio.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <div className="text-slate-400 font-semibold mb-0.5">Destino de Entrega:</div>
                  <div className="font-bold text-slate-800 flex items-start space-x-1">
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{d.direccion_destino}</span>
                  </div>
                  {d.referencia_destino && (
                    <div className="text-[11px] text-slate-500 mt-1 italic pl-5">Ref: {d.referencia_destino}</div>
                  )}
                </div>

                <div>
                  <div className="text-slate-400 font-semibold mb-0.5">Cálculo Geodésico:</div>
                  <div className="font-bold text-slate-800">Distancia: {d.distancia_km} km</div>
                  <div className="text-rose-600 font-black mt-0.5">Flete: S/ {Number(d.costo_flete_calculado).toFixed(2)}</div>
                </div>

                <div>
                  <div className="text-slate-400 font-semibold mb-0.5">Repartidor Asignado:</div>
                  {d.repartidor_asignado ? (
                    <div className="font-bold text-emerald-700">
                      {d.repartidor_asignado}
                      <div className="text-[11px] font-mono text-slate-500">{d.telefono_repartidor}</div>
                    </div>
                  ) : (
                    <span className="text-amber-600 font-bold">Sin motorizado asignado</span>
                  )}
                </div>

                <div>
                  <div className="text-slate-400 font-semibold mb-0.5">Total Liquidado:</div>
                  <div className="font-black text-slate-900 text-sm">S/ {Number(d.total_pagar).toFixed(2)}</div>
                  <div className="text-[11px] text-slate-500">Método: {d.metodo_pago}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setDespachoAsignar(d)}
                    className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white rounded-lg text-xs font-bold transition border border-indigo-200 flex items-center space-x-1 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{d.repartidor_asignado ? 'Cambiar Repartidor' : 'Asignar Repartidor'}</span>
                  </button>
                  <button
                    onClick={() => cambiarEstado(d.despacho_id, 'EN_CAMINO')}
                    className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-xs font-bold transition border border-blue-200 cursor-pointer"
                  >
                    En Camino
                  </button>
                  <button
                    onClick={() => cambiarEstado(d.despacho_id, 'ENTREGADO')}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg text-xs font-bold transition border border-emerald-200 cursor-pointer"
                  >
                    Entregado
                  </button>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => abrirMapa(d)}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
                  >
                    <Map className="w-4 h-4 text-rose-400" />
                    <span>Ver Ruta GPS</span>
                  </button>

                  <button
                    onClick={() => abrirWhatsApp(d)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <MapaRutaModal
        abierto={modalMapaAbierto}
        alCerrar={() => setModalMapaAbierto(false)}
        despacho={despachoSeleccionado}
        almacenCoordenadas={empresa}
      />

      <ModalAsignarRepartidor
        abierto={despachoAsignar !== null}
        despacho={despachoAsignar}
        guardando={guardandoAsignacion}
        alCerrar={() => setDespachoAsignar(null)}
        alGuardar={(id, est, rep, tel) => cambiarEstado(id, est, rep, tel)}
      />
    </div>
  );
};