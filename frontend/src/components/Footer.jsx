import React from 'react';
import { BookOpen, MapPin, Clock } from 'lucide-react';

export const Footer = ({ setVistaActual }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-sm mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div>
            <h4 className="text-white font-bold text-base mb-3">Jesús RC Toys S.A.C.</h4>
            <p className="text-xs leading-relaxed text-slate-400 mb-3">
              RUC: 20608945123 — Distribución minorista y mayorista de juguetes coleccionables, sets de construcción y figuras de acción oficiales.
            </p>
            <div className="flex items-center text-xs text-slate-400 space-x-2">
              <MapPin className="w-4 h-4 text-rose-500" />
              <span>Av. Arnaldo Márquez 1250, Jesús María, Lima, Perú.</span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold text-base mb-3">Atención Comercial y Horarios</h4>
            <p className="text-xs text-slate-400 mb-2">Central Telefónica: +51 987 654 321</p>
            <p className="text-xs text-slate-400 mb-3">Email: ventas@jesusrc-toys.com</p>
            <div className="flex items-center text-xs text-slate-400 space-x-2">
              <Clock className="w-4 h-4 text-rose-500" />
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
              className="inline-flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 transition"
            >
              <BookOpen className="w-4 h-4" />
              <span>Libro de Reclamaciones Virtual</span>
            </button>
          </div>

        </div>

        <div className="border-t border-slate-900 mt-8 pt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Jesús RC Toys S.A.C. Todos los derechos reservados. Proyecto Integrador de Nivel Técnico Superior.
        </div>
      </div>
    </footer>
  );
};