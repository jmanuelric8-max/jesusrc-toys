import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { SlidersHorizontal, X, AlertCircle } from 'lucide-react';

export const ModalAjusteKardex = ({ abierto, juguetes, alCerrar, alAjustado }) => {
  const [jugueteIdAjuste, setJugueteIdAjuste] = useState('');
  const [tipoMovimientoAjuste, setTipoMovimientoAjuste] = useState('AJUSTE_NEGATIVO');
  const [cantidadAjuste, setCantidadAjuste] = useState('1');
  const [glosaAjuste, setGlosaAjuste] = useState('Merma / Daño de empaque en almacén');
  const [guardandoAjuste, setGuardandoAjuste] = useState(false);
  const [errorAjuste, setErrorAjuste] = useState('');

  useEffect(() => {
    if (abierto && juguetes.length > 0 && !jugueteIdAjuste) {
      setJugueteIdAjuste(String(juguetes[0].id));
    }
  }, [abierto, juguetes]);

  if (!abierto) return null;

  const handleProcesarAjuste = async (e) => {
    e.preventDefault();
    setErrorAjuste('');
    setGuardandoAjuste(true);

    try {
      const res = await apiFetch('/kardex/ajuste', {
        method: 'POST',
        body: JSON.stringify({
          juguete_id: Number(jugueteIdAjuste),
          tipo_movimiento: tipoMovimientoAjuste,
          cantidad: Number(cantidadAjuste),
          glosa: glosaAjuste.trim()
        })
      });

      if (res.exito) {
        setCantidadAjuste('1');
        alAjustado(res.mensaje);
        alCerrar();
      }
    } catch (err) {
      setErrorAjuste(err.message || 'Error al procesar ajuste de inventario.');
    } finally {
      setGuardandoAjuste(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2">
            <SlidersHorizontal className="w-5 h-5 text-rose-600" />
            <h3 className="font-black text-base text-slate-900">Ajuste Físico de Inventario</h3>
          </div>
          <button onClick={alCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorAjuste && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorAjuste}</span>
          </div>
        )}

        <form onSubmit={handleProcesarAjuste} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Producto a Ajustar</label>
            <select
              value={jugueteIdAjuste}
              onChange={(e) => setJugueteIdAjuste(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            >
              {juguetes.map(j => (
                <option key={j.id} value={j.id}>
                  {j.nombre} ({j.marca}) — Stock Actual: {j.stock_actual} un.
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo de Movimiento</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTipoMovimientoAjuste('AJUSTE_NEGATIVO')}
                className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  tipoMovimientoAjuste === 'AJUSTE_NEGATIVO'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Merma / Daño (-)
              </button>
              <button
                type="button"
                onClick={() => setTipoMovimientoAjuste('AJUSTE_POSITIVO')}
                className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  tipoMovimientoAjuste === 'AJUSTE_POSITIVO'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Sobrante / Auditoría (+)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Cantidad de Unidades</label>
            <input
              type="number"
              min="1"
              required
              value={cantidadAjuste}
              onChange={(e) => setCantidadAjuste(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-base"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Glosa / Justificación de Auditoría</label>
            <input
              type="text"
              required
              placeholder="Ej: Caja aplastada en descarga de contenedor"
              value={glosaAjuste}
              onChange={(e) => setGlosaAjuste(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-2 flex space-x-2">
            <button
              type="button"
              onClick={alCerrar}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardandoAjuste}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
            >
              {guardandoAjuste ? 'Ajustando...' : 'Aplicar al Kardex'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};