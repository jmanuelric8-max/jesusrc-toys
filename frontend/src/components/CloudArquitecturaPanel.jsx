import React from 'react';
import { Globe, Server, Database, Image, Smartphone, Activity, RefreshCw } from 'lucide-react';

export const CloudArquitecturaPanel = ({
  latenciaMs,
  verificandoPing,
  onProbarPing,
  metricas
}) => {
  const servicios = [
    {
      nombre: 'Vercel Edge',
      rol: 'Frontend React 19 + Vite',
      detalle: 'SPA + Tailwind CSS + SSL',
      icono: Globe,
      colorIcono: 'text-sky-400',
      fondoIcono: 'bg-sky-500/15 border-sky-400/30',
      estado: 'EN LÍNEA'
    },
    {
      nombre: 'Render Cloud',
      rol: metricas?.servidor?.version_php || 'Node.js + Express',
      detalle: latenciaMs !== null ? `Ping API: ${latenciaMs} ms` : 'Midendo latencia...',
      icono: Server,
      colorIcono: 'text-emerald-400',
      fondoIcono: 'bg-emerald-500/15 border-emerald-400/30',
      estado: 'LIVE 200 OK'
    },
    {
      nombre: 'Railway MySQL',
      rol: `${metricas?.base_datos?.total_tablas || 22} Tablas InnoDB`,
      detalle: `${metricas?.base_datos?.tamano_total_mb || 0.5} MB • ${metricas?.base_datos?.total_filas || 0} filas`,
      icono: Database,
      colorIcono: 'text-purple-400',
      fondoIcono: 'bg-purple-500/15 border-purple-400/30',
      estado: 'CONECTADA'
    },
    {
      nombre: 'Cloudinary CDN',
      rol: 'Almacenamiento Multimedia',
      detalle: 'Juguetes, Perfiles y Vouchers',
      icono: Image,
      colorIcono: 'text-amber-400',
      fondoIcono: 'bg-amber-500/15 border-amber-400/30',
      estado: 'ACTIVO'
    }
  ];

  return (
    <div className="bg-slate-950 text-white rounded-3xl p-6 border border-slate-800 shadow-2xl space-y-5 relative overflow-hidden">
      <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-rose-600/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 flex items-center space-x-1.5">
            <Activity className="w-3.5 h-3.5" />
            <span>Infraestructura Omnicanal Desplegada</span>
          </span>
          <h3 className="text-base font-black tracking-tight mt-0.5">
            Mapa de Servicios en la Nube (Tiempo Real)
          </h3>
        </div>

        <div className="flex items-center space-x-2.5">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-300 flex items-center space-x-1.5">
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>Android Kotlin conectado</span>
          </span>

          <button
            type="button"
            onClick={onProbarPing}
            disabled={verificandoPing}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${verificandoPing ? 'animate-spin' : ''}`} />
            <span>{verificandoPing ? 'Midiendo...' : 'Medir Ping'}</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {servicios.map((srv, idx) => {
          const Icono = srv.icono;
          return (
            <div
              key={idx}
              className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 space-y-3 transition"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${srv.fondoIcono}`}>
                  <Icono className={`w-5 h-5 ${srv.colorIcono}`} />
                </div>
                <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[9px] font-black text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>{srv.estado}</span>
                </span>
              </div>

              <div>
                <div className="font-black text-sm text-white">{srv.nombre}</div>
                <div className="text-[11px] font-semibold text-slate-300 mt-0.5">{srv.rol}</div>
                <div className="text-[10px] font-mono text-slate-400 mt-1">{srv.detalle}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};