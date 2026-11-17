import React from 'react';
import { X, Image as ImageIcon, Check } from 'lucide-react';

export const ModalVoucherVenta = ({ venta, procesando, alCerrar, alConciliar }) => {
  if (!venta) return null;

  const pendiente = Number(venta.pago_conciliado) === 0 && venta.estado_pedido !== 'ANULADO';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2">
            <ImageIcon className="w-5 h-5 text-rose-600" />
            <div>
              <h3 className="font-black text-sm text-slate-900">Comprobante Bancario Adjunto</h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {venta.comprobante} • Op: {venta.numero_operacion_banco || 'N/A'}
              </p>
            </div>
          </div>
          <button type="button" onClick={alCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3 flex items-center justify-center max-h-96 overflow-hidden">
          <img
            src={venta.voucher_bancario_url}
            alt="Voucher bancario"
            className="max-h-80 max-w-full object-contain rounded-xl"
          />
        </div>

        <div className="flex items-center justify-between text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
          <div>
            <div className="font-bold text-slate-900">{venta.cliente_nombre}</div>
            <div className="text-[11px] text-slate-500">Método: {venta.metodo_pago}</div>
          </div>
          <div className="text-right font-mono font-black text-base text-rose-600">
            S/ {Number(venta.total_pagar).toFixed(2)}
          </div>
        </div>

        <div className="flex space-x-2">
          <button
            type="button"
            onClick={alCerrar}
            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
          >
            Cerrar
          </button>

          {pendiente && (
            <button
              type="button"
              disabled={procesando}
              onClick={() => alConciliar(venta.pedido_id, venta.comprobante, venta.numero_operacion_banco)}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md disabled:opacity-50 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Aprobar y Conciliar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};