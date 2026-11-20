import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Award, Sparkles, QrCode, RotateCw, ShieldCheck } from 'lucide-react';

const ESTILOS_NIVEL = {
  PLATINUM: {
    fondo: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 45%, #312E81 100%)',
    borde: 'rgba(192, 132, 252, 0.55)',
    badge: 'bg-purple-400/20 border-purple-300/50 text-purple-200',
    holo: 'conic-gradient(from 120deg, rgba(168,85,247,0.35), rgba(56,189,248,0.35), rgba(244,114,182,0.35), rgba(168,85,247,0.35))',
    icono: '💎'
  },
  ORO: {
    fondo: 'linear-gradient(135deg, #1C1917 0%, #451A03 50%, #78350F 100%)',
    borde: 'rgba(251, 191, 36, 0.6)',
    badge: 'bg-amber-400/20 border-amber-300/50 text-amber-200',
    holo: 'conic-gradient(from 120deg, rgba(251,191,36,0.4), rgba(245,158,11,0.3), rgba(254,240,138,0.4), rgba(251,191,36,0.4))',
    icono: '👑'
  },
  PLATA: {
    fondo: 'linear-gradient(135deg, #0F172A 0%, #334155 55%, #475569 100%)',
    borde: 'rgba(203, 213, 225, 0.5)',
    badge: 'bg-slate-200/20 border-slate-200/50 text-slate-100',
    holo: 'conic-gradient(from 120deg, rgba(226,232,240,0.35), rgba(148,163,184,0.3), rgba(255,255,255,0.4), rgba(226,232,240,0.35))',
    icono: '🥈'
  },
  ESTANDAR: {
    fondo: 'linear-gradient(135deg, #090D1A 0%, #1E293B 55%, #881337 100%)',
    borde: 'rgba(251, 113, 133, 0.45)',
    badge: 'bg-rose-400/20 border-rose-300/40 text-rose-100',
    holo: 'conic-gradient(from 120deg, rgba(244,63,94,0.32), rgba(251,191,36,0.28), rgba(56,189,248,0.28), rgba(244,63,94,0.32))',
    icono: '🧸'
  }
};

export const TarjetaVip3D = ({
  usuario,
  puntos = 0,
  nivel = 'ESTANDAR',
  solesPorPunto = 0.05,
  documento = ''
}) => {
  const [empresa, setEmpresa] = useState({ nombre_comercial: 'JJ Toys', ruc: '20608945123' });
  const [rotacion, setRotacion] = useState({ x: 0, y: 0 });
  const [brillo, setBrillo] = useState({ x: 50, y: 50, activo: false });
  const [girada, setGirada] = useState(false);

  useEffect(() => {
    apiFetch('/empresa/configuracion')
      .then((res) => {
        if (res.exito && res.datos) setEmpresa(res.datos);
      })
      .catch(() => {});
  }, []);

  const nivelKey = String(nivel || 'ESTANDAR').toUpperCase();
  const tema = ESTILOS_NIVEL[nivelKey] || ESTILOS_NIVEL.ESTANDAR;

  const equivalenciaSoles = (Number(puntos) * Number(solesPorPunto)).toFixed(2);
  const siguienteMeta = puntos >= 1000 ? 1000 : puntos >= 500 ? 1000 : puntos >= 100 ? 500 : 100;
  const nombreSiguiente =
    puntos >= 1000 ? 'PLATINUM (Nivel Máximo)' : puntos >= 500 ? 'PLATINUM' : puntos >= 100 ? 'ORO' : 'PLATA';
  const progresoPct = puntos >= 1000 ? 100 : Math.min(100, Math.round((puntos / siguienteMeta) * 100));

  const codigoSocio = `CLUB-${String(usuario?.id || 1).padStart(5, '0')}`;
  const docMostrar = documento || usuario?.numero_documento || usuario?.email || codigoSocio;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `${docMostrar}|${codigoSocio}|${nivelKey}`
  )}`;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 18;
    const rotX = (0.5 - py) * 14;
    setRotacion({ x: rotX, y: rotY });
    setBrillo({ x: px * 100, y: py * 100, activo: true });
  };

  const handleMouseLeave = () => {
    setRotacion({ x: 0, y: 0 });
    setBrillo((prev) => ({ ...prev, activo: false }));
  };

  return (
    <div
      className="w-full max-w-2xl mx-auto select-none cursor-pointer"
      style={{ perspective: '1200px' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => setGirada((prev) => !prev)}
      title="Mueve el cursor para efecto 3D • Haz clic para girar y ver tu QR"
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotacion.x}deg) rotateY(${rotacion.y}deg)`,
          transition: brillo.activo
            ? 'transform 0.08s ease-out'
            : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        <div
          className="relative w-full min-h-[340px] sm:min-h-[285px]"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateY(${girada ? 180 : 0}deg)`,
            transition: 'transform 0.75s cubic-bezier(0.4, 0.2, 0.2, 1)'
          }}
        >
          {/* ======================== CARA FRONTAL ======================== */}
          <div
            className="absolute inset-0 rounded-3xl p-5 sm:p-8 text-white shadow-2xl overflow-hidden flex flex-col justify-between"
            style={{
              background: tema.fondo,
              border: `1.5px solid ${tema.borde}`,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden'
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-300"
              style={{
                opacity: brillo.activo ? 0.85 : 0.2,
                background: `radial-gradient(circle at ${brillo.x}% ${brillo.y}%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.05) 35%, transparent 70%)`
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none mix-blend-overlay transition-opacity duration-300"
              style={{
                opacity: brillo.activo ? 0.65 : 0.15,
                background: tema.holo,
                backgroundPosition: `${brillo.x}% ${brillo.y}%`
              }}
            />

            {/* Cabecera de la tarjeta */}
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/10 border border-white/25 backdrop-blur-md flex items-center justify-center shadow-lg shrink-0">
                  <Award className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-white/75 block truncate">
                    Membresía VIP • {empresa.nombre_comercial}
                  </span>
                  <h2 className="text-base sm:text-xl font-black tracking-tight leading-tight truncate">
                    {usuario?.nombres} {usuario?.apellidos}
                  </h2>
                </div>
              </div>

              <span className={`px-2.5 sm:px-3 py-1 rounded-full border text-[10px] sm:text-[11px] font-black uppercase tracking-wider shrink-0 ${tema.badge}`}>
                {tema.icono} {nivelKey}
              </span>
            </div>

            {/* Chip metálico + Datos de Puntos */}
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 items-center my-2 sm:my-3">
              <div className="hidden sm:flex items-center space-x-3">
                <div className="w-11 h-8 rounded-lg bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-200/70 shadow-inner flex items-center justify-center shrink-0">
                  <div className="w-6 h-4 border border-amber-900/40 rounded-xs grid grid-cols-2 gap-px p-0.5 opacity-60">
                    <div className="border-r border-amber-900/40" />
                    <div />
                  </div>
                </div>
                <div>
                  <span className="text-[9px] text-white/60 uppercase font-bold block">ID Socio</span>
                  <span className="text-xs font-mono font-bold text-white/95">{codigoSocio}</span>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-2.5 text-center">
                <span className="text-[10px] text-white/70 font-bold block">Puntos Club</span>
                <span className="text-xl sm:text-2xl font-black text-amber-300 font-mono">
                  {puntos}
                </span>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-2.5 text-center">
                <span className="text-[10px] text-white/70 font-bold block">Saldo en Caja</span>
                <span className="text-xl sm:text-2xl font-black text-emerald-300 font-mono">
                  S/ {equivalenciaSoles}
                </span>
              </div>
            </div>

            {/* Progreso y Pie interactivo */}
            <div className="relative z-10 space-y-2">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold gap-2">
                <span className="text-white/80 flex items-center space-x-1 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">Meta {nombreSiguiente}</span>
                </span>
                <span className="font-mono text-amber-300 shrink-0">
                  {puntos} / {siguienteMeta} pts ({progresoPct}%)
                </span>
              </div>

              <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400 rounded-full transition-all duration-700"
                  style={{ width: `${progresoPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-1 text-[10px] text-white/70 font-semibold gap-2">
                <span className="flex items-center space-x-1 truncate">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Web, App y Tienda Física</span>
                </span>
                <span className="flex items-center space-x-1 text-white/95 font-bold bg-white/10 px-2.5 py-0.5 rounded-full shrink-0">
                  <QrCode className="w-3 h-3" />
                  <span>Tocar para QR ↻</span>
                </span>
              </div>
            </div>
          </div>

          {/* ======================== CARA TRASERA (QR POS) ======================== */}
          <div
            className="absolute inset-0 rounded-3xl overflow-hidden text-white shadow-2xl flex flex-col justify-between"
            style={{
              background: tema.fondo,
              border: `1.5px solid ${tema.borde}`,
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden'
            }}
          >
            <div className="w-full h-10 sm:h-11 bg-slate-950/90 mt-4 sm:mt-5 border-y border-white/10 flex items-center justify-between px-5 sm:px-6 gap-2">
              <span className="text-[9px] sm:text-[10px] font-mono tracking-widest text-slate-400 truncate">
                {empresa.nombre_comercial.toUpperCase()} • RUC {empresa.ruc}
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">{codigoSocio}</span>
            </div>

            <div className="px-5 sm:px-8 py-2.5 sm:py-3 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-5 text-center sm:text-left">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                  Pase Digital de Caja (POS)
                </div>
                <p className="text-[11px] text-white/80 leading-relaxed line-clamp-3">
                  Presenta este QR al cajero para acumular o canjear tus{' '}
                  <strong>{puntos} Puntos Club</strong> (equivale a <strong>S/ {equivalenciaSoles}</strong>).
                </p>
                <div className="pt-0.5 text-[11px] sm:text-xs font-mono font-bold text-white truncate">
                  Doc / ID: <span className="text-emerald-300">{docMostrar}</span>
                </div>
              </div>

              <div className="bg-white p-1.5 sm:p-2 rounded-2xl shadow-xl shrink-0">
                <img
                  src={qrUrl}
                  alt="Código QR Socio Club"
                  className="w-24 h-24 sm:w-32 sm:h-32 object-contain"
                />
              </div>
            </div>

            <div className="px-5 sm:px-8 pb-4 flex items-center justify-between text-[10px] text-white/75 font-semibold gap-2">
              <span className="truncate">Titular: {usuario?.nombres} {usuario?.apellidos}</span>
              <span className="flex items-center space-x-1 text-white font-bold bg-white/10 px-2.5 py-0.5 rounded-full shrink-0">
                <RotateCw className="w-3 h-3" />
                <span>Volver</span>
              </span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};