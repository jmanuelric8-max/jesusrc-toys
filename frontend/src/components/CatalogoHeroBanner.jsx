import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Truck, Award, Tag, PackagePlus } from 'lucide-react';

export const CatalogoHeroBanner = ({ puedeEditarCatalogo, onNuevoProductoClick }) => {
  const [bannerActual, setBannerActual] = useState(0);

  const banners = [
    {
      tag: 'CAMPAÑA EXCLUSIVA',
      titulo: '¡20% de Descuento con Cupón JESUS20!',
      subtitulo: 'Válido por compras mayores a S/ 50 en todo el catálogo oficial.',
      icono: Tag,
      gradiente: 'from-slate-900 via-rose-950 to-rose-900'
    },
    {
      tag: 'DESPACHOS GEODÉSICOS',
      titulo: 'Envíos con Tarifa Calculada por Haversine',
      subtitulo: 'Seguimiento en tiempo real con monitoreo GPS directo a tu domicilio en Lima.',
      icono: Truck,
      gradiente: 'from-slate-950 via-slate-900 to-indigo-950'
    },
    {
      tag: 'PROGRAMA DE FIDELIDAD',
      titulo: 'Acumula Puntos Club en Cada Compra',
      subtitulo: 'Recibe 1 punto por cada sol y canjéalos directamente como dinero en caja.',
      icono: Award,
      gradiente: 'from-amber-950 via-slate-900 to-slate-950'
    }
  ];

  useEffect(() => {
    const intervalo = setInterval(() => {
      setBannerActual(prev => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(intervalo);
  }, []);

  const banner = banners[bannerActual];
  const IconoBanner = banner.icono;

  return (
    <div className={`bg-gradient-to-r ${banner.gradiente} text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-800 relative overflow-hidden transition-all duration-500 flex flex-col md:flex-row items-start md:items-center justify-between gap-6`}>
      <div className="relative z-10 max-w-2xl space-y-2">
        <span className="inline-flex items-center space-x-2 bg-rose-600/30 text-rose-300 border border-rose-500/30 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider">
          <IconoBanner className="w-3.5 h-3.5 text-rose-400" />
          <span>{banner.tag}</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
          {banner.titulo}
        </h1>
        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
          {banner.subtitulo}
        </p>

        <div className="flex items-center space-x-2 pt-2">
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setBannerActual(i)}
              className={`h-2 rounded-full transition-all cursor-pointer ${bannerActual === i ? 'w-6 bg-rose-600' : 'w-2 bg-slate-600 hover:bg-slate-400'}`}
            ></button>
          ))}
        </div>
      </div>

      <div className="flex items-center space-x-3 z-10">
        <button
          type="button"
          onClick={() => setBannerActual(prev => (prev - 1 + banners.length) % banners.length)}
          className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md transition border border-white/10 text-white cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setBannerActual(prev => (prev + 1) % banners.length)}
          className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md transition border border-white/10 text-white cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {puedeEditarCatalogo && (
          <button
            type="button"
            onClick={onNuevoProductoClick}
            className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 flex items-center space-x-2 shrink-0 ml-2 cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            <span>Nuevo Producto</span>
          </button>
        )}
      </div>
    </div>
  );
};