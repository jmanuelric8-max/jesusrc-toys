import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Camera, Upload, Link2, X, CheckCircle2, AlertCircle } from 'lucide-react';

export const ModalEditarFotoJuguete = ({ abierto, juguete, alCerrar, alGuardado }) => {
  const fileInputRef = useRef(null);
  const [urlImagen, setUrlImagen] = useState('');
  const [subiendoArchivo, setSubiendoArchivo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (abierto && juguete) {
      setUrlImagen(juguete.imagen_portada || '');
      setError('');
    }
  }, [abierto, juguete]);

  if (!abierto || !juguete) return null;

  const handleSubirDesdePC = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setError('Selecciona una imagen válida (JPG, PNG o WEBP).');
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setError('La imagen excede el límite máximo de 5 MB.');
      return;
    }

    setError('');
    setSubiendoArchivo(true);

    try {
      const formData = new FormData();
      formData.append('imagen', archivo);
      formData.append('juguete_id', String(juguete.id));

      const res = await apiFetch('/juguetes/subir-imagen', {
        method: 'POST',
        body: formData
      });

      const nuevaUrl = res.datos?.imagen_url;
      if (res.exito && nuevaUrl) {
        setUrlImagen(nuevaUrl);
      } else {
        throw new Error(res.mensaje || 'No se pudo subir la imagen.');
      }
    } catch (err) {
      setError(err.message || 'Error al subir la imagen desde tu PC.');
    } finally {
      setSubiendoArchivo(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!urlImagen.trim()) {
      setError('Ingresa una URL válida o sube una foto desde tu PC.');
      return;
    }

    setError('');
    setGuardando(true);

    try {
      const res = await apiFetch('/juguetes/actualizar-imagen', {
        method: 'PUT',
        body: JSON.stringify({
          juguete_id: juguete.id,
          imagen_portada: urlImagen.trim()
        })
      });

      if (res.exito) {
        alGuardado(res.mensaje || `Foto de "${juguete.nombre}" actualizada con éxito.`);
        alCerrar();
      }
    } catch (err) {
      setError(err.message || 'Error al actualizar la imagen en el catálogo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
        
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 leading-tight">Editar Foto del Juguete</h3>
              <p className="text-[11px] text-slate-500 truncate max-w-[240px]">{juguete.nombre}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Vista Previa */}
        <div className="h-52 bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden flex items-center justify-center relative p-3">
          {urlImagen ? (
            <img
              src={urlImagen}
              alt={juguete.nombre}
              className="h-full w-full object-contain rounded-xl"
            />
          ) : (
            <span className="text-xs text-slate-400 font-semibold">Sin vista previa</span>
          )}

          {subiendoArchivo && (
            <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-white text-xs font-bold">
              Subiendo imagen al servidor...
            </div>
          )}
        </div>

        <form onSubmit={handleGuardar} className="space-y-4">
          {/* Opción 1: Subir archivo desde la PC */}
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleSubirDesdePC}
              accept="image/png, image/jpeg, image/jpg, image/webp"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={subiendoArchivo || guardando}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-rose-400" />
              <span>{subiendoArchivo ? 'Subiendo foto...' : 'Subir nueva foto desde mi PC'}</span>
            </button>
            <span className="text-[10px] text-slate-400 block text-center mt-1">
              Formatos aceptados: JPG, PNG o WEBP (Máx. 5 MB)
            </span>
          </div>

          {/* Opción 2: Pegar o editar URL */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
              <Link2 className="w-3.5 h-3.5 text-rose-600" />
              <span>O pegar enlace (URL) de la foto:</span>
            </label>
            <input
              type="url"
              required
              placeholder="https://..."
              value={urlImagen}
              onChange={(e) => setUrlImagen(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white"
            />
          </div>

          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={alCerrar}
              disabled={subiendoArchivo || guardando}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={subiendoArchivo || guardando || !urlImagen.trim()}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{guardando ? 'Guardando...' : 'Guardar Foto'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};