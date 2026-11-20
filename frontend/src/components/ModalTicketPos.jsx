import React, { useState } from 'react';
import { CheckCircle, X, Printer, Download, FileText } from 'lucide-react';
import { generarComprobantePdf } from '../utils/pdfGenerator';

export const ModalTicketPos = ({ ticket, empresa, onCerrar }) => {
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  if (!ticket) return null;

  const handleDescargarPdf = async () => {
    setDescargandoPdf(true);
    try {
      await generarComprobantePdf(ticket, empresa);
    } catch (err) {
      alert('Error generando comprobante PDF.');
    } finally {
      setDescargandoPdf(false);
    }
  };

  const nombreEmpresa = empresa?.nombre_comercial || 'JJ Toys';
  const rucEmpresa = empresa?.ruc || '20608945123';
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${rucEmpresa}|${ticket.tipo}|${ticket.comprobante}|${ticket.total}|${ticket.fecha}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in zoom-in-95">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
        
        <div className="flex justify-between items-center border-b pb-2">
          <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1">
            <CheckCircle className="w-4 h-4" />
            <span>VENTA REGISTRADA EXITOSAMENTE</span>
          </span>
          <button
            type="button"
            onClick={onCerrar}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formato de Ticket Térmico en Pantalla */}
        <div
          id="seccion-ticket-termico"
          className="font-mono text-[11px] space-y-2 p-3 bg-slate-50 rounded-2xl border border-slate-200"
        >
          <div className="text-center font-bold">
            <div className="text-sm uppercase">{nombreEmpresa}</div>
            <div>RUC: {rucEmpresa}</div>
            <div className="text-[10px] text-slate-500 font-normal">Av. Arnaldo Márquez 1250, Lima</div>
            <div className="border-t border-dashed my-2" />
            <div className="text-xs">{ticket.tipo} ELECTRÓNICA</div>
            <div className="text-xs text-rose-600">{ticket.comprobante}</div>
            <div className="text-[10px] text-slate-500 font-normal">{ticket.fecha}</div>
          </div>

          <div className="border-t border-dashed my-2" />
          <div>Cliente: {ticket.cliente}</div>
          <div>Doc: {ticket.documento}</div>
          <div className="border-t border-dashed my-2" />

          <div className="space-y-1">
            {ticket.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="truncate pr-2">
                  {it.cantidad}x {it.nombre}
                </span>
                <span className="shrink-0">
                  S/ {(Number(it.precio_oferta || it.precio_venta) * it.cantidad).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed my-2" />
          <div className="flex justify-between font-bold text-xs">
            <span>TOTAL PAGADO:</span>
            <span>S/ {Number(ticket.total).toFixed(2)}</span>
          </div>
          <div className="text-[10px] text-slate-500 text-center">Método: {ticket.metodo}</div>

          <div className="flex justify-center pt-2">
            <img
              src={qrUrl}
              alt="Código QR de Validación SUNAT"
              className="w-24 h-24 border p-1 rounded-xl bg-white shadow-xs"
            />
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDescargarPdf}
            disabled={descargandoPdf}
            className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{descargandoPdf ? 'Generando...' : 'Descargar PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>
        </div>

      </div>
    </div>
  );
};