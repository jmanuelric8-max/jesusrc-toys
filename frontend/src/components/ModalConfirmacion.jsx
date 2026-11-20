import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X, ShieldAlert } from 'lucide-react';

export const ModalConfirmacion = ({
  abierto,
  titulo = 'Confirmar Acción',
  descripcion = '',
  detalleExtra = '',
  variante = 'peligro', // 'peligro' | 'exito' | 'aviso'
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  requiereMotivo = false,
  labelMotivo = 'Motivo de la operación',
  valorMotivoInicial = '',
  placeholderMotivo = 'Escribe el motivo...',
  procesando = false,
  alCancelar,
  alConfirmar
}) => {
  const [motivo, setMotivo] = useState(valorMotivoInicial);

  useEffect(() => {
    if (abierto) {
      setMotivo(valorMotivoInicial || '');
    }
  }, [abierto, valorMotivoInicial]);

  if (!abierto) return null;

  const estilos = {
    peligro: {
      icono: AlertTriangle,
      iconoClase: 'bg-rose-50 text-rose-600 border-rose-200',
      botonClase: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/30'
    },
    exito: {
      icono: CheckCircle2,
      iconoClase: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      botonClase: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
    },
    aviso: {
      icono: ShieldAlert,
      iconoClase: 'bg-amber-50 text-amber-600 border-amber-200',
      botonClase: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/30'
    }
  };

  const cfg = estilos[variante] || estilos.peligro;
  const Icono = cfg.icono;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (requiereMotivo && !motivo.trim()) return;
    alConfirmar(requiereMotivo ? motivo.trim() : undefined);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in"
      onClick={() => {
        if (!procesando) alCancelar();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className={`p-3 rounded-2xl border shrink-0 ${cfg.iconoClase}`}>
              <Icono className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 tracking-tight">{titulo}</h3>
              {detalleExtra && (
                <p className="text-[11px] font-mono font-bold text-rose-600 mt-0.5">{detalleExtra}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={procesando}
            onClick={alCancelar}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {descripcion && (
          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
            {descripcion}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {requiereMotivo && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                {labelMotivo}
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder={placeholderMotivo}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white"
              />
            </div>
          )}

          <div className="flex space-x-2 pt-1">
            <button
              type="button"
              disabled={procesando}
              onClick={alCancelar}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {textoCancelar}
            </button>

            <button
              type="submit"
              disabled={procesando || (requiereMotivo && !motivo.trim())}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition shadow-lg cursor-pointer disabled:opacity-50 ${cfg.botonClase}`}
            >
              {procesando ? 'Procesando...' : textoConfirmar}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};