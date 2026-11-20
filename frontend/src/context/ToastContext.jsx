import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { sonidoPop, sonidoExito, sonidoCampana, sonidoAviso } from '../utils/soundEffects';

const ToastContext = createContext();

function detectarTipoMensaje(texto = '') {
  const t = texto.toLowerCase();
  if (
    t.includes('error') ||
    t.includes('no pudo') ||
    t.includes('no existe') ||
    t.includes('inválid') ||
    t.includes('insuficiente') ||
    t.includes('menor al total') ||
    t.includes('no localizado')
  ) {
    return 'error';
  }
  if (
    t.includes('éxito') ||
    t.includes('exitos') ||
    t.includes('registrado') ||
    t.includes('aplicado') ||
    t.includes('guardado') ||
    t.includes('agregado') ||
    t.includes('conciliado') ||
    t.includes('ganaste')
  ) {
    return 'exito';
  }
  if (
    t.includes('inicia sesión') ||
    t.includes('complete') ||
    t.includes('ingrese') ||
    t.includes('agregue') ||
    t.includes('vacía') ||
    t.includes('selecciona')
  ) {
    return 'aviso';
  }
  return 'info';
}

const ESTILOS_TOAST = {
  exito: {
    borde: 'border-emerald-300 dark:border-emerald-700',
    iconoBg: 'bg-emerald-100 text-emerald-600',
    barra: 'bg-emerald-500',
    titulo: '¡Listo!',
    Icono: CheckCircle2
  },
  error: {
    borde: 'border-rose-300 dark:border-rose-700',
    iconoBg: 'bg-rose-100 text-rose-600',
    barra: 'bg-rose-600',
    titulo: 'Atención',
    Icono: AlertCircle
  },
  aviso: {
    borde: 'border-amber-300 dark:border-amber-700',
    iconoBg: 'bg-amber-100 text-amber-600',
    barra: 'bg-amber-500',
    titulo: 'Aviso',
    Icono: AlertTriangle
  },
  info: {
    borde: 'border-indigo-300 dark:border-indigo-700',
    iconoBg: 'bg-indigo-100 text-indigo-600',
    barra: 'bg-indigo-500',
    titulo: 'Información',
    Icono: Info
  }
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const cerrarToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const mostrarToast = useCallback(
    (mensaje, tipo = null) => {
      if (!mensaje) return;
      const id = Date.now() + Math.random();
      const tipoFinal = tipo || detectarTipoMensaje(String(mensaje));

      // Emisión de efecto sonoro sintetizado según la acción
      if (tipoFinal === 'exito') {
        sonidoExito();
      } else if (tipoFinal === 'error' || tipoFinal === 'aviso') {
        sonidoAviso();
      } else {
        sonidoPop();
      }

      setToasts((prev) => [...prev.slice(-3), { id, mensaje: String(mensaje), tipo: tipoFinal }]);

      setTimeout(() => {
        cerrarToast(id);
      }, 4200);
    },
    [cerrarToast]
  );

  const lanzarConfeti = useCallback((suave = false) => {
    try {
      sonidoCampana();
      confetti({
        particleCount: suave ? 45 : 130,
        spread: suave ? 55 : 85,
        origin: { y: 0.65 }
      });
    } catch (e) {}
  }, []);

  useEffect(() => {
    const alertOriginal = window.alert;
    window.alert = (msg) => {
      mostrarToast(String(msg || ''), null);
    };
    return () => {
      window.alert = alertOriginal;
    };
  }, [mostrarToast]);

  return (
    <ToastContext.Provider value={{ mostrarToast, lanzarConfeti }}>
      {children}

      {/* Contenedor flotante de notificaciones Toast */}
      <div className="fixed top-24 right-4 z-[100] w-[calc(100%-2rem)] max-w-sm space-y-2.5 pointer-events-none">
        {toasts.map((t) => {
          const cfg = ESTILOS_TOAST[t.tipo] || ESTILOS_TOAST.info;
          const Icono = cfg.Icono;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl border ${cfg.borde} shadow-2xl overflow-hidden animate-in fade-in slide-in-from-right-5`}
            >
              <div className="p-3.5 flex items-start space-x-3">
                <div className={`p-2 rounded-xl shrink-0 ${cfg.iconoBg}`}>
                  <Icono className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-black text-slate-900 uppercase tracking-wide">
                    {cfg.titulo}
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-snug mt-0.5 break-words">
                    {t.mensaje}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => cerrarToast(t.id)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-full h-1 bg-slate-100 dark:bg-slate-800">
                <div className={`h-full ${cfg.barra} animate-toast-shrink`} />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);