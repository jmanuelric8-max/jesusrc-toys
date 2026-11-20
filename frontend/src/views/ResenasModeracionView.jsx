import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { ModalConfirmacion } from '../components/ModalConfirmacion';
import { 
  Star, 
  ShieldCheck, 
  Check, 
  Ban, 
  Trash2, 
  Search, 
  CheckCircle2
} from 'lucide-react';

export const ResenasModeracionView = () => {
  const [resenasData, setResenasData] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensajeExito, setMensajeExito] = useState('');
  const [procesandoId, setProcesandoId] = useState(null);
  const [resenaAEliminar, setResenaAEliminar] = useState(null);

  useEffect(() => {
    cargarResenas();
  }, []);

  const cargarResenas = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/resenas/moderacion');
      if (res.exito) setResenasData(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleModerar = async (resenaId, nuevoEstado) => {
    setProcesandoId(resenaId);
    try {
      const res = await apiFetch('/resenas/moderar', {
        method: 'PUT',
        body: JSON.stringify({ resena_id: resenaId, nuevo_estado: nuevoEstado })
      });

      if (res.exito) {
        setMensajeExito(`Reseña marcada como: ${nuevoEstado}. Impacto reflejado en catálogo.`);
        cargarResenas();
        setTimeout(() => setMensajeExito(''), 4000);
      }
    } catch (err) {
      alert(err.message || 'Error al moderar reseña.');
    } finally {
      setProcesandoId(null);
    }
  };

  const confirmarEliminarResena = async () => {
    if (!resenaAEliminar) return;

    setProcesandoId(resenaAEliminar.id);
    try {
      const res = await apiFetch('/resenas/eliminar', {
        method: 'DELETE',
        body: JSON.stringify({ resena_id: resenaAEliminar.id })
      });

      if (res.exito) {
        setMensajeExito('Reseña eliminada permanentemente de la base de datos MySQL.');
        setResenaAEliminar(null);
        cargarResenas();
        setTimeout(() => setMensajeExito(''), 4000);
      }
    } catch (err) {
      alert(err.message || 'Error al eliminar reseña.');
    } finally {
      setProcesandoId(null);
    }
  };

  const lista = resenasData?.resenas || [];
  const filtradas = lista.filter(r => {
    const coincideEstado = filtroEstado === '' || r.estado_aprobacion === filtroEstado;
    const coincideTexto = r.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                          r.juguete_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                          r.comentario.toLowerCase().includes(busqueda.toLowerCase());
    return coincideEstado && coincideTexto;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <ShieldCheck className="w-7 h-7 text-rose-600" />
            <span>Moderación de Reseñas y Reputación</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Auditoría de comentarios de 1 a 5 estrellas emitidos desde la Web y la App Móvil Android.
          </p>
        </div>

        {/* Buscador */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Buscar por cliente, juguete..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 shadow-xs focus:ring-2 focus:ring-rose-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* 3 Tarjetas de Métricas de Reputación */}
      {resenasData && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
            <span className="text-xs font-bold text-slate-400 uppercase">Reseñas Registradas</span>
            <div className="text-2xl font-black text-slate-900">
              {resenasData.total_resenas} opiniones
            </div>
            <span className="text-[11px] text-emerald-600 font-bold">{resenasData.total_aprobadas} aprobadas y públicas</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
            <span className="text-xs font-bold text-slate-400 uppercase">Satisfacción Promedio</span>
            <div className="text-2xl font-black text-amber-500 flex items-center space-x-1">
              <span>{resenasData.promedio_general}</span>
              <span className="text-sm text-slate-400">/ 5.0</span>
            </div>
            <span className="text-[11px] text-slate-400">Calculado sobre todas las evaluaciones</span>
          </div>

          <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-1">
            <span className="text-xs font-bold text-rose-400 uppercase">Filtro de Contenido Activo</span>
            <div className="text-base font-black text-white">
              Protección Anti-Spam
            </div>
            <span className="text-[11px] text-slate-400">Moderación obligatoria conforme a políticas</span>
          </div>
        </div>
      )}

      {/* Barra de Filtros por Estado */}
      <div className="flex items-center space-x-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs text-xs font-bold w-fit">
        <button
          onClick={() => setFiltroEstado('')}
          className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${filtroEstado === '' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Todas
        </button>
        <button
          onClick={() => setFiltroEstado('APROBADO')}
          className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${filtroEstado === 'APROBADO' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Aprobadas
        </button>
        <button
          onClick={() => setFiltroEstado('RECHAZADO')}
          className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${filtroEstado === 'RECHAZADO' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Rechazadas
        </button>
      </div>

      {/* Grilla / Listado de Reseñas para Moderar */}
      {cargando ? (
        <div className="text-center py-20 text-xs text-slate-500 font-semibold">
          Consultando opiniones en la base de datos MySQL...
        </div>
      ) : filtradas.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
          No se encontraron reseñas con los filtros seleccionados.
        </div>
      ) : (
        <div className="grid gap-4">
          {filtradas.map((r) => (
            <div
              key={r.id}
              className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                <div className="flex items-center space-x-3">
                  <img src={r.imagen_portada} alt={r.juguete_nombre} className="w-12 h-12 object-cover rounded-xl border" />
                  <div>
                    <div className="font-extrabold text-sm text-slate-900">{r.juguete_nombre}</div>
                    <div className="text-[10px] text-rose-600 font-bold uppercase">{r.marca} • Autor: <strong className="text-slate-800">{r.cliente_nombre}</strong> ({r.cliente_documento})</div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  {/* Estrellas */}
                  <div className="flex text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={`w-4 h-4 ${s <= r.calificacion ? 'fill-amber-400' : 'text-slate-200'}`} />
                    ))}
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase ${
                    r.estado_aprobacion === 'APROBADO'
                      ? 'bg-emerald-100 text-emerald-800'
                      : r.estado_aprobacion === 'RECHAZADO'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {r.estado_aprobacion}
                  </span>
                </div>
              </div>

              {/* Comentario */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs text-slate-700 leading-relaxed font-medium">
                "{r.comentario}"
              </div>

              {/* Botones de Moderación */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-slate-400 font-mono">Publicado el: {r.created_at}</span>

                <div className="flex items-center space-x-2">
                  {r.estado_aprobacion !== 'APROBADO' && (
                    <button
                      onClick={() => handleModerar(r.id, 'APROBADO')}
                      disabled={procesandoId === r.id}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-xl text-xs font-bold transition border border-emerald-200 flex items-center space-x-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Aprobar Reseña</span>
                    </button>
                  )}

                  {r.estado_aprobacion !== 'RECHAZADO' && (
                    <button
                      onClick={() => handleModerar(r.id, 'RECHAZADO')}
                      disabled={procesandoId === r.id}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white rounded-xl text-xs font-bold transition border border-amber-200 flex items-center space-x-1 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Rechazar / Ocultar</span>
                    </button>
                  )}

                  <button
                    onClick={() => setResenaAEliminar(r)}
                    disabled={procesandoId === r.id}
                    title="Eliminar definitivamente"
                    className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-xl transition border border-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalConfirmacion
        abierto={resenaAEliminar !== null}
        titulo="Eliminar Reseña Permanentemente"
        detalleExtra={resenaAEliminar ? `${resenaAEliminar.juguete_nombre} • Autor: ${resenaAEliminar.cliente_nombre}` : ''}
        descripcion="¿Deseas eliminar definitivamente esta reseña por spam o contenido inadecuado? Esta acción no se puede deshacer."
        variante="peligro"
        textoConfirmar="Sí, Eliminar Reseña"
        procesando={resenaAEliminar !== null && procesandoId === resenaAEliminar.id}
        alCancelar={() => setResenaAEliminar(null)}
        alConfirmar={confirmarEliminarResena}
      />

    </div>
  );
};