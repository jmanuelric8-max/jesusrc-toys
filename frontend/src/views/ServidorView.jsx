import React, { useState, useEffect } from 'react';
import { apiFetch, apiDownload } from '../services/api';
import { 
  Server, 
  Database, 
  Cpu, 
  HardDrive, 
  Terminal, 
  Download, 
  CheckCircle2, 
  Clock, 
  FileCode, 
  Activity 
} from 'lucide-react';

export const ServidorView = () => {
  const [metricas, setMetricas] = useState(null);
  const [logs, setLogs] = useState([]);
  const [backups, setBackups] = useState([]);
  const [pestaña, setPestaña] = useState('rendimiento');
  const [cargando, setCargando] = useState(true);
  const [generandoBackup, setGenerandoBackup] = useState(false);
  const [descargandoNombre, setDescargandoNombre] = useState(null);
  const [mensajeExito, setMensajeExito] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [resMetricas, resLogs, resBackups] = await Promise.all([
        apiFetch('/servidor/metricas'),
        apiFetch('/servidor/logs'),
        apiFetch('/servidor/backups')
      ]);

      if (resMetricas.exito) setMetricas(resMetricas.datos);
      if (resLogs.exito) setLogs(resLogs.datos);
      if (resBackups.exito) setBackups(resBackups.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleGenerarBackup = async () => {
    setGenerandoBackup(true);
    setMensajeExito('');
    try {
      const res = await apiFetch('/servidor/backup', { method: 'POST' });
      if (res.exito) {
        setMensajeExito(`¡Respaldo ${res.datos.archivo} (${res.datos.peso_kb} KB) generado y auditado con éxito!`);
        cargarDatos();
        setTimeout(() => setMensajeExito(''), 6000);
      }
    } catch (err) {
      alert(err.message || 'Error al generar respaldo.');
    } finally {
      setGenerandoBackup(false);
    }
  };

  const handleDescargarBackup = async (nombreArchivo) => {
    setDescargandoNombre(nombreArchivo);
    try {
      await apiDownload(`/servidor/descargar?archivo=${encodeURIComponent(nombreArchivo)}`, nombreArchivo);
    } catch (err) {
      alert(err.message || 'No se pudo descargar el archivo de respaldo.');
    } finally {
      setDescargandoNombre(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Server className="w-7 h-7 text-rose-600" />
            <span>Consola de Servidores, Logs & Backups</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Monitoreo en producción de Apache, PHP 8.2 y MySQL / MariaDB en joselewis11238.store.
          </p>
        </div>

        {/* Pestañas de la Consola */}
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs text-xs font-bold">
          <button
            onClick={() => setPestaña('rendimiento')}
            className={`px-4 py-2 rounded-xl transition cursor-pointer ${
              pestaña === 'rendimiento' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Servidores & MySQL
          </button>
          <button
            onClick={() => setPestaña('logs')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              pestaña === 'logs' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Logs de Acceso ({logs.length})</span>
          </button>
          <button
            onClick={() => setPestaña('backups')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              pestaña === 'backups' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Gestor de Backups ({backups.length})</span>
          </button>
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* PESTAÑA 1: TELEMETRÍA DE SERVIDORES Y TABLAS MYSQL */}
      {pestaña === 'rendimiento' && (
        <div className="space-y-6 animate-in fade-in">
          {cargando ? (
            <div className="text-center py-20 text-xs text-slate-500 font-semibold">
              Consultando métricas del sistema operativo y MySQL...
            </div>
          ) : metricas ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Servidor Web</span>
                    <Activity className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-sm font-black text-slate-900 truncate">
                    {metricas.servidor.software.split(' ')[0]}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
                    SSL HTTPS Activo
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Motor PHP {metricas.servidor.version_php}</span>
                    <Cpu className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-xl font-black text-indigo-600">
                    {metricas.servidor.memoria_actual_mb} MB RAM
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Límite: {metricas.servidor.limite_memoria} (Pico: {metricas.servidor.memoria_pico_mb} MB)
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Base de Datos</span>
                    <Database className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="text-xl font-black text-rose-600">
                    {metricas.base_datos.tamano_total_mb} MB
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {metricas.base_datos.total_tablas} Tablas InnoDB Oficiales
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-rose-400 uppercase">Hora del Servidor</span>
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-xs font-mono font-bold text-white">
                    {metricas.servidor.hora_servidor}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Timezone: {metricas.servidor.timezone}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Estructura Interna de Tablas en MySQL ({metricas.base_datos.nombre_bd})
                  </span>
                  <span className="text-[11px] text-slate-400">Auditoría information_schema</span>
                </div>

                <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-white uppercase text-[10px] sticky top-0">
                      <tr>
                        <th className="p-3">Nombre de Tabla</th>
                        <th className="p-3">Motor</th>
                        <th className="p-3 text-center">Registros Físicos</th>
                        <th className="p-3 text-right">Peso en Almacenamiento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {metricas.base_datos.tablas_detalle.map((t, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 font-mono font-bold text-slate-900">{t.nombre}</td>
                          <td className="p-3">
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                              {t.motor}
                            </span>
                          </td>
                          <td className="p-3 text-center font-bold text-indigo-600">{t.filas} filas</td>
                          <td className="p-3 text-right font-mono text-slate-700 font-bold">{t.tamano_kb} KB</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* PESTAÑA 2: CONSOLA DE LOGS DE ACCESO Y AUDITORÍA */}
      {pestaña === 'logs' && (
        <div className="bg-slate-950 text-slate-200 rounded-3xl p-6 shadow-2xl border border-slate-800 space-y-4 animate-in fade-in font-mono text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-white text-sm">Bitácora de Sesiones y Auditoría de Conexiones</span>
            </div>
            <span className="text-[10px] text-slate-400">Últimas 25 conexiones registradas</span>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-2">
            {logs.map((l) => (
              <div key={l.id} className="p-3 bg-slate-900/80 rounded-xl border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-emerald-400 font-bold">[{l.ultimo_acceso}]</span>
                    <span className="text-rose-400 font-bold">{l.tipo_dispositivo}</span>
                    <span className="text-white font-bold">{l.usuario_nombre}</span>
                    <span className="text-[10px] text-slate-400">({l.rol_nombre})</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Terminal: {l.nombre_dispositivo} • IP: <strong className="text-slate-300">{l.direccion_ip}</strong>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] px-2 py-0.5 rounded font-bold">
                    TOKEN VÁLIDO (200 OK)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PESTAÑA 3: GESTOR DE COPIAS DE SEGURIDAD (SQL DUMP) */}
      {pestaña === 'backups' && (
        <div className="space-y-6 animate-in fade-in">
          
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Mantenimiento y Resguardo de Información</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Genera volcados estructurales de las 22 tablas y datos de Jesús RC Toys para recuperación ante desastres.
              </p>
            </div>

            <button
              onClick={handleGenerarBackup}
              disabled={generandoBackup}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-emerald-600/30 disabled:opacity-50 flex items-center space-x-2 shrink-0 cursor-pointer"
            >
              <HardDrive className="w-4 h-4" />
              <span>{generandoBackup ? 'Extrayendo Base de Datos...' : 'Ejecutar Respaldo Inmediato'}</span>
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Archivos de Respaldo Generados en Servidor
              </span>
              <span className="text-[11px] text-slate-400">Directorio protegido: `backups/`</span>
            </div>

            {backups.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                Aún no has generado copias de seguridad manuales. Presiona el botón superior para crear la primera.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {backups.map((b, idx) => (
                  <div key={idx} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                    <div className="flex items-center space-x-3">
                      <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
                        <FileCode className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-mono font-bold text-xs text-slate-900">{b.nombre}</div>
                        <div className="text-[11px] text-slate-400 flex items-center space-x-2 mt-0.5">
                          <span>Fecha: {b.creado_el}</span>
                          <span>•</span>
                          <span className="font-bold text-slate-700">{b.tamano_kb} KB</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDescargarBackup(b.nombre)}
                      disabled={descargandoNombre === b.nombre}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{descargandoNombre === b.nombre ? 'Descargando...' : 'Descargar .SQL'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
};