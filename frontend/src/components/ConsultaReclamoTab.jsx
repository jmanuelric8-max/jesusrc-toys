import React, { useState } from 'react';
import { apiFetch } from '../services/api';
import { Search, ShieldCheck, Clock, AlertCircle } from 'lucide-react';

export const ConsultaReclamoTab = () => {
  const [codigo, setCodigo] = useState('');
  const [consultando, setConsultando] = useState(false);
  const [expediente, setExpediente] = useState(null);
  const [error, setError] = useState('');

  const handleConsultar = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) return;

    setConsultando(true);
    setError('');
    setExpediente(null);

    try {
      const res = await apiFetch(`/reclamaciones/consultar?codigo=${encodeURIComponent(codigo.trim().toUpperCase())}`);
      if (res.exito && res.datos) {
        setExpediente(res.datos);
      }
    } catch (err) {
      setError(err.message || 'No se localizó ninguna hoja de reclamación con ese código.');
    } finally {
      setConsultando(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
      <div>
        <h3 className="text-sm font-extrabold text-slate-900">
          Consultar Estado y Respuesta de Reclamación
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Ingresa tu código correlativo (ejemplo: <span className="font-mono font-bold">LR-2026-0001</span>) para verificar el seguimiento formal.
        </p>
      </div>

      <form onSubmit={handleConsultar} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          required
          placeholder="Ej: LR-2026-0001"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase focus:bg-white"
        />
        <button
          type="submit"
          disabled={consultando || !codigo.trim()}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{consultando ? 'Buscando...' : 'Consultar Expediente'}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {expediente && (
        <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4 animate-in fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div className="flex items-center space-x-2">
              <span className="font-mono font-black text-rose-600 bg-rose-50 px-3 py-1 rounded-lg border border-rose-200 text-xs">
                {expediente.codigo_correlativo}
              </span>
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase ${
                expediente.estado === 'ATENDIDO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {expediente.estado}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Registrado el: {expediente.created_at}</span>
          </div>

          <div className="text-xs text-slate-700 space-y-1">
            <div><strong>Consumidor:</strong> {expediente.consumidor_nombres}</div>
            <div><strong>Bien / Producto:</strong> {expediente.descripcion_bien} (S/ {Number(expediente.monto_reclamado).toFixed(2)})</div>
            <div><strong>Detalle:</strong> {expediente.detalle_reclamacion}</div>
            <div><strong>Pedido:</strong> {expediente.pedido_consumidor}</div>
          </div>

          {expediente.respuesta_empresa ? (
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
              <div className="font-bold flex items-center space-x-1.5 text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Respuesta Formal de Jesús RC Toys S.A.C.:</span>
              </div>
              <p className="leading-relaxed text-emerald-900">{expediente.respuesta_empresa}</p>
              <div className="text-[10px] text-emerald-700 font-mono">
                Fecha de respuesta: {expediente.fecha_respuesta || 'Atendido formalmente'}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Tu expediente se encuentra en evaluación dentro del plazo legal de 15 días hábiles.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};