import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { ChevronLeft, ChevronRight, Truck, Award, Tag, PackagePlus } from 'lucide-react';

export const CatalogoHeroBanner = ({ puedeEditarCatalogo, onNuevoProductoClick }) => {
  const { estiloActual } = useTheme();
  const [bannerActual, setBannerActual] = useState(0);

  const banners = [
    {
      tag: 'CAMPAÑA EXCLUSIVA',
      titulo: '¡20% de Descuento con Cupón JESUS20!',
      subtitulo: 'Válido por compras mayores a S/ 50 en coleccionables, bloques y figuras oficiales.',
      icono: Tag
    },
    {
      tag: 'DESPACHOS GEODÉSICOS',
      titulo: 'Envíos con Tarifa Calculada por Satélite',
      subtitulo: 'Elige tu dirección en el mapa interactivo y sigue a tu motorizado en tiempo real.',
      icono: Truck
    },
    {
      tag: 'PROGRAMA DE FIDELIDAD',
      titulo: 'Acumula Puntos Club en Cada Compra',
      subtitulo: 'Recibe 1 punto por cada sol y canjéalos directamente como dinero en tu bolsa.',
      icono: Award
    }
  ];

  useEffect(() => {
    const intervalo = setInterval(() => {
      setBannerActual((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(intervalo);
  }, []);

  const banner = banners[bannerActual];
  const IconoBanner = banner.icono;

  return (
    <div
      className="text-white rounded-3xl p-5 sm:px-10 sm:py-8 shadow-xl border border-white/10 relative overflow-hidden transition-all duration-500 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-5"
      style={{
        background: `linear-gradient(120deg, #090D1A 10%, ${estiloActual.hex1}CC 65%, ${estiloActual.hex2} 100%)`
      }}
    >
      <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-white/10 blur-2xl pointer-events-none animate-float-slow" />
      <div className="absolute left-1/2 -bottom-16 w-40 h-40 rounded-full bg-white/10 blur-xl pointer-events-none" />

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <span className="absolute top-6 left-1/4 text-amber-300/60 text-lg animate-pulse" style={{ animationDuration: '2.4s' }}>✨</span>
        <span className="absolute bottom-8 left-1/3 text-white/50 text-xs animate-ping" style={{ animationDuration: '3.6s' }}>★</span>
        <span className="absolute top-12 right-1/3 text-amber-200/50 text-sm animate-pulse" style={{ animationDuration: '2.8s' }}>✨</span>
        <span className="absolute bottom-6 right-20 text-rose-300/60 text-base animate-pulse" style={{ animationDuration: '2.1s' }}>★</span>
      </div>

      <div className="relative z-10 max-w-2xl space-y-2">
        <span className="inline-flex items-center space-x-2 bg-white/15 backdrop-blur-md text-white border border-white/25 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider shadow-sm">
          <IconoBanner className="w-3.5 h-3.5 text-amber-300" />
          <span>{banner.tag}</span>
        </span>
        <h1 className="text-xl sm:text-3xl font-black tracking-tight leading-tight drop-shadow-sm">
          {banner.titulo}
        </h1>
        <p className="text-white/85 text-xs sm:text-sm leading-relaxed">
          {banner.subtitulo}
        </p>

        <div className="flex items-center space-x-2 pt-1.5">
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setBannerActual(i)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                bannerActual === i ? 'w-7 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 z-10 shrink-0 w-full md:w-auto">
        <button
          type="button"
          onClick={() => setBannerActual((prev) => (prev - 1 + banners.length) % banners.length)}
          className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md transition border border-white/20 text-white cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setBannerActual((prev) => (prev + 1) % banners.length)}
          className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md transition border border-white/20 text-white cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {puedeEditarCatalogo && (
          <button
            type="button"
            onClick={onNuevoProductoClick}
            className="px-4 py-2.5 bg-white text-slate-900 hover:bg-slate-100 rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-xl flex items-center space-x-2 shrink-0 ml-auto md:ml-1 cursor-pointer"
          >
            <PackagePlus className="w-4 h-4 text-rose-600" />
            <span>Nuevo Producto</span>
          </button>
        )}
      </div>
    </div>
  );
};