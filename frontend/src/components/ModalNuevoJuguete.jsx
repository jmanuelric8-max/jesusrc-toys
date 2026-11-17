import React, { useState, useRef } from 'react';
import { apiFetch } from '../services/api';
import { PackagePlus, Upload, X, AlertCircle, Image as ImageIcon } from 'lucide-react';

export const ModalNuevoJuguete = ({ abierto, categorias, alCerrar, alCreado }) => {
  const fileInputRef = useRef(null);

  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaMarca, setNuevaMarca] = useState('Hasbro');
  const [nuevaCategoriaId, setNuevaCategoriaId] = useState('1');
  const [nuevoSku, setNuevoSku] = useState('');
  const [nuevoCodigoBarras, setNuevoCodigoBarras] = useState('');
  const [nuevaEdad, setNuevaEdad] = useState('4+ años');
  const [nuevoPrecioCompra, setNuevoPrecioCompra] = useState('');
  const [nuevoPrecioVenta, setNuevoPrecioVenta] = useState('');
  const [nuevoStockInicial, setNuevoStockInicial] = useState('12');
  const [nuevoStockMinimo, setNuevoStockMinimo] = useState('4');
  const [nuevaImagen, setNuevaImagen] = useState('');
  const [nuevaDescripcion, setNuevaDescripcion] = useState('');

  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [guardandoJuguete, setGuardandoJuguete] = useState(false);
  const [errorNuevo, setErrorNuevo] = useState('');

  if (!abierto) return null;

  const handleSubirFotoPC = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setErrorNuevo('Selecciona una imagen válida (JPG, PNG o WEBP).');
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setErrorNuevo('La imagen supera el límite máximo de 5 MB.');
      return;
    }

    setErrorNuevo('');
    setSubiendoFoto(true);

    try {
      const formData = new FormData();
      formData.append('imagen', archivo);

      const res = await apiFetch('/juguetes/subir-imagen', {
        method: 'POST',
        body: formData
      });

      if (res.exito && res.datos?.imagen_url) {
        setNuevaImagen(res.datos.imagen_url);
      } else {
        throw new Error(res.mensaje || 'Error al subir la imagen.');
      }
    } catch (err) {
      setErrorNuevo(err.message || 'Error al subir la imagen desde tu PC.');
    } finally {
      setSubiendoFoto(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleCrearJuguete = async (e) => {
    e.preventDefault();
    if (!nuevaImagen.trim()) {
      setErrorNuevo('Sube una imagen desde tu PC o ingresa la URL de la foto del producto.');
      return;
    }

    setErrorNuevo('');
    setGuardandoJuguete(true);

    try {
      const payload = {
        categoria_id: Number(nuevaCategoriaId || categorias[0]?.id || 1),
        codigo_sku: nuevoSku.trim().toUpperCase(),
        codigo_barras: nuevoCodigoBarras.trim(),
        nombre: nuevoNombre.trim(),
        marca: nuevaMarca.trim(),
        edad_recomendada: nuevaEdad.trim(),
        precio_compra: Number(nuevoPrecioCompra),
        precio_venta: Number(nuevoPrecioVenta),
        stock_inicial: Number(nuevoStockInicial),
        stock_minimo: Number(nuevoStockMinimo),
        imagen_portada: nuevaImagen.trim(),
        descripcion: nuevaDescripcion.trim()
      };

      const res = await apiFetch('/juguetes', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        const nombreCreado = nuevoNombre.trim();
        setNuevoNombre('');
        setNuevoSku('');
        setNuevoCodigoBarras('');
        setNuevoPrecioCompra('');
        setNuevoPrecioVenta('');
        setNuevaImagen('');
        setNuevaDescripcion('');
        alCreado(`¡Juguete "${nombreCreado}" incorporado al catálogo y auditado en Kardex!`);
        alCerrar();
      }
    } catch (err) {
      setErrorNuevo(err.message || 'Error al registrar producto en catálogo.');
    } finally {
      setGuardandoJuguete(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-2">
            <PackagePlus className="w-5 h-5 text-rose-600" />
            <div>
              <h3 className="text-lg font-black text-slate-900">Registrar Producto en Catálogo</h3>
              <p className="text-xs text-slate-500">Crea el producto en base de datos e ingresa su stock al Kardex</p>
            </div>
          </div>
          <button onClick={alCerrar} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorNuevo && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorNuevo}</span>
          </div>
        )}

        <form onSubmit={handleCrearJuguete} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre Comercial del Juguete</label>
            <input
              type="text"
              required
              placeholder="Ej: Star Wars Grogu Edición Animatronic"
              value={nuevoNombre}
              onChange={(e) => setNuevoNombre(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Categoría</label>
              <select
                value={nuevaCategoriaId}
                onChange={(e) => setNuevaCategoriaId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                {categorias.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Marca Oficial</label>
              <input
                type="text"
                required
                placeholder="Hasbro, LEGO, Mattel..."
                value={nuevaMarca}
                onChange={(e) => setNuevaMarca(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Código SKU</label>
              <input
                type="text"
                required
                placeholder="HAS-SW-99881"
                value={nuevoSku}
                onChange={(e) => setNuevoSku(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Código de Barras</label>
              <input
                type="text"
                required
                placeholder="7530198881234"
                value={nuevoCodigoBarras}
                onChange={(e) => setNuevoCodigoBarras(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Edad Recomendada</label>
              <input
                type="text"
                required
                value={nuevaEdad}
                onChange={(e) => setNuevaEdad(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Costo (S/)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="80.00"
                value={nuevoPrecioCompra}
                onChange={(e) => setNuevoPrecioCompra(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Venta (S/)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="149.90"
                value={nuevoPrecioVenta}
                onChange={(e) => setNuevoPrecioVenta(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-rose-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Stock Inicial</label>
              <input
                type="number"
                required
                value={nuevoStockInicial}
                onChange={(e) => setNuevoStockInicial(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-emerald-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Stock Mín.</label>
              <input
                type="number"
                required
                value={nuevoStockMinimo}
                onChange={(e) => setNuevoStockMinimo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          {/* Foto: Subir desde PC o Pegar URL */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <label className="block text-[11px] font-bold text-slate-700">Foto del Producto (Subir desde PC o URL)</label>

            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                {nuevaImagen ? (
                  <img src={nuevaImagen} alt="Vista previa" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-300" />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleSubirFotoPC}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={subiendoFoto}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-rose-400" />
                  <span>{subiendoFoto ? 'Subiendo foto...' : 'Subir foto desde mi PC'}</span>
                </button>

                <input
                  type="url"
                  required
                  placeholder="O pega aquí la URL de la foto (https://...)"
                  value={nuevaImagen}
                  onChange={(e) => setNuevaImagen(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción del Producto</label>
            <textarea
              rows="2"
              required
              placeholder="Detalles de articulación, accesorios oficiales y licencias..."
              value={nuevaDescripcion}
              onChange={(e) => setNuevaDescripcion(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            ></textarea>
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
              disabled={guardandoJuguete || subiendoFoto}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
            >
              {guardandoJuguete ? 'Guardando en MySQL...' : 'Incorporar al Catálogo & Kardex'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};