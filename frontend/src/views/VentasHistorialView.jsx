import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { ModalVoucherVenta } from '../components/ModalVoucherVenta';
import { ModalConfirmacion } from '../components/ModalConfirmacion';
import { 
  Receipt, Printer, RotateCcw, Search, CheckCircle2, 
  X, FileSpreadsheet, Check, Eye
} from 'lucide-react';

export const VentasHistorialView = () => {
  const [ventas, setVentas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ticketParaImprimir, setTicketParaImprimir] = useState(null);
  const [voucherParaVer, setVoucherParaVer] = useState(null);
  const [mensajeExito, setMensajeExito] = useState('');
  const [procesandoAccion, setProcesandoAccion] = useState(false);

  // Estado para modales elegantes de confirmación/anulación
  const [ventaAConciliar, setVentaAConciliar] = useState(null);
  const [ventaAAnular, setVentaAAnular] = useState(null);

  useEffect(() => {
    cargarVentas();
  }, []);

  const cargarVentas = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/ventas');
      if (res.exito) setVentas(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const solicitarConciliarVoucher = (pedidoId, comprobante, numOp) => {
    setVentaAConciliar({ pedidoId, comprobante, numOp });
  };

  const confirmarConciliarVoucher = async () => {
    if (!ventaAConciliar) return;
    setProcesandoAccion(true);
    try {
      const res = await apiFetch('/ventas/conciliar-voucher', {
        method: 'PUT',
        body: JSON.stringify({ pedido_id: ventaAConciliar.pedidoId })
      });

      if (res.exito) {
        setVoucherParaVer(null);
        setMensajeExito(`¡Voucher conciliado! Comprobante ${ventaAConciliar.comprobante} marcado como PAGADO.`);
        setVentaAConciliar(null);
        cargarVentas();
        setTimeout(() => setMensajeExito(''), 5000);
      }
    } catch (err) {
      alert(err.message || 'Error al conciliar voucher.');
    } finally {
      setProcesandoAccion(false);
    }
  };

  const solicitarAnularVenta = (pedidoId, comprobante) => {
    setVentaAAnular({ pedidoId, comprobante });
  };

  const confirmarAnularVenta = async (motivo) => {
    if (!ventaAAnular) return;
    setProcesandoAccion(true);
    try {
      const res = await apiFetch('/ventas/anular', {
        method: 'POST',
        body: JSON.stringify({ pedido_id: ventaAAnular.pedidoId, motivo })
      });

      if (res.exito) {
        setMensajeExito(res.mensaje);
        setVentaAAnular(null);
        cargarVentas();
        setTimeout(() => setMensajeExito(''), 6000);
      }
    } catch (err) {
      alert(err.message || 'Error al anular comprobante.');
    } finally {
      setProcesandoAccion(false);
    }
  };

  const exportarVentasCSV = () => {
    if (ventas.length === 0) return alert('No hay ventas registradas.');

    const encabezados = [
      "ID Pedido", "Codigo Pedido", "Comprobante", "Tipo", "Fecha Emision",
      "Cliente", "DNI", "Canal Venta", "Metodo Pago", "Num Operacion Banco",
      "Subtotal Gravado (S/)", "IGV 18% (S/)", "Flete (S/)", "Total Pagado (S/)",
      "Puntos Ganados", "Estado Pedido"
    ];

    const filas = ventas.map(v => [
      v.pedido_id, v.codigo_pedido, v.comprobante, v.tipo_comprobante, v.created_at,
      `"${v.cliente_nombre}"`, v.cliente_documento, v.canal_venta, v.metodo_pago,
      `"${v.numero_operacion_banco || 'N/A'}"`,
      Number(v.subtotal_gravado).toFixed(2),
      Number(v.total_igv).toFixed(2),
      Number(v.costo_flete || 0).toFixed(2),
      Number(v.total_pagar).toFixed(2),
      v.puntos_ganados, v.estado_pedido
    ]);

    const contenidoCSV = "\uFEFF" + [encabezados.join(";"), ...filas.map(f => f.join(";"))].join("\n");
    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Ventas_Facturacion_JesusRC_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const ventasFiltradas = ventas.filter(v => 
    v.comprobante.toLowerCase().includes(busqueda.toLowerCase()) ||
    v.codigo_pedido.toLowerCase().includes(busqueda.toLowerCase()) ||
    v.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    v.cliente_documento.includes(busqueda)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Receipt className="w-7 h-7 text-rose-600" />
            <span>Historial de Ventas, Facturación y Vouchers</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Reimpresión de boletas con QR, inspección de vouchers Yape/Plin/Transferencia y anulación con reingreso a Kardex.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <button
            onClick={exportarVentasCSV}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Exportar Ventas (.CSV)</span>
          </button>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Buscar boleta, DNI o cliente..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 shadow-xs focus:ring-2 focus:ring-rose-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {cargando ? (
          <div className="text-center py-20 text-xs text-slate-500 font-semibold">
            Consultando registros de facturación en MySQL...
          </div>
        ) : ventasFiltradas.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No se encontraron ventas registradas.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                <tr>
                  <th className="py-3.5 px-4">Comprobante</th>
                  <th className="py-3.5 px-4">Fecha / Hora</th>
                  <th className="py-3.5 px-4">Cliente / DNI</th>
                  <th className="py-3.5 px-4">Canal / Método</th>
                  <th className="py-3.5 px-4">Detalle Ítems</th>
                  <th className="py-3.5 px-4 text-right">Importe Total</th>
                  <th className="py-3.5 px-4 text-center">Estado / Conciliación</th>
                  <th className="py-3.5 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ventasFiltradas.map((v) => {
                  const esAnulado = v.estado_pedido === 'ANULADO';
                  const pendienteConciliar = Number(v.pago_conciliado) === 0 && !esAnulado;

                  return (
                    <tr key={v.pedido_id} className={`transition ${esAnulado ? 'bg-rose-50/40 text-slate-400' : 'hover:bg-slate-50/80'}`}>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-black text-rose-600 text-xs">{v.comprobante}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{v.codigo_pedido}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-mono whitespace-nowrap text-[11px]">{v.created_at}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{v.cliente_nombre}</div>
                        <div className="text-[10px] text-slate-400 font-mono">DNI: {v.cliente_documento}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold block mb-1">
                          {v.canal_venta} • {v.metodo_pago}
                        </span>
                        {v.numero_operacion_banco && (
                          <div className="text-[10px] font-mono text-slate-500">Op: {v.numero_operacion_banco}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs truncate text-[11px] text-slate-600" title={v.resumen_items}>
                        {v.resumen_items}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 text-sm whitespace-nowrap">
                        S/ {Number(v.total_pagar).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {esAnulado ? (
                          <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded text-[10px] font-black uppercase">ANULADO</span>
                        ) : pendienteConciliar ? (
                          <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-black uppercase">VERIFICAR VOUCHER</span>
                        ) : (
                          <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-black uppercase">PAGADO (CONCILIADO)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center space-x-1.5">
                          {v.voucher_bancario_url && (
                            <button
                              onClick={() => setVoucherParaVer(v)}
                              title="Ver imagen del comprobante bancario"
                              className="px-2 py-1 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg text-[10px] font-bold transition border border-indigo-200 flex items-center space-x-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Voucher</span>
                            </button>
                          )}

                          {pendienteConciliar && (
                            <button
                              onClick={() => solicitarConciliarVoucher(v.pedido_id, v.comprobante, v.numero_operacion_banco)}
                              disabled={procesandoAccion}
                              title="Aprobar y conciliar depósito"
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition flex items-center space-x-1 shadow-xs cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Conciliar</span>
                            </button>
                          )}

                          <button
                            onClick={() => setTicketParaImprimir(v)}
                            title="Reimprimir Ticket Térmico con QR"
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {!esAnulado && (
                            <button
                              onClick={() => solicitarAnularVenta(v.pedido_id, v.comprobante)}
                              disabled={procesandoAccion}
                              title="Anular venta y reingresar mercadería al Kardex"
                              className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-lg transition border border-rose-200 cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {ticketParaImprimir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in zoom-in-95">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-slate-900">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                <Receipt className="w-4 h-4 text-rose-600" />
                <span>COPIA DE COMPROBANTE</span>
              </span>
              <button onClick={() => setTicketParaImprimir(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="font-mono text-[11px] space-y-2 p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="text-center font-bold">
                <div className="text-sm">JESÚS RC TOYS S.A.C.</div>
                <div>RUC: 20608945123</div>
                <div className="text-[10px] text-slate-500 font-normal">Av. Arnaldo Márquez 1250, Jesús María</div>
                <div className="border-t border-dashed my-2"></div>
                <div className="text-xs">{ticketParaImprimir.tipo_comprobante} ELECTRÓNICA</div>
                <div className="text-xs text-rose-600">{ticketParaImprimir.comprobante}</div>
                <div className="text-[10px] text-slate-500 font-normal">{ticketParaImprimir.created_at}</div>
              </div>

              <div className="border-t border-dashed my-2"></div>
              <div>Cliente: {ticketParaImprimir.cliente_nombre}</div>
              <div>Doc: {ticketParaImprimir.cliente_documento}</div>
              <div>Canal: {ticketParaImprimir.canal_venta} • {ticketParaImprimir.metodo_pago}</div>
              <div className="border-t border-dashed my-2"></div>

              <div>
                <div className="font-bold mb-1">Ítems:</div>
                <div className="text-[10px] text-slate-600">{ticketParaImprimir.resumen_items}</div>
              </div>

              <div className="border-t border-dashed my-2"></div>
              <div className="flex justify-between font-bold text-xs">
                <span>TOTAL PAGADO:</span>
                <span>S/ {Number(ticketParaImprimir.total_pagar).toFixed(2)}</span>
              </div>
              <div className="text-[10px] text-center text-slate-400">
                Base: S/ {Number(ticketParaImprimir.subtotal_gravado).toFixed(2)} | IGV 18%: S/ {Number(ticketParaImprimir.total_igv).toFixed(2)}
              </div>

              <div className="flex justify-center pt-2">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=20608945123|${ticketParaImprimir.tipo_comprobante}|${ticketParaImprimir.comprobante}|${ticketParaImprimir.total_pagar}|${ticketParaImprimir.created_at}`}
                  alt="QR Oficial SUNAT"
                  className="w-24 h-24 border p-1 rounded-xl bg-white shadow-xs"
                />
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Ticket</span>
            </button>
          </div>
        </div>
      )}

      <ModalVoucherVenta
        venta={voucherParaVer}
        procesando={procesandoAccion}
        alCerrar={() => setVoucherParaVer(null)}
        alConciliar={solicitarConciliarVoucher}
      />

      <ModalConfirmacion
        abierto={ventaAConciliar !== null}
        titulo="Confirmar Conciliación Bancaria"
        detalleExtra={
          ventaAConciliar
            ? `${ventaAConciliar.comprobante} • Op: ${ventaAConciliar.numOp || 'Sin referencia'}`
            : ''
        }
        descripcion="¿Confirmas que el depósito bancario/Yape/Plin ingresó a la cuenta de Jesús RC Toys S.A.C.? El pedido pasará a estado PAGADO."
        variante="exito"
        textoConfirmar="Aprobar y Conciliar"
        procesando={procesandoAccion}
        alCancelar={() => setVentaAConciliar(null)}
        alConfirmar={confirmarConciliarVoucher}
      />

      <ModalConfirmacion
        abierto={ventaAAnular !== null}
        titulo="Anular Comprobante de Venta"
        detalleExtra={ventaAAnular ? `Comprobante: ${ventaAAnular.comprobante}` : ''}
        descripcion="Esta acción devolverá automáticamente las unidades al inventario físico y registrará un AJUSTE POSITIVO en el Kardex."
        variante="peligro"
        textoConfirmar="Anular Comprobante"
        requiereMotivo={true}
        labelMotivo="Motivo de la anulación (auditoría en Kardex):"
        valorMotivoInicial="Devolución de cliente por cambio"
        placeholderMotivo="Ej: Error de digitación o devolución de producto..."
        procesando={procesandoAccion}
        alCancelar={() => setVentaAAnular(null)}
        alConfirmar={confirmarAnularVenta}
      />
    </div>
  );
};