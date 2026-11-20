import React from 'react';
import { ShieldCheck, Truck, Receipt, Award } from 'lucide-react';

export const BandaConfianza = () => {
  const pilares = [
    {
      titulo: '100% Originales',
      descripcion: 'Licencias oficiales LEGO, Hasbro, Mattel, Marvel y Bandai.',
      icono: ShieldCheck,
      color: 'text-emerald-600',
      fondo: 'bg-emerald-50 border-emerald-200'
    },
    {
      titulo: 'Despachos GPS',
      descripcion: 'Tarifa exacta por satélite y seguimiento de reparto en vivo.',
      icono: Truck,
      color: 'text-rose-600',
      fondo: 'bg-rose-50 border-rose-200'
    },
    {
      titulo: 'Facturación SUNAT',
      descripcion: 'Boleta y Factura electrónica con código QR de validación.',
      icono: Receipt,
      color: 'text-indigo-600',
      fondo: 'bg-indigo-50 border-indigo-200'
    },
    {
      titulo: 'Club JJ Toys',
      descripcion: 'Acumula puntos en cada compra y canjéalos como descuento.',
      icono: Award,
      color: 'text-amber-600',
      fondo: 'bg-amber-50 border-amber-200'
    }
  ];

  return (
    <section className="pt-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {pilares.map((p, idx) => {
          const Icono = p.icono;
          return (
            <div
              key={idx}
              className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex items-start space-x-3.5 hover:shadow-md transition"
            >
              <div className={`p-2.5 rounded-2xl border shrink-0 ${p.fondo}`}>
                <Icono className={`w-5 h-5 ${p.color}`} />
              </div>
              <div>
                <h4 className="font-black text-xs text-slate-900 tracking-tight">{p.titulo}</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {p.descripcion}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};