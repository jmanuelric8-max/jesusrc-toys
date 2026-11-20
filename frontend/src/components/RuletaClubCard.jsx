import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Sparkles, CheckCircle2, Gift } from 'lucide-react';

const SEGMENTOS = [
  { texto: '+10 Pts', color: '#E11D48' },
  { texto: '+25 Pts', color: '#7C3AED' },
  { texto: '+5 Pts', color: '#2563EB' },
  { texto: '+50 Pts', color: '#D97706' },
  { texto: '+15 Pts', color: '#059669' },
  { texto: '💎 +100', color: '#0F172A' }
];

export const RuletaClubCard = ({ onPremioGanado }) => {
  const { mostrarToast, lanzarConfeti } = useToast();

  const [cargandoEstado, setCargandoEstado] = useState(true);
  const [yaGiroHoy, setYaGiroHoy] = useState(false);
  const [premioHoy, setPremioHoy] = useState(null);
  const [girando, setGirando] = useState(false);
  const [anguloRotacion, setAnguloRotacion] = useState(0);

  useEffect(() => {
    consultarEstado();
  }, []);

  const consultarEstado = async () => {
    setCargandoEstado(true);
    try {
      const res = await apiFetch('/clientes/estado-ruleta');
      if (res.exito && res.datos) {
        setYaGiroHoy(Boolean(res.datos.ya_giro_hoy));
        setPremioHoy(res.datos.premio_hoy || null);
      }
    } catch (e) {
    } finally {
      setCargandoEstado(false);
    }
  };

  const handleGirar = async () => {
    if (girando || yaGiroHoy) return;
    setGirando(true);

    try {
      const res = await apiFetch('/clientes/girar-ruleta', {
        method: 'POST'
      });

      if (res.exito && res.datos) {
        const { indice_premio, premio_texto, nuevos_puntos } = res.datos;
        const centroSegmento = indice_premio * 60 + 30;
        const vueltas = 5 * 360;
        const anguloFinal = vueltas + (360 - centroSegmento);

        setAnguloRotacion(anguloFinal);

        setTimeout(async () => {
          setGirando(false);
          setYaGiroHoy(true);
          setPremioHoy(premio_texto);
          lanzarConfeti(false);
          mostrarToast(
            `🎡 ¡Ganaste ${premio_texto}! Nuevo saldo: ${nuevos_puntos} Puntos Club`,
            'exito'
          );
          if (onPremioGanado) await onPremioGanado();
        }, 4600);
      }
    } catch (err) {
      setGirando(false);
      mostrarToast(err.message || 'No se pudo girar la ruleta en este momento.', 'aviso');
      consultarEstado();
    }
  };

  const fondoConico = `conic-gradient(${SEGMENTOS.map(
    (s, i) => `${s.color} ${i * 60}deg ${(i + 1) * 60}deg`
  ).join(', ')})`;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      
      {/* Ruleta Giratoria Visual */}
      <div className="flex flex-col items-center justify-center relative py-2">
        {/* Puntero superior ▼ */}
        <div className="z-20 -mb-3 drop-shadow-md">
          <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-400" />
        </div>

        <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full p-2 bg-slate-900 shadow-2xl border-4 border-amber-400">
          <div
            className="w-full h-full rounded-full relative overflow-hidden"
            style={{
              background: fondoConico,
              transform: `rotate(${anguloRotacion}deg)`,
              transition: girando
                ? 'transform 4.5s cubic-bezier(0.15, 0.85, 0.22, 1)'
                : 'none'
            }}
          >
            {SEGMENTOS.map((seg, i) => (
              <div
                key={i}
                className="absolute inset-0 flex justify-center pt-5 pointer-events-none"
                style={{ transform: `rotate(${i * 60 + 30}deg)` }}
              >
                <span className="text-[11px] font-black text-white drop-shadow-sm tracking-tight">
                  {seg.texto}
                </span>
              </div>
            ))}
          </div>

          {/* Botón central */}
          <button
            type="button"
            onClick={handleGirar}
            disabled={cargandoEstado || girando || yaGiroHoy}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-white text-slate-900 font-black text-[10px] uppercase tracking-wider shadow-xl border-4 border-amber-400 flex items-center justify-center cursor-pointer disabled:opacity-60 z-10 hover:scale-105 transition"
          >
            {girando ? '...' : yaGiroHoy ? 'OK' : 'GIRAR'}
          </button>
        </div>
      </div>

      {/* Información y Acción */}
      <div className="space-y-4 text-center md:text-left">
        <div>
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Premio Diario del Club</span>
          </span>
          <h3 className="text-xl font-black text-slate-900 tracking-tight mt-2">
            🎡 Ruleta de la Suerte JJ Toys
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Gira la ruleta gratis una vez al día y acumula hasta <strong>+100 Puntos Club</strong> canjeables directamente en tus compras Web, App o tienda física.
          </p>
        </div>

        {cargandoEstado ? (
          <div className="text-xs text-slate-400 font-semibold">Verificando disponibilidad diaria...</div>
        ) : yaGiroHoy ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 flex items-center space-x-2.5 justify-center md:justify-start">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="font-black">¡Premio de hoy reclamado!</div>
              <div className="text-[11px] text-emerald-700">
                Ganaste <strong>{premioHoy}</strong>. Vuelve mañana para un nuevo giro.
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGirar}
            disabled={girando}
            className="w-full md:w-auto px-6 py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-600/30 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            <Gift className="w-4 h-4" />
            <span>{girando ? 'Girando Ruleta...' : '¡Girar Ruleta Gratis Hoy!'}</span>
          </button>
        )}
      </div>

    </div>
  );
};