import React from 'react';
import { UserPlus, X, AlertCircle } from 'lucide-react';

export const ModalRegistroClientePos = ({
  abierto,
  dniBusqueda,
  regNombres,
  setRegNombres,
  regApellidos,
  setRegApellidos,
  regTelefono,
  setRegTelefono,
  guardando,
  error,
  onCerrar,
  onSubmit
}) => {
  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-rose-600" />
            <h3 className="font-black text-base text-slate-900">Registro Rápido de Cliente</h3>
          </div>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">DNI / Documento</label>
            <input
              type="text"
              disabled
              value={dniBusqueda}
              className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombres</label>
              <input
                type="text"
                required
                placeholder="Ej: Daniel"
                value={regNombres}
                onChange={(e) => setRegNombres(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Apellidos</label>
              <input
                type="text"
                required
                placeholder="Ej: Mendoza"
                value={regApellidos}
                onChange={(e) => setRegApellidos(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Teléfono Móvil</label>
            <input
              type="tel"
              required
              placeholder="987112233"
              value={regTelefono}
              onChange={(e) => setRegTelefono(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white"
            />
          </div>

          <div className="p-2 bg-amber-50 rounded-xl text-[10px] text-amber-800 font-bold">
            El cliente recibirá automáticamente 50 Puntos Club para esta compra.
          </div>

          <div className="pt-2 flex space-x-2">
            <button
              type="button"
              onClick={onCerrar}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 cursor-pointer"
            >
              {guardando ? 'Registrando...' : 'Guardar y Vincular'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};