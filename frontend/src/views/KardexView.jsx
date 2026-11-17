import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { AlertasQuiebrePanel } from '../components/AlertasQuiebrePanel';
import { ModalAjusteKardex } from '../components/ModalAjusteKardex';
import { 
  ClipboardList, 
  ArrowDownRight, 
  ArrowUpRight, 
  FileSpreadsheet, 
  CheckCircle2, 
  SlidersHorizontal,
  DollarSign,
  TrendingUp,
  Package,
  PiggyBank,
  Filter
} from 'lucide-react';

export const KardexView = () => {
  const [movimientos, setMovimientos] = useState([]);
  const [juguetes, setJuguetes] = useState([]);
  const [tipoFiltro, setTipoFiltro] = useState('');
  const [jugueteFiltro, setJugueteFiltro] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [cargando, setCargando] = useState(true);

  const [modalAjusteAbierto, setModalAjusteAbierto] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [triggerAlertas, setTriggerAlertas] = useState(0);

  useEffect(() => {
    cargarJuguetes();
  }, []);

  useEffect(() => {
    cargarKardex();
  }, [tipoFiltro, jugueteFiltro, fechaDesde, fechaHasta]);

  const cargarKardex = async () => {
    setCargando(true);
    try {
      const params = new URLSearchParams();
      if (tipoFiltro) params.append('tipo', tipoFiltro);
      if (jugueteFiltro) params.append('juguete_id', jugueteFiltro);
      if (fechaDesde) params.append('desde', fechaDesde);
      if (fechaHasta) params.append('hasta', fechaHasta);

      const queryStr = params.toString();
      const res = await apiFetch(queryStr ? `/kardex?${queryStr}` : '/kardex');
      if (res.exito) setMovimientos(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const cargarJuguetes = async () => {
    try {
      const res = await apiFetch('/juguetes');
      if (res.exito && res.datos) {
        setJuguetes(res.datos);
      }
    } catch (err) {}
  };

  const handleAjustado = (mensaje) => {
    setMensajeExito(mensaje);
    cargarKardex();
    cargarJuguetes();
    setTriggerAlertas(prev => prev + 1);
    setTimeout(() => setMensajeExito(''), 6000);
  };

  const capitalInvertido = juguetes.reduce((sum, j) => sum + (Number(j.precio_compra) * j.stock_actual), 0);
  const valorVentaProyectado = juguetes.reduce((sum, j) => sum + (Number(j.precio_venta) * j.stock_actual), 0);
  const gananciaBrutaProyectada = valorVentaProyectado - capitalInvertido;
  const totalUnidadesAlmacen = juguetes.reduce((sum, j) => sum + j.stock_actual, 0);

  const exportarCSV = () => {
    if (movimientos.length === 0) return alert('No hay movimientos registrados para exportar.');

    const encabezados = [
      "ID Movimiento", "Fecha y Hora", "Producto", "Marca", "SKU",
      "Tipo Movimiento", "Stock Anterior", "Cantidad Movida",
      "Stock Resultante", "Costo / Precio Unitario (S/)",
      "Glosa de Referencia", "Usuario Responsable", "Rol"
    ];

    const filas = movimientos.map(m => [
      m.id, m.created_at, `"${m.juguete_nombre.replace(/"/g, '""')}"`,
      `"${m.marca}"`, m.codigo_sku, m.tipo_movimiento,
      m.stock_anterior, m.cantidad, m.stock_actual,
      Number(m.costo_unitario).toFixed(2),
      `"${m.glosa_referencia.replace(/"/g, '""')}"`,
      `"${m.responsable_movimiento}"`, m.responsable_rol
    ]);

    const contenidoCSV = "\uFEFF" + [encabezados.join(";"), ...filas.map(f => f.join(";"))].join("\n");
    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Kardex_Auditoria_JesusRC_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <ClipboardList className="w-7 h-7 text-rose-600" />
            <span>Kardex Físico, Quiebres y Auditoría</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Control de inventario permanente: Entradas, Salidas, Quiebres de Stock y filtros avanzados por producto/fecha.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setModalAjusteAbierto(true)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-rose-400" />
            <span>Ajuste de Inventario</span>
          </button>

          <button
            onClick={exportarCSV}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Exportar (.CSV)</span>
          </button>
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* Panel Detallado de Alertas de Quiebre de Stock */}
      <AlertasQuiebrePanel recargarTrigger={triggerAlertas} />

      {/* 4 Tarjetas de Valorización */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center space-x-1 uppercase">
            <PiggyBank className="w-3.5 h-3.5 text-indigo-600" />
            <span>Capital Invertido (Costo)</span>
          </span>
          <div className="text-xl font-black text-slate-900 font-mono">S/ {capitalInvertido.toFixed(2)}</div>
          <span className="text-[10px] text-slate-400">Costo total de adquisición</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center space-x-1 uppercase">
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            <span>Venta Total Proyectada</span>
          </span>
          <div className="text-xl font-black text-emerald-600 font-mono">S/ {valorVentaProyectado.toFixed(2)}</div>
          <span className="text-[10px] text-slate-400">A precio comercial oficial</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center space-x-1 uppercase">
            <TrendingUp className="w-3.5 h-3.5 text-rose-600" />
            <span>Margen Bruto Estimado</span>
          </span>
          <div className="text-xl font-black text-rose-600 font-mono">S/ {gananciaBrutaProyectada.toFixed(2)}</div>
          <span className="text-[10px] text-slate-400 font-bold">
            +{capitalInvertido > 0 ? ((gananciaBrutaProyectada / capitalInvertido) * 100).toFixed(1) : 0}% rentabilidad
          </span>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-1">
          <span className="text-[11px] font-bold text-rose-400 flex items-center space-x-1 uppercase">
            <Package className="w-3.5 h-3.5 text-rose-400" />
            <span>Unidades en Almacén</span>
          </span>
          <div className="text-xl font-black text-white font-mono">{totalUnidadesAlmacen} unidades</div>
          <span className="text-[10px] text-slate-400 font-mono">En {juguetes.length} productos registrados</span>
        </div>
      </div>

      {/* Barra de Filtros Avanzados (Tipo, Producto, Fechas) */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex items-center space-x-1 text-xs font-bold text-slate-600 mr-1">
          <Filter className="w-4 h-4 text-rose-600" />
          <span>Filtros:</span>
        </div>

        <select
          value={tipoFiltro}
          onChange={(e) => setTipoFiltro(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
        >
          <option value="">Todos los movimientos</option>
          <option value="ENTRADA_COMPRA">Entradas por Compra</option>
          <option value="SALIDA_VENTA">Salidas por Venta</option>
          <option value="AJUSTE_POSITIVO">Ajustes Positivos (+)</option>
          <option value="AJUSTE_NEGATIVO">Ajustes Negativos (-)</option>
        </select>

        <select
          value={jugueteFiltro}
          onChange={(e) => setJugueteFiltro(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold max-w-xs"
        >
          <option value="">Todos los juguetes</option>
          {juguetes.map(j => (
            <option key={j.id} value={j.id}>{j.nombre} ({j.codigo_sku})</option>
          ))}
        </select>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-500 font-semibold">Desde:</span>
          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
          <span className="text-slate-500 font-semibold">Hasta:</span>
          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        {(tipoFiltro || jugueteFiltro || fechaDesde || fechaHasta) && (
          <button
            type="button"
            onClick={() => { setTipoFiltro(''); setJugueteFiltro(''); setFechaDesde(''); setFechaHasta(''); }}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      {/* Tabla Kardex */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {cargando ? (
          <div className="text-center py-16 text-xs text-slate-500 font-semibold">
            Consultando registros en el Kardex contable...
          </div>
        ) : movimientos.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No se registran movimientos con estos filtros.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                <tr>
                  <th className="py-3.5 px-4">Fecha / Hora</th>
                  <th className="py-3.5 px-4">Producto & SKU</th>
                  <th className="py-3.5 px-4">Tipo Movimiento</th>
                  <th className="py-3.5 px-4 text-center">Stock Ant.</th>
                  <th className="py-3.5 px-4 text-center">Cantidad</th>
                  <th className="py-3.5 px-4 text-center">Stock Nuevo</th>
                  <th className="py-3.5 px-4 text-right">Costo / Precio</th>
                  <th className="py-3.5 px-4">Glosa de Referencia</th>
                  <th className="py-3.5 px-4">Responsable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movimientos.map((m) => {
                  const esEntrada = m.tipo_movimiento.includes('ENTRADA') || m.tipo_movimiento.includes('POSITIVO');
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">{m.created_at}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{m.juguete_nombre}</div>
                        <div className="text-[10px] text-slate-400 font-mono">SKU: {m.codigo_sku} ({m.marca})</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10px] font-black ${
                          esEntrada ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {esEntrada ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          <span>{m.tipo_movimiento.replace('_', ' ')}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-500">{m.stock_anterior} un.</td>
                      <td className={`py-3 px-4 text-center font-black ${esEntrada ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {esEntrada ? `+${m.cantidad}` : `-${m.cantidad}`}
                      </td>
                      <td className="py-3 px-4 text-center font-extrabold text-slate-900 bg-slate-50/50">{m.stock_actual} un.</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">S/ {Number(m.costo_unitario).toFixed(2)}</td>
                      <td className="py-3 px-4 text-slate-600 text-[11px]">{m.glosa_referencia}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{m.responsable_movimiento}</div>
                        <div className="text-[10px] text-rose-600 font-bold">{m.responsable_rol}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalAjusteKardex
        abierto={modalAjusteAbierto}
        juguetes={juguetes}
        alCerrar={() => setModalAjusteAbierto(false)}
        alAjustado={handleAjustado}
      />
    </div>
  );
};