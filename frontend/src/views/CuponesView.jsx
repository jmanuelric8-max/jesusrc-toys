import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { 
  Tag, 
  Plus, 
  Copy, 
  Check, 
  Percent, 
  DollarSign, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  ToggleLeft, 
  ToggleRight, 
  Sparkles 
} from 'lucide-react';

export const CuponesView = () => {
  const [cupones, setCupones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [copiadoId, setCopiadoId] = useState(null);

  // Formulario nuevo cupón
  const [codigo, setCodigo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tipoDescuento, setTipoDescuento] = useState('PORCENTAJE');
  const [valorDescuento, setValorDescuento] = useState('');
  const [consumoMinimo, setConsumoMinimo] = useState('50.00');
  const [limiteUsos, setLimiteUsos] = useState('100');
  const [validoHasta, setValidoHasta] = useState('2026-12-31');
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarCupones();
  }, []);

  const cargarCupones = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/cupones');
      if (res.exito) setCupones(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleCrearCupon = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);

    try {
      const res = await apiFetch('/cupones', {
        method: 'POST',
        body: JSON.stringify({
          codigo: codigo.trim().toUpperCase(),
          descripcion: descripcion.trim(),
          tipo_descuento: tipoDescuento,
          valor_descuento: Number(valorDescuento),
          consumo_minimo: Number(consumoMinimo),
          limite_usos: Number(limiteUsos),
          valido_hasta: validoHasta
        })
      });

      if (res.exito) {
        setMensajeExito(`¡Campaña creada! Cupón ${codigo.toUpperCase()} activado para ventas.`);
        setModalAbierto(false);
        setCodigo('');
        setDescripcion('');
        setValorDescuento('');
        cargarCupones();
        setTimeout(() => setMensajeExito(''), 5000);
      }
    } catch (err) {
      setError(err.message || 'Error al crear cupón.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (cuponId, estadoActual) => {
    const nuevoEstado = estadoActual === 1 ? 0 : 1;
    try {
      const res = await apiFetch('/cupones/cambiar-estado', {
        method: 'PUT',
        body: JSON.stringify({ cupon_id: cuponId, activo: nuevoEstado })
      });
      if (res.exito) {
        cargarCupones();
      }
    } catch (err) {
      alert(err.message || 'Error al cambiar estado.');
    }
  };

  const copiarAlPortapapeles = (cod, id) => {
    navigator.clipboard.writeText(cod);
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2500);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Tag className="w-7 h-7 text-rose-600" />
            <span>Gestión de Cupones y Promociones (M14)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Crea códigos de descuento dinámicos por porcentaje o monto fijo válidos para Web, POS y App Móvil.
          </p>
        </div>

        <button
          onClick={() => setModalAbierto(true)}
          className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Nuevo Cupón</span>
        </button>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* Grilla de Cupones */}
      {cargando ? (
        <div className="text-center py-20 text-xs text-slate-500 font-semibold">
          Consultando campañas promocionales en MySQL...
        </div>
      ) : cupones.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
          No hay cupones activos registrados.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cupones.map((c) => (
            <div
              key={c.id}
              className={`p-6 rounded-3xl border transition flex flex-col justify-between space-y-4 ${
                Number(c.activo) === 1
                  ? 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div>
                {/* Cabecera del Cupón */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-black text-sm bg-rose-50 text-rose-600 border border-rose-200 px-3 py-1 rounded-xl tracking-wider">
                      {c.codigo}
                    </span>
                    <button
                      onClick={() => copiarAlPortapapeles(c.codigo, c.id)}
                      title="Copiar para usar en el POS"
                      className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition"
                    >
                      {copiadoId === c.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>

                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                    Number(c.es_vigente) === 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {Number(c.es_vigente) === 1 ? 'Vigente' : 'Inactivo'}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 text-xs mb-1">{c.descripcion}</h4>
                <div className="text-[11px] text-slate-500">
                  Compra mínima requerida: <strong className="text-slate-800">S/ {Number(c.consumo_minimo).toFixed(2)}</strong>
                </div>
              </div>

              {/* Valor del Descuento y Barra de Consumo */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">Beneficio:</span>
                  <span className="text-base font-black text-rose-600">
                    {c.tipo_descuento === 'PORCENTAJE' ? `${Number(c.valor_descuento)}% DCTO` : `S/ ${Number(c.valor_descuento).toFixed(2)} DCTO`}
                  </span>
                </div>

                {/* Barra de Progreso de Canjes */}
                <div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                    <span>Usos: {c.usos_actuales} de {c.limite_usos}</span>
                    <span>{c.porcentaje_consumido}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-rose-600 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, Number(c.porcentaje_consumido))}%` }}
                    ></div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Hasta: {c.valido_hasta}</span>
                  </span>

                  <button
                    onClick={() => cambiarEstado(c.id, Number(c.activo))}
                    className="flex items-center space-x-1 text-slate-600 hover:text-slate-900 font-bold"
                  >
                    {Number(c.activo) === 1 ? (
                      <ToggleRight className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-5 h-5 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal para Crear Cupón */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            
            <div className="text-center">
              <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-lg shadow-rose-600/30">
                <Tag className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Nueva Campaña de Cupón</h3>
              <p className="text-xs text-slate-500">Configura reglas comerciales de descuento automático</p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCrearCupon} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Código del Cupón (Mayúsculas)</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: NAVIDAD2026"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-black uppercase focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Glosa / Descripción Comercial</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Descuento especial del 15% por compras mayores a S/ 80"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo de Descuento</label>
                  <select
                    value={tipoDescuento}
                    onChange={(e) => setTipoDescuento(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="PORCENTAJE">Porcentaje (%)</option>
                    <option value="MONTO_FIJO">Monto Fijo (S/)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Valor {tipoDescuento === 'PORCENTAJE' ? '(%)' : '(S/)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder={tipoDescuento === 'PORCENTAJE' ? '15' : '20.00'}
                    value={valorDescuento}
                    onChange={(e) => setValorDescuento(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Compra Mínima (S/)</label>
                  <input
                    type="number"
                    required
                    value={consumoMinimo}
                    onChange={(e) => setConsumoMinimo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Límite Máximo de Usos</label>
                  <input
                    type="number"
                    required
                    value={limiteUsos}
                    onChange={(e) => setLimiteUsos(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Fecha Límite de Vigencia</label>
                <input
                  type="date"
                  required
                  value={validoHasta}
                  onChange={(e) => setValidoHasta(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30 disabled:opacity-50"
                >
                  {guardando ? 'Guardando...' : 'Habilitar Cupón'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};