import React, { useEffect, useRef, useState } from 'react';
import { Camera, X, VideoOff, QrCode, Barcode, CheckCircle2, RefreshCw } from 'lucide-react';

export const ModalEscanerPos = ({
  abierto,
  catalogo = [],
  alCerrar,
  alDetectarCodigo
}) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const intervaloEscaneoRef = useRef(null);
  const ultimoEscaneadoRef = useRef({ codigo: '', tiempo: 0 });

  const [errorCamara, setErrorCamara] = useState('');
  const [iniciandoCamara, setIniciandoCamara] = useState(false);
  const [codigoDetectadoFlash, setCodigoDetectadoFlash] = useState(null);

  useEffect(() => {
    if (!abierto) {
      detenerCamara();
      return;
    }
    encenderCamara();
    return () => detenerCamara();
  }, [abierto]);

  const encenderCamara = async () => {
    setErrorCamara('');
    setIniciandoCamara(true);
    setCodigoDetectadoFlash(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      iniciarBucleDeteccion();
    } catch (err) {
      setErrorCamara(
        'No se pudo acceder a la cámara web. Asegúrate de conceder permisos de cámara en tu navegador.'
      );
    } finally {
      setIniciandoCamara(false);
    }
  };

  const detenerCamara = () => {
    if (intervaloEscaneoRef.current) {
      clearInterval(intervaloEscaneoRef.current);
      intervaloEscaneoRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const procesarCodigo = (codigoCrudo) => {
    const codigo = String(codigoCrudo || '').trim();
    if (!codigo) return;

    const ahora = Date.now();
    if (
      ultimoEscaneadoRef.current.codigo === codigo &&
      ahora - ultimoEscaneadoRef.current.tiempo < 2000
    ) {
      return;
    }

    ultimoEscaneadoRef.current = { codigo, tiempo: ahora };
    setCodigoDetectadoFlash(codigo);

    alDetectarCodigo(codigo);

    setTimeout(() => {
      setCodigoDetectadoFlash(null);
    }, 1200);
  };

  const iniciarBucleDeteccion = () => {
    if (!('BarcodeDetector' in window)) {
      return;
    }

    try {
      const barcodeDetector = new window.BarcodeDetector({
        formats: [
          'code_128',
          'ean_13',
          'ean_8',
          'qr_code',
          'upc_a',
          'code_39',
          'data_matrix'
        ]
      });

      intervaloEscaneoRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;

        try {
          const codigos = await barcodeDetector.detect(videoRef.current);
          if (codigos && codigos.length > 0) {
            const valor = codigos[0].rawValue;
            if (valor) procesarCodigo(valor);
          }
        } catch {}
      }, 180);
    } catch {
      // Si el navegador no soporta los formatos nativos
    }
  };

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 rounded-3xl max-w-lg w-full p-6 text-white space-y-4 border border-slate-800 shadow-2xl relative">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-rose-600 rounded-xl">
              <Camera className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <span className="font-black text-sm tracking-tight block">Lector Óptico con Cámara en Vivo</span>
              <span className="text-[10px] text-emerald-400 font-bold">Lee Códigos de Barras y QR de Clientes VIP</span>
            </div>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visor de Cámara */}
        <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border-2 border-slate-700 flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />

          {/* Cuadro de Escaneo con Láser Animado */}
          <div
            className={`absolute inset-x-10 inset-y-8 border-2 rounded-2xl pointer-events-none flex flex-col justify-center overflow-hidden transition-colors ${
              codigoDetectadoFlash
                ? 'border-emerald-400 shadow-[0_0_25px_#10B981]'
                : 'border-dashed border-rose-500/80 shadow-[0_0_15px_#E11D48]'
            }`}
          >
            {!codigoDetectadoFlash && (
              <div
                className="w-full h-1 bg-rose-500 shadow-[0_0_12px_#E11D48] animate-bounce"
                style={{ animationDuration: '1.2s' }}
              />
            )}
          </div>

          {/* Banner de código capturado */}
          {codigoDetectadoFlash && (
            <div className="absolute top-4 bg-emerald-600 text-white text-xs font-black px-4 py-1.5 rounded-full shadow-xl flex items-center space-x-1.5 animate-in zoom-in-95">
              <CheckCircle2 className="w-4 h-4" />
              <span>Detectado: {codigoDetectadoFlash}</span>
            </div>
          )}

          {iniciandoCamara && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center space-y-2 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-rose-500" />
              <span>Encendiendo cámara web...</span>
            </div>
          )}

          {errorCamara && (
            <div className="absolute inset-0 bg-slate-950/95 p-6 text-center flex flex-col items-center justify-center space-y-2">
              <VideoOff className="w-8 h-8 text-rose-500" />
              <p className="text-xs text-slate-300 leading-relaxed">{errorCamara}</p>
            </div>
          )}
        </div>

        {/* Guía de lectura */}
        <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-2xl flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center space-x-2">
            <Barcode className="w-4 h-4 text-rose-400" />
            <span>Código de barras del juguete</span>
          </div>
          <span>ó</span>
          <div className="flex items-center space-x-2">
            <QrCode className="w-4 h-4 text-emerald-400" />
            <span>QR Trasero de la Tarjeta VIP</span>
          </div>
        </div>

        {/* Botones de Selección Rápida en caso de no tener cámara */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
            O selecciona un código del catálogo:
          </span>
          <div className="grid grid-cols-2 gap-2">
            {catalogo.slice(0, 4).map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => procesarCodigo(j.codigo_barras || j.codigo_sku)}
                className="p-2.5 bg-slate-800 hover:bg-rose-600 rounded-xl text-[10px] text-left transition font-mono truncate cursor-pointer"
              >
                {j.nombre.substring(0, 18)} ({j.codigo_barras})
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};