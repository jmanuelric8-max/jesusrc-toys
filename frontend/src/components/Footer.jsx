import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { BookOpen, MapPin, Clock } from 'lucide-react';

export const Footer = ({ setVistaActual }) => {
  const [empresa, setEmpresa] = useState({
    ruc: '20608945123',
    razon_social: 'JESÚS RC TOYS S.A.C.',
    nombre_comercial: 'Jesús RC Toys',
    direccion_fiscal: 'Av. Arnaldo Márquez 1250, Jesús María, Lima, Perú.',
    telefono_contacto: '+51 987 654 321',
    correo_contacto: 'ventas@jesusrc-toys.com'
  });

  useEffect(() => {
    apiFetch('/empresa/configuracion')
      .then((res) => {
        if (res.exito && res.datos) {
          setEmpresa(res.datos);
        }
      })
      .catch(() => {});
  }, []);

  const nombreMostrar = empresa.nombre_comercial || empresa.razon_social;
  const razonSocialMostrar = empresa.razon_social || empresa.nombre_comercial;

  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-sm mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div>
            <h4 className="text-white font-bold text-base mb-3">{nombreMostrar}</h4>
            <p className="text-xs leading-relaxed text-slate-400 mb-3">
              {razonSocialMostrar} • RUC: {empresa.ruc} — Distribución minorista y mayorista de juguetes coleccionables, sets de construcción y figuras de acción oficiales.
            </p>
            <div className="flex items-center text-xs text-slate-400 space-x-2">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{empresa.direccion_fiscal}</span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold text-base mb-3">Atención Comercial y Horarios</h4>
            <p className="text-xs text-slate-400 mb-2">Central Telefónica: {empresa.telefono_contacto}</p>
            <p className="text-xs text-slate-400 mb-3">Email: {empresa.correo_contacto}</p>
            <div className="flex items-center text-xs text-slate-400 space-x-2">
              <Clock className="w-4 h-4 text-rose-500 shrink-0" />
              <span>Lunes a Sábado: 09:00 AM - 08:00 PM</span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold text-base mb-3">Garantía y Transparencia Legal</h4>
            <p className="text-xs text-slate-400 mb-4">
              Cumplimiento estricto con las normas de INDECOPI conforme a la Ley N° 29571 del Código de Protección y Defensa del Consumidor.
            </p>
            <button
              onClick={() => setVistaActual('reclamaciones')}
              className="inline-flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 transition cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Libro de Reclamaciones Virtual</span>
            </button>
          </div>

        </div>

        <div className="border-t border-slate-900 mt-8 pt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} {razonSocialMostrar}. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
};