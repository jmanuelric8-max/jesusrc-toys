import React from 'react';
import { Camera, X, VideoOff } from 'lucide-react';

export const ModalEscanerPos = ({
  abierto,
  videoRef,
  errorCamara,
  catalogo,
  onDetenerCamara,
  onSeleccionarPorCodigo
}) => {
  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 rounded-3xl max-w-lg w-full p-6 text-white space-y-4 border border-slate-800 shadow-2xl relative">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Camera className="w-5 h-5 text-rose-500 animate-pulse" />
            <span className="font-black text-sm tracking-tight">Escáner de Código de Barras por Cámara</span>
          </div>
          <button onClick={onDetenerCamara} className="p-1.5 text-slate-400 hover:text-white rounded-full cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border-2 border-slate-700 flex items-center justify-center">
          <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
          <div className="absolute inset-x-8 inset-y-6 border-2 border-dashed border-rose-500/80 rounded-xl pointer-events-none flex flex-col justify-center overflow-hidden">
            <div className="w-full h-1 bg-rose-500 shadow-[0_0_12px_#E11D48] animate-bounce" style={{ animationDuration: '1.4s' }}></div>
          </div>
          {errorCamara && (
            <div className="absolute inset-0 bg-slate-950/90 p-4 text-center flex flex-col items-center justify-center space-y-2">
              <VideoOff className="w-8 h-8 text-rose-500" />
              <p className="text-xs text-slate-300">{errorCamara}</p>
            </div>
          )}
        </div>

        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Selección rápida por código de barras:
          </span>
          <div className="grid grid-cols-2 gap-2">
            {catalogo.slice(0, 4).map(j => (
              <button
                key={j.id}
                type="button"
                onClick={() => onSeleccionarPorCodigo(j.codigo_barras)}
                className="p-2 bg-slate-800 hover:bg-rose-600 rounded-xl text-[10px] text-left transition font-mono truncate cursor-pointer"
              >
                {j.nombre.substring(0, 16)} ({j.codigo_barras})
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};