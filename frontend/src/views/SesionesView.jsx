import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { ShieldCheck, Monitor, Smartphone, Trash2, Clock, Globe } from 'lucide-react';

export const SesionesView = () => {
  const [sesiones, setSesiones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarSesiones();
  }, []);

  const cargarSesiones = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/auth/sesiones');
      if (res.exito) setSesiones(res.datos);
    } catch (err) {
      console.error('Error al cargar sesiones:', err);
    } finally {
      setCargando(false);
    }
  };

  const expulsarSesion = async (sesionId) => {
    if (!window.confirm('¿Está seguro de expulsar y cerrar la sesión en este dispositivo remoto?')) return;

    try {
      const res = await apiFetch('/auth/expulsar-sesion', {
        method: 'POST',
        body: JSON.stringify({ sesion_id: sesionId })
      });

      if (res.exito) {
        setMensaje('Dispositivo remoto expulsado satisfactoriamente.');
        setTimeout(() => setMensaje(''), 4000);
        cargarSesiones();
      }
    } catch (err) {
      alert(err.message || 'Error al expulsar la sesión.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-rose-600" />
            <span>Auditoría de Sesiones Activas</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Monitoreo en tiempo real de terminales conectadas (Web y Aplicación Móvil Android).
          </p>
        </div>

        <button
          onClick={cargarSesiones}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition"
        >
          Actualizar Estado
        </button>
      </div>

      {mensaje && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {mensaje}
        </div>
      )}

      {cargando ? (
        <div className="text-center py-12 text-slate-500 text-xs">
          Consultando dispositivos activos en la base de datos...
        </div>
      ) : (
        <div className="grid gap-4">
          {sesiones.map((s) => (
            <div
              key={s.id}
              className={`p-5 rounded-2xl border transition flex items-center justify-between ${
                s.es_sesion_actual
                  ? 'bg-rose-50/50 border-rose-200 shadow-sm'
                  : 'bg-white border-slate-200 shadow-sm hover:border-slate-300'
              }`}
            >
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-2xl ${
                  s.tipo_dispositivo === 'ANDROID' 
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'bg-indigo-100 text-indigo-700'
                }`}>
                  {s.tipo_dispositivo === 'ANDROID' ? (
                    <Smartphone className="w-6 h-6" />
                  ) : (
                    <Monitor className="w-6 h-6" />
                  )}
                </div>

                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-sm text-slate-900">
                      {s.nombre_dispositivo}
                    </span>
                    {s.es_sesion_actual && (
                      <span className="bg-rose-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                        Esta Terminal
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                    <span className="flex items-center space-x-1">
                      <Globe className="w-3.5 h-3.5 text-slate-400" />
                      <span>IP: {s.direccion_ip}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Conectado el: {s.creado_el}</span>
                    </span>
                  </div>
                </div>
              </div>

              {!s.es_sesion_actual && (
                <button
                  onClick={() => expulsarSesion(s.id)}
                  title="Expulsar este dispositivo remotamente"
                  className="flex items-center space-x-1.5 px-3 py-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl text-xs font-bold transition border border-rose-200 hover:border-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Expulsar</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};