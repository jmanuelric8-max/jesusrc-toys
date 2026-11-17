import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ConsultaReclamoTab } from '../components/ConsultaReclamoTab';
import { 
  BookOpen, 
  CheckCircle2, 
  Send, 
  MessageSquare, 
  X, 
  ShieldCheck 
} from 'lucide-react';

export const ReclamacionesView = () => {
  const { usuario } = useAuth();
  const [pestaña, setPestaña] = useState('formulario');
  const [reclamaciones, setReclamaciones] = useState([]);
  const [cargandoEnvio, setCargandoEnvio] = useState(false);
  const [hojaGenerada, setHojaGenerada] = useState(null);

  const [tipoDoc, setTipoDoc] = useState('DNI');
  const [numDoc, setNumDoc] = useState('');
  const [nombres, setNombres] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [esMenor, setEsMenor] = useState(false);
  const [apoderado, setApoderado] = useState('');
  const [tipoBien, setTipoBien] = useState('PRODUCTO');
  const [monto, setMonto] = useState('');
  const [descripcionBien, setDescripcionBien] = useState('');
  const [tipoReclamo, setTipoReclamo] = useState('RECLAMO');
  const [detalle, setDetalle] = useState('');
  const [pedido, setPedido] = useState('');

  const [reclamoParaResponder, setReclamoParaResponder] = useState(null);
  const [textoRespuesta, setTextoRespuesta] = useState('');
  const [enviandoRespuesta, setEnviandoRespuesta] = useState(false);

  useEffect(() => {
    if (usuario && usuario.rol_nombre === 'ADMINISTRADOR') {
      cargarBandeja();
    }
  }, [usuario, hojaGenerada]);

  const cargarBandeja = async () => {
    try {
      const res = await apiFetch('/reclamaciones/listar');
      if (res.exito) setReclamaciones(res.datos);
    } catch (e) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCargandoEnvio(true);

    try {
      const payload = {
        tipo_documento: tipoDoc,
        numero_documento: numDoc,
        consumidor_nombres: nombres,
        consumidor_email: email,
        consumidor_telefono: telefono,
        consumidor_direccion: direccion,
        es_menor_edad: esMenor ? 1 : 0,
        apoderado_nombres: esMenor ? apoderado : null,
        tipo_bien: tipoBien,
        monto_reclamado: Number(monto) || 0.0,
        descripcion_bien: descripcionBien,
        tipo_reclamo: tipoReclamo,
        detalle_reclamacion: detalle,
        pedido_consumidor: pedido
      };

      const res = await apiFetch('/reclamaciones/registrar', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        setHojaGenerada(res.datos);
        setNumDoc('');
        setNombres('');
        setEmail('');
        setTelefono('');
        setDireccion('');
        setMonto('');
        setDescripcionBien('');
        setDetalle('');
        setPedido('');
        setEsMenor(false);
        setApoderado('');
      }
    } catch (err) {
      alert(err.message || 'Error al asentar la hoja de reclamación.');
    } finally {
      setCargandoEnvio(false);
    }
  };

  const handleEnviarRespuesta = async (e) => {
    e.preventDefault();
    if (!textoRespuesta.trim()) return;

    setEnviandoRespuesta(true);
    try {
      const res = await apiFetch('/reclamaciones/responder', {
        method: 'PUT',
        body: JSON.stringify({
          reclamacion_id: reclamoParaResponder.id,
          respuesta_empresa: textoRespuesta.trim()
        })
      });

      if (res.exito) {
        alert('Respuesta formal registrada con éxito y notificada conforme a ley.');
        setReclamoParaResponder(null);
        setTextoRespuesta('');
        cargarBandeja();
      }
    } catch (err) {
      alert(err.message || 'Error al responder reclamo.');
    } finally {
      setEnviandoRespuesta(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Encabezado Legal */}
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 bg-rose-600 rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg shadow-rose-600/30">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-bold text-rose-400 uppercase tracking-widest block">
              Conforme a Ley N° 29571 — INDECOPI
            </span>
            <h1 className="text-2xl font-black tracking-tight">Libro de Reclamaciones Virtual</h1>
            <p className="text-xs text-slate-400 mt-0.5">Jesús RC Toys S.A.C. — RUC: 20608945123</p>
          </div>
        </div>

        <div className="flex bg-slate-800 p-1 rounded-xl text-xs font-bold flex-wrap">
          <button
            onClick={() => setPestaña('formulario')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${pestaña === 'formulario' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Nuevo Registro
          </button>
          <button
            onClick={() => setPestaña('consultar')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${pestaña === 'consultar' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Consultar Respuesta
          </button>
          {usuario && usuario.rol_nombre === 'ADMINISTRADOR' && (
            <button
              onClick={() => setPestaña('bandeja_admin')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${pestaña === 'bandeja_admin' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Bandeja Admin ({reclamaciones.length})
            </button>
          )}
        </div>
      </div>

      {/* Confirmación de Hoja Asentada */}
      {hojaGenerada && (
        <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-3xl space-y-3 animate-in fade-in">
          <div className="flex items-center space-x-2 text-emerald-800 font-extrabold text-base">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <span>Hoja de Reclamación Virtual Registrada Exitosamente</span>
          </div>
          <div className="text-xs text-slate-700 leading-relaxed">
            Se ha emitido el código correlativo oficial <strong className="text-slate-900 font-mono text-sm">{hojaGenerada.codigo_hoja_reclamacion}</strong> el {hojaGenerada.fecha_registro}. Conforme a las directivas vigentes de INDECOPI, el proveedor emitirá una respuesta formal en un plazo máximo no prorrogable de <strong>{hojaGenerada.plazo_legal_respuesta}</strong>.
          </div>
          <button
            onClick={() => setHojaGenerada(null)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Aceptar y Continuar
          </button>
        </div>
      )}

      {/* Pestaña 1: Formulario */}
      {pestaña === 'formulario' && !hojaGenerada && (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 border-b pb-2 mb-4 flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center text-xs">1</span>
              <span>Identificación del Consumidor Reclamante</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Documento</label>
                <select
                  value={tipoDoc}
                  onChange={(e) => setTipoDoc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="DNI">DNI (Documento Nacional de Identidad)</option>
                  <option value="CE">CE (Carné de Extranjería)</option>
                  <option value="PASAPORTE">Pasaporte Oficial</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Número de Documento</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 72345678"
                  value={numDoc}
                  onChange={(e) => setNumDoc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombres y Apellidos Completos</label>
                <input
                  type="text"
                  required
                  placeholder="Nombres y apellidos"
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico para Notificación</label>
                <input
                  type="email"
                  required
                  placeholder="ejemplo@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono Móvil de Contacto</label>
                <input
                  type="tel"
                  required
                  placeholder="Ej: 991223344"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Dirección Domiciliaria</label>
                <input
                  type="text"
                  required
                  placeholder="Dirección domiciliaria"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center space-x-2">
              <input
                type="checkbox"
                id="menor_edad"
                checked={esMenor}
                onChange={(e) => setEsMenor(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <label htmlFor="menor_edad" className="text-xs font-medium text-slate-700 cursor-pointer">
                El reclamante es menor de edad (requiere nombres del padre o apoderado)
              </label>
            </div>

            {esMenor && (
              <div className="mt-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombres del Padre o Apoderado</label>
                <input
                  type="text"
                  required
                  placeholder="Nombres completos del apoderado"
                  value={apoderado}
                  onChange={(e) => setApoderado(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-slate-900 border-b pb-2 mb-4 flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center text-xs">2</span>
              <span>Identificación del Bien Contratado</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Bien</label>
                <div className="flex space-x-2">
                  {['PRODUCTO', 'SERVICIO'].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTipoBien(t)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${tipoBien === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Monto Reclamado (S/)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Descripción del Juguete o Servicio</label>
                <input
                  type="text"
                  required
                  placeholder="Nombre del producto o servicio"
                  value={descripcionBien}
                  onChange={(e) => setDescripcionBien(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-slate-900 border-b pb-2 mb-4 flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center text-xs">3</span>
              <span>Detalle de la Reclamación y Pedido</span>
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  onClick={() => setTipoReclamo('RECLAMO')}
                  className={`p-3 rounded-2xl border cursor-pointer transition ${tipoReclamo === 'RECLAMO' ? 'border-rose-600 bg-rose-50/50' : 'border-slate-200'}`}
                >
                  <div className="font-bold text-xs text-slate-900">RECLAMO</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Disconformidad relacionada a los productos adquiridos.</div>
                </div>

                <div
                  onClick={() => setTipoReclamo('QUEJA')}
                  className={`p-3 rounded-2xl border cursor-pointer transition ${tipoReclamo === 'QUEJA' ? 'border-rose-600 bg-rose-50/50' : 'border-slate-200'}`}
                >
                  <div className="font-bold text-xs text-slate-900">QUEJA</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Disconformidad por malestar o atención al público.</div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Detalle y Sustento de los Hechos</label>
                <textarea
                  rows="3"
                  required
                  placeholder="Describa con precisión los hechos ocurridos..."
                  value={detalle}
                  onChange={(e) => setDetalle(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pedido Concreto del Consumidor</label>
                <textarea
                  rows="2"
                  required
                  placeholder="Indique con claridad qué solución solicita a la empresa..."
                  value={pedido}
                  onChange={(e) => setPedido(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed"
                ></textarea>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={cargandoEnvio}
            className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{cargandoEnvio ? 'Asentando Hoja...' : 'Asentar Reclamación Formal conforme a Ley'}</span>
          </button>
        </form>
      )}

      {/* Pestaña 2: Consulta de Respuesta Legal para cualquier consumidor */}
      {pestaña === 'consultar' && <ConsultaReclamoTab />}

      {/* Pestaña 3: Bandeja de Administración */}
      {pestaña === 'bandeja_admin' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900">Expedientes Registrados en el Sistema ({reclamaciones.length})</h3>
          
          <div className="space-y-4">
            {reclamaciones.map(r => (
              <div key={r.id} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-black text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      {r.codigo_correlativo}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      r.estado === 'ATENDIDO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {r.estado}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">{r.created_at}</span>
                </div>

                <div className="font-bold text-slate-900 text-xs">
                  {r.consumidor_nombres} ({r.tipo_documento}: {r.numero_documento}) • Tel: {r.consumidor_telefono}
                </div>

                <div className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-100 space-y-1">
                  <div><strong>Hechos:</strong> {r.detalle_reclamacion}</div>
                  <div className="text-rose-700"><strong>Pedido:</strong> {r.pedido_consumidor}</div>
                </div>

                {r.respuesta_empresa ? (
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
                    <div className="font-bold flex items-center space-x-1.5 text-emerald-800">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Respuesta Legal de Jesús RC Toys S.A.C.:</span>
                    </div>
                    <div className="text-[11px] leading-relaxed">{r.respuesta_empresa}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">Atendido el: {r.fecha_respuesta}</div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <button
                      onClick={() => { setReclamoParaResponder(r); setTextoRespuesta(''); }}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-rose-400" />
                      <span>Emitir Respuesta Legal al Consumidor</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {reclamoParaResponder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">Emisión de Respuesta Legal Oficial</h3>
                <p className="text-xs text-slate-500">Expediente: <span className="font-mono font-bold text-rose-600">{reclamoParaResponder.codigo_correlativo}</span></p>
              </div>
              <button onClick={() => setReclamoParaResponder(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEnviarRespuesta} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Respuesta Formal de la Empresa (Conforme a Ley 29571)</label>
                <textarea
                  rows="4"
                  required
                  placeholder="Estimado cliente: En atención a su reclamo, se coordinará..."
                  value={textoRespuesta}
                  onChange={(e) => setTextoRespuesta(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed"
                ></textarea>
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setReclamoParaResponder(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviandoRespuesta}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 cursor-pointer"
                >
                  {enviandoRespuesta ? 'Registrando...' : 'Emitir Respuesta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};