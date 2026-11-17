import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import JsBarcode from 'jsbarcode';
import { 
  Barcode, 
  Printer, 
  Tag, 
  Plus, 
  Minus, 
  Sparkles, 
  CheckCircle2, 
  Layers 
} from 'lucide-react';

export const EtiquetasView = () => {
  const [juguetes, setJuguetes] = useState([]);
  const [jugueteSeleccionadoId, setJugueteSeleccionadoId] = useState('');
  const [cantidadStickers, setCantidadStickers] = useState(6);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    apiFetch('/juguetes').then(res => {
      if (res.exito && res.datos) {
        setJuguetes(res.datos);
        if (res.datos.length > 0) {
          setJugueteSeleccionadoId(res.datos[0].id);
        }
      }
      setCargando(false);
    });
  }, []);

  const jugueteActual = juguetes.find(j => j.id === Number(jugueteSeleccionadoId));

  // Renderizar códigos de barras cuando cambia el juguete o la cantidad
  useEffect(() => {
    if (!jugueteActual) return;

    // Pequeño retardo para asegurar que los elementos SVG existen en el DOM
    setTimeout(() => {
      document.querySelectorAll('.barcode-svg-target').forEach((svgElement) => {
        try {
          JsBarcode(svgElement, jugueteActual.codigo_barras || '7530112345678', {
            format: 'CODE128',
            lineColor: '#0F172A',
            width: 1.6,
            height: 38,
            displayValue: true,
            fontSize: 11,
            font: 'monospace',
            margin: 0
          });
        } catch (e) {
          console.error(e);
        }
      });
    }, 100);
  }, [jugueteActual, cantidadStickers]);

  const arrayStickers = Array.from({ length: cantidadStickers }, (_, index) => index);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Barcode className="w-7 h-7 text-rose-600" />
            <span>Centro de Etiquetado y Códigos de Barras para Góndola</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Genera planchas de etiquetas adhesivas de precio y código de barras listas para rotulado físico en tienda.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          disabled={!jugueteActual}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition shadow-lg flex items-center space-x-2 shrink-0 disabled:opacity-50"
        >
          <Printer className="w-4 h-4 text-rose-400" />
          <span>Imprimir Plancha de Etiquetas</span>
        </button>
      </div>

      {/* Panel de Configuración de Etiquetas */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2 border-b pb-2">
          <Tag className="w-4 h-4 text-rose-600" />
          <span>Configuración del Rotulado Físico</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Seleccionar Juguete para Rotular:</label>
            <select
              value={jugueteSeleccionadoId}
              onChange={(e) => setJugueteSeleccionadoId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
            >
              {juguetes.map(j => (
                <option key={j.id} value={j.id}>
                  {j.nombre} ({j.marca}) — S/ {Number(j.precio_oferta || j.precio_venta).toFixed(2)} | SKU: {j.codigo_sku}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Cantidad de Etiquetas a Imprimir:</label>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setCantidadStickers(Math.max(1, cantidadStickers - 1))}
                className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                <Minus className="w-4 h-4 text-slate-700" />
              </button>

              <span className="font-black text-sm w-12 text-center text-slate-900">
                {cantidadStickers} un.
              </span>

              <button
                type="button"
                onClick={() => setCantidadStickers(Math.min(24, cantidadStickers + 1))}
                className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                <Plus className="w-4 h-4 text-slate-700" />
              </button>

              <div className="flex space-x-1 pl-2">
                {[4, 8, 12].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCantidadStickers(n)}
                    className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition"
                  >
                    x{n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* VISTA PREVIA Y PLANTILLA DE IMPRESIÓN FORMAL EN PAPEL ADHESIVO       */}
      {/* ==================================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-2">
          <span>Vista Previa de Plancha Adhesiva (Formato Estándar de Góndola 85mm x 45mm):</span>
          <span>{cantidadStickers} etiquetas generadas</span>
        </div>

        {cargando ? (
          <div className="text-center py-20 text-xs text-slate-500 font-semibold">
            Cargando especificaciones de productos...
          </div>
        ) : jugueteActual ? (
          <div 
            id="plancha-etiquetas-imprimible"
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-100/60 p-6 rounded-3xl border border-slate-200"
          >
            {arrayStickers.map((_, idx) => (
              <div
                key={idx}
                className="bg-white p-4 rounded-2xl border-2 border-dashed border-slate-300 shadow-sm flex flex-col justify-between space-y-2 relative"
                style={{ minHeight: '180px' }}
              >
                {/* Cabecera del Sticker */}
                <div className="flex items-center justify-between border-b pb-1.5 border-slate-100">
                  <div className="flex items-center space-x-1.5">
                    <div className="w-4 h-4 rounded bg-rose-600 flex items-center justify-center text-[9px] font-black text-white">
                      RC
                    </div>
                    <span className="font-black text-[10px] tracking-tight text-slate-900 uppercase">
                      Jesús RC Toys
                    </span>
                  </div>

                  <span className="text-[9px] font-black uppercase text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                    {jugueteActual.marca}
                  </span>
                </div>

                {/* Nombre y SKU */}
                <div>
                  <h4 className="font-black text-slate-900 text-xs line-clamp-1 leading-snug">
                    {jugueteActual.nombre}
                  </h4>
                  <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                    SKU: {jugueteActual.codigo_sku} • {jugueteActual.edad_recomendada}
                  </div>
                </div>

                {/* Código de Barras Real SVG */}
                <div className="flex justify-center items-center py-1">
                  <svg className="barcode-svg-target max-w-full"></svg>
                </div>

                {/* Precio Oficial en Grande */}
                <div className="pt-1.5 border-t border-slate-100 flex items-end justify-between">
                  <div>
                    <span className="text-[8px] text-slate-400 font-bold block uppercase leading-none">Precio Retail:</span>
                    <span className="text-lg font-black text-slate-900 leading-none">
                      S/ {Number(jugueteActual.precio_oferta || jugueteActual.precio_venta).toFixed(2)}
                    </span>
                  </div>

                  <span className="text-[8px] text-slate-400 font-semibold text-right leading-none pb-0.5">
                    INCLUYE IGV (18%)<br/>VENTA OFICIAL
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

    </div>
  );
};