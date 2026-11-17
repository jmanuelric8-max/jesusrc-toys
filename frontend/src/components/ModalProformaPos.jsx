import React from 'react';
import { FileText, X, Printer } from 'lucide-react';

export const ModalProformaPos = ({ proforma, onCerrar }) => {
  if (!proforma) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in zoom-in-95">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
        <div className="flex justify-between items-center border-b pb-2">
          <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
            <FileText className="w-4 h-4 text-rose-600" />
            <span>COTIZACIÓN / PROFORMA COMERCIAL B2B</span>
          </span>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border p-4 rounded-2xl bg-slate-50 space-y-3 text-xs">
          <div className="flex justify-between items-start border-b pb-2">
            <div>
              <div className="font-black text-sm">JESÚS RC TOYS S.A.C.</div>
              <div className="text-[10px] text-slate-500">RUC: 20608945123 • Jesús María, Lima</div>
            </div>
            <div className="text-right">
              <div className="font-mono font-bold text-rose-600">{proforma.codigo}</div>
              <div className="text-[10px] text-slate-400">Emisión: {proforma.fecha}</div>
            </div>
          </div>

          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Dirigido a:</span>
            <div className="font-bold text-slate-800">{proforma.cliente}</div>
            <div className="text-[11px] text-slate-500 font-mono">Documento: {proforma.documento}</div>
          </div>

          <div className="border-t pt-2 space-y-1">
            {proforma.items.map((it, idx) => (
              <div key={idx} className="flex justify-between text-[11px]">
                <span>{it.cantidad}x {it.nombre} ({it.marca})</span>
                <span className="font-mono font-semibold">S/ {(Number(it.precio_oferta || it.precio_venta) * it.cantidad).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="border-t pt-2 space-y-1 text-right">
            <div className="text-slate-500 text-[11px]">Base Imponible: S/ {(proforma.subtotal / 1.18).toFixed(2)}</div>
            <div className="text-slate-500 text-[11px]">IGV Oficial (18%): S/ {(proforma.subtotal - (proforma.subtotal / 1.18)).toFixed(2)}</div>
            <div className="text-sm font-black text-slate-900 pt-1 border-t">
              TOTAL COTIZADO: S/ {proforma.subtotal.toFixed(2)}
            </div>
          </div>

          <div className="text-[10px] text-slate-400 border-t pt-2">
            * Precios en moneda nacional (PEN). {proforma.validez}. No incluye reserva de inventario físico hasta confirmación de pago.
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition shadow-md cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir Proforma Oficial</span>
        </button>
      </div>
    </div>
  );
};