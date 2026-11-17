import React from 'react';
import { CheckCircle, X, Printer } from 'lucide-react';

export const ModalTicketPos = ({ ticket, onCerrar }) => {
  if (!ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in zoom-in-95">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
        <div className="flex justify-between items-center border-b pb-2">
          <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1">
            <CheckCircle className="w-4 h-4" />
            <span>VENTA EXITOSA</span>
          </span>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div id="seccion-ticket-termico" className="font-mono text-[11px] space-y-2 p-3 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="text-center font-bold">
            <div className="text-sm">JESÚS RC TOYS S.A.C.</div>
            <div>RUC: 20608945123</div>
            <div className="text-[10px] text-slate-500 font-normal">Av. Arnaldo Márquez 1250, Lima</div>
            <div className="border-t border-dashed my-2"></div>
            <div className="text-xs">{ticket.tipo} ELECTRÓNICA</div>
            <div className="text-xs text-rose-600">{ticket.comprobante}</div>
            <div className="text-[10px] text-slate-500 font-normal">{ticket.fecha}</div>
          </div>

          <div className="border-t border-dashed my-2"></div>
          <div>Cliente: {ticket.cliente}</div>
          <div>Doc: {ticket.documento}</div>
          <div className="border-t border-dashed my-2"></div>

          <div className="space-y-1">
            {ticket.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{it.cantidad}x {it.nombre.substring(0, 18)}</span>
                <span>S/ {(Number(it.precio_oferta || it.precio_venta) * it.cantidad).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed my-2"></div>
          <div className="flex justify-between font-bold text-xs">
            <span>TOTAL PAGADO:</span>
            <span>S/ {ticket.total.toFixed(2)}</span>
          </div>
          <div className="text-[10px] text-slate-500 text-center">Método: {ticket.metodo}</div>

          <div className="flex justify-center pt-2">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=20608945123|${ticket.tipo}|${ticket.comprobante}|${ticket.total}|${ticket.fecha}`}
              alt="Código QR de Validación SUNAT"
              className="w-24 h-24 border p-1 rounded-xl bg-white shadow-xs"
            />
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir Ticket Térmico</span>
        </button>
      </div>
    </div>
  );
};