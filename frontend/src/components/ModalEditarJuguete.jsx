import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Pencil, X, AlertCircle, CheckCircle2, Sparkles, Plus, Trash2 } from 'lucide-react';

export const ModalEditarJuguete = ({ abierto, juguete, categorias, todosJuguetes = [], alCerrar, alGuardado }) => {
  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState('1');
  const [marca, setMarca] = useState('');
  const [edadRecomendada, setEdadRecomendada] = useState('');
  const [precioCompra, setPrecioCompra] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [precioOferta, setPrecioOferta] = useState('');
  const [stockMinimo, setStockMinimo] = useState('5');
  const [esDestacado, setEsDestacado] = useState(false);
  const [descripcion, setDescripcion] = useState('');

  const [relacionados, setRelacionados] = useState([]);
  const [sugeridoId, setSugeridoId] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (abierto && juguete) {
      setNombre(juguete.nombre || '');
      setCategoriaId(String(juguete.categoria_id || categorias[0]?.id || 1));
      setMarca(juguete.marca || '');
      setEdadRecomendada(juguete.edad_recomendada || '4+ años');
      setPrecioCompra(String(juguete.precio_compra ?? '0'));
      setPrecioVenta(String(juguete.precio_venta ?? '0'));
      setPrecioOferta(juguete.precio_oferta ? String(juguete.precio_oferta) : '');
      setStockMinimo(String(juguete.stock_minimo ?? 5));
      setEsDestacado(Number(juguete.es_destacado) === 1);
      setDescripcion(juguete.descripcion || '');
      setSugeridoId('');
      setError('');
      cargarRelacionados(juguete.id);
    }
  }, [abierto, juguete]);

  const cargarRelacionados = async (id) => {
    try {
      const res = await apiFetch(`/juguetes/detalle?id=${id}`);
      if (res.exito && res.datos?.venta_cruzada) {
        setRelacionados(res.datos.venta_cruzada);
      } else {
        setRelacionados([]);
      }
    } catch (e) {
      setRelacionados([]);
    }
  };

  if (!abierto || !juguete) return null;

  const disponiblesParaVincular = todosJuguetes.filter(
    (item) => item.id !== juguete.id && !relacionados.some((rel) => rel.id === item.id)
  );

  const handleVincular = async () => {
    if (!sugeridoId) return;
    try {
      const res = await apiFetch('/juguetes/relacionar', {
        method: 'POST',
        body: JSON.stringify({
          juguete_base_id: juguete.id,
          juguete_sugerido_id: Number(sugeridoId)
        })
      });
      if (res.exito) {
        setSugeridoId('');
        cargarRelacionados(juguete.id);
      }
    } catch (err) {
      setError(err.message || 'No se pudo vincular el producto.');
    }
  };

  const handleDesvincular = async (relId) => {
    try {
      const res = await apiFetch('/juguetes/desrelacionar', {
        method: 'DELETE',
        body: JSON.stringify({
          juguete_base_id: juguete.id,
          juguete_sugerido_id: relId
        })
      });
      if (res.exito) {
        setRelacionados(prev => prev.filter(r => r.id !== relId));
      }
    } catch (err) {
      setError(err.message || 'No se pudo quitar el vínculo.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);

    try {
      const payload = {
        id: juguete.id,
        categoria_id: Number(categoriaId),
        nombre: nombre.trim(),
        marca: marca.trim(),
        edad_recomendada: edadRecomendada.trim(),
        precio_compra: Number(precioCompra),
        precio_venta: Number(precioVenta),
        precio_oferta: precioOferta.trim() ? Number(precioOferta) : null,
        stock_minimo: Number(stockMinimo),
        es_destacado: esDestacado ? 1 : 0,
        descripcion: descripcion.trim()
      };

      const res = await apiFetch('/juguetes/actualizar', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        alGuardado(res.mensaje || `Juguete "${nombre}" actualizado con éxito.`);
        alCerrar();
      }
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el juguete.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2">
            <Pencil className="w-5 h-5 text-rose-600" />
            <div>
              <h3 className="text-base font-black text-slate-900">Editar Datos, Oferta y Venta Cruzada</h3>
              <p className="text-[11px] text-slate-500 font-mono">SKU: {juguete.codigo_sku} • Stock actual: {juguete.stock_actual} un.</p>
            </div>
          </div>
          <button onClick={alCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre Comercial</label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Categoría</label>
              <select
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                {categorias.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Marca</label>
              <input
                type="text"
                required
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Costo (S/)</label>
              <input
                type="number"
                step="0.01"
                required
                value={precioCompra}
                onChange={(e) => setPrecioCompra(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Precio Venta (S/)</label>
              <input
                type="number"
                step="0.01"
                required
                value={precioVenta}
                onChange={(e) => setPrecioVenta(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-rose-600 mb-1">Precio Oferta (S/)</label>
              <input
                type="number"
                step="0.01"
                placeholder="Sin oferta"
                value={precioOferta}
                onChange={(e) => setPrecioOferta(e.target.value)}
                className="w-full px-3 py-2 bg-rose-50 border border-rose-200 rounded-xl text-xs font-black text-rose-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Stock Mínimo</label>
              <input
                type="number"
                min="0"
                required
                value={stockMinimo}
                onChange={(e) => setStockMinimo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Edad Recomendada</label>
              <input
                type="text"
                required
                value={edadRecomendada}
                onChange={(e) => setEdadRecomendada(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={esDestacado}
                onChange={(e) => setEsDestacado(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Producto Destacado en Catálogo</span>
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción Comercial</label>
            <textarea
              rows="2"
              required
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            ></textarea>
          </div>

          {/* Sección de Venta Cruzada */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
            <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-600" />
              <span>Productos Sugeridos (Venta Cruzada en Ver Ficha)</span>
            </span>

            <div className="flex space-x-2">
              <select
                value={sugeridoId}
                onChange={(e) => setSugeridoId(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="">-- Elegir juguete relacionado --</option>
                {disponiblesParaVincular.map(j => (
                  <option key={j.id} value={j.id}>{j.nombre} ({j.marca})</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleVincular}
                disabled={!sugeridoId}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center space-x-1 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Vincular</span>
              </button>
            </div>

            {relacionados.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {relacionados.map(rel => (
                  <div key={rel.id} className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    <span className="font-bold text-slate-800 truncate">{rel.nombre} <span className="text-[10px] text-rose-600">({rel.marca})</span></span>
                    <button
                      type="button"
                      onClick={() => handleDesvincular(rel.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Quitar vínculo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 flex space-x-2">
            <button
              type="button"
              onClick={alCerrar}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{guardando ? 'Guardando...' : 'Guardar Cambios'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};