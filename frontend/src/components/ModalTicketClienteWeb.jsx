import React from 'react';
import { X, Printer, Receipt, CheckCircle } from 'lucide-react';

export const ModalTicketClienteWeb = ({ abierto, alCerrar, pedido }) => {
  if (!abierto || !pedido) return null;

  const qrData = `20608945123|${pedido.tipo_comprobante}|${pedido.comprobante}|${pedido.total_pagar}|${pedido.created_at}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in zoom-in-95">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
        
        {/* Cabecera */}
        <div className="flex justify-between items-center border-b pb-2">
          <span className="text-xs font-bold text-slate-700 flex items-center space-x-1">
            <Receipt className="w-4 h-4 text-rose-600" />
            <span>Comprobante Electrónico Oficial</span>
          </span>
          <button
            onClick={alCerrar}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ticket Térmico Imprimible */}
        <div className="font-mono text-[11px] space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="text-center font-bold">
            <div className="text-sm">JESÚS RC TOYS S.A.C.</div>
            <div>RUC: 20608945123</div>
            <div className="text-[10px] text-slate-500 font-normal">Av. Arnaldo Márquez 1250, Jesús María, Lima</div>
            <div className="border-t border-dashed my-2 border-slate-300"></div>
            <div className="text-xs">{pedido.tipo_comprobante} ELECTRÓNICA</div>
            <div className="text-xs text-rose-600 font-black">{pedido.comprobante}</div>
            <div className="text-[10px] text-slate-500 font-normal">{pedido.created_at}</div>
          </div>

          <div className="border-t border-dashed my-2 border-slate-300"></div>
          <div>Código Orden: <strong>{pedido.codigo_pedido}</strong></div>
          <div>Canal: Web Oficial • {pedido.metodo_pago}</div>
          <div>Destino: {pedido.direccion_destino}</div>

          <div className="border-t border-dashed my-2 border-slate-300"></div>
          <div>
            <div className="font-bold mb-1">Artículos:</div>
            <div className="text-[10px] text-slate-600 leading-relaxed">{pedido.resumen_items}</div>
          </div>

          <div className="border-t border-dashed my-2 border-slate-300"></div>
          <div className="flex justify-between font-bold text-xs">
            <span>TOTAL PAGADO:</span>
            <span>S/ {Number(pedido.total_pagar).toFixed(2)}</span>
          </div>

          <div className="flex justify-center pt-2">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(qrData)}`}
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
          <span>Imprimir Comprobante</span>
        </button>

      </div>
    </div>
  );
};