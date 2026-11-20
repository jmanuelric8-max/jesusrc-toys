import React from 'react';
import { Printer, Banknote, Smartphone, Filter } from 'lucide-react';

export const DashboardCierreCajaTab = ({
  fechaDesde,
  setFechaDesde,
  fechaHasta,
  setFechaHasta,
  reporte,
  onFiltrarFechas
}) => {
  const totalEfectivo = reporte?.registros
    ?.filter(r => r.metodo_pago === 'EFECTIVO' && r.estado_pedido !== 'ANULADO')
    ?.reduce((sum, r) => sum + Number(r.total_pagar), 0) || 0;

  const totalDigital = reporte?.registros
    ?.filter(r => r.metodo_pago !== 'EFECTIVO' && r.estado_pedido !== 'ANULADO')
    ?.reduce((sum, r) => sum + Number(r.total_pagar), 0) || 0;

  const baseImponible = reporte?.total_ventas ? (reporte.total_ventas / 1.18) : 0;
  const igvCalculado = reporte?.total_ventas ? (reporte.total_ventas - baseImponible) : 0;

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <form onSubmit={onFiltrarFechas} className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="flex items-center justify-between sm:justify-start space-x-2">
            <span className="text-xs font-bold text-slate-600">Desde:</span>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="flex-1 sm:flex-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-start space-x-2">
            <span className="text-xs font-bold text-slate-600">Hasta:</span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="flex-1 sm:flex-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 sm:py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filtrar Período</span>
          </button>
        </form>

        <button
          onClick={() => window.print()}
          className="w-full md:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Exportar Cierre de Caja a PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-slate-400 flex items-center space-x-1.5">
            <Banknote className="w-4 h-4 text-emerald-600" />
            <span>Efectivo en Caja Física</span>
          </span>
          <div className="text-2xl font-black text-emerald-600 font-mono">S/ {totalEfectivo.toFixed(2)}</div>
          <span className="text-[11px] text-slate-400">Total a verificar en gaveta física</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-slate-400 flex items-center space-x-1.5">
            <Smartphone className="w-4 h-4 text-indigo-600" />
            <span>Canales Digitales (Yape/Plin/POS)</span>
          </span>
          <div className="text-2xl font-black text-indigo-600 font-mono">S/ {totalDigital.toFixed(2)}</div>
          <span className="text-[11px] text-slate-400">Conciliado con cuentas bancarias</span>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-1">
          <span className="text-xs font-bold text-rose-400">Total Liquidado en Período</span>
          <div className="text-2xl font-black text-white font-mono">S/ {Number(reporte?.total_ventas || 0).toFixed(2)}</div>
          <div className="text-[11px] text-slate-400 font-mono">
            Base: S/ {baseImponible.toFixed(2)} • IGV 18%: S/ {igvCalculado.toFixed(2)}
          </div>
        </div>
      </div>

      <div id="seccion-cierre-pdf" className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="border-b pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="text-xl font-black text-slate-900 tracking-tight">JESÚS RC TOYS S.A.C.</div>
            <div className="text-xs text-slate-500 font-medium mt-0.5">RUC: 20608945123 — Distribución Oficial de Juguetes</div>
            <div className="text-[11px] text-slate-400">Av. Arnaldo Márquez 1250, Jesús María, Lima, Perú</div>
          </div>

          <div className="sm:text-right">
            <span className="inline-block bg-slate-900 text-white text-[10px] font-black uppercase px-3 py-1 rounded-lg">
              Informe de Arqueo y Cierre Contable
            </span>
            <div className="text-xs text-slate-500 font-mono mt-1">Período: {fechaDesde} al {fechaHasta}</div>
            <div className="text-[10px] text-slate-400">Generado el: {new Date().toLocaleString()}</div>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-3">
            Comprobantes de Pago Registrados ({reporte?.conteo || 0} operaciones)
          </h4>

          <div className="overflow-x-auto border border-slate-100 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Nº Comprobante</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Canal</th>
                  <th className="p-3">Método</th>
                  <th className="p-3 text-right">Base Gravada</th>
                  <th className="p-3 text-right">IGV (18%)</th>
                  <th className="p-3 text-right">Total Pagado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reporte?.registros?.length === 0 ? (
                  <tr><td colSpan="7" className="p-4 text-center text-slate-400">No hay ventas registradas en las fechas seleccionadas.</td></tr>
                ) : (
                  reporte?.registros?.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-mono font-bold text-rose-600 whitespace-nowrap">{r.comprobante}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{r.cliente_nombre}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{r.cliente_documento}</div>
                      </td>
                      <td className="p-3 font-semibold text-slate-600">{r.canal_venta}</td>
                      <td className="p-3 font-bold text-slate-800">{r.metodo_pago}</td>
                      <td className="p-3 text-right font-mono whitespace-nowrap">S/ {Number(r.subtotal_gravado).toFixed(2)}</td>
                      <td className="p-3 text-right font-mono text-slate-500 whitespace-nowrap">S/ {Number(r.total_igv).toFixed(2)}</td>
                      <td className="p-3 text-right font-mono font-black text-slate-900 whitespace-nowrap">S/ {Number(r.total_pagar).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border-t pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-2xl">
          <div className="text-xs text-slate-600 space-y-0.5">
            <div>Documento emitido conforme al Reglamento de Comprobantes de Pago de SUNAT.</div>
            <div className="text-[11px] text-slate-400">Auditoría contable interna — Sistema de Gestión Comercial Jesús RC Toys.</div>
          </div>

          <div className="w-full sm:w-auto text-right space-y-1">
            <div className="text-xs text-slate-500">Base Imponible: <strong className="font-mono text-slate-800">S/ {baseImponible.toFixed(2)}</strong></div>
            <div className="text-xs text-slate-500">Impuesto General a las Ventas (18%): <strong className="font-mono text-rose-600">S/ {igvCalculado.toFixed(2)}</strong></div>
            <div className="text-base font-black text-slate-900 pt-1 border-t">
              TOTAL RECAUDADO: <span className="font-mono text-emerald-700">S/ {Number(reporte?.total_ventas || 0).toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="pt-10 sm:pt-12 grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 text-center text-xs text-slate-600">
          <div>
            <div className="border-t border-slate-400 w-full max-w-[192px] mx-auto mb-2"></div>
            <div className="font-bold text-slate-900">Jesús Ramírez Cárdenas</div>
            <div className="text-[11px] text-slate-400">Gerente General — Jesús RC Toys S.A.C.</div>
          </div>

          <div>
            <div className="border-t border-slate-400 w-full max-w-[192px] mx-auto mb-2"></div>
            <div className="font-bold text-slate-900">Contador Público Colegiado</div>
            <div className="text-[11px] text-slate-400">C.P.C. Matrícula N° 45892 — Auditor Tributario</div>
          </div>
        </div>
      </div>
    </div>
  );
};