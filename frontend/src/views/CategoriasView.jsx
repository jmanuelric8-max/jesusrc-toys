import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { 
  FolderTree, 
  Plus, 
  Pencil,
  CheckCircle2, 
  AlertCircle, 
  ToggleLeft, 
  ToggleRight,
  X
} from 'lucide-react';

export const CategoriasView = () => {
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState(null);

  // Formulario de categoría (Crear / Editar)
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarCategorias();
  }, []);

  const cargarCategorias = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/categorias');
      if (res.exito) setCategorias(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalCrear = () => {
    setCategoriaEditando(null);
    setNombre('');
    setDescripcion('');
    setError('');
    setModalAbierto(true);
  };

  const abrirModalEditar = (cat) => {
    setCategoriaEditando(cat);
    setNombre(cat.nombre || '');
    setDescripcion(cat.descripcion || '');
    setError('');
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    if (guardando) return;
    setModalAbierto(false);
    setCategoriaEditando(null);
    setNombre('');
    setDescripcion('');
    setError('');
  };

  const handleGuardarCategoria = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);

    try {
      const esEdicion = categoriaEditando !== null;
      const res = await apiFetch('/categorias', {
        method: esEdicion ? 'PUT' : 'POST',
        body: JSON.stringify(
          esEdicion
            ? {
                id: categoriaEditando.id,
                nombre: nombre.trim(),
                descripcion: descripcion.trim()
              }
            : {
                nombre: nombre.trim(),
                descripcion: descripcion.trim()
              }
        )
      });

      if (res.exito) {
        setMensajeExito(
          esEdicion
            ? `¡Categoría "${nombre.trim()}" actualizada con éxito!`
            : `¡Categoría "${nombre.trim()}" creada y disponible en catálogo!`
        );
        cerrarModal();
        cargarCategorias();
        setTimeout(() => setMensajeExito(''), 5000);
      }
    } catch (err) {
      setError(err.message || 'Error al guardar categoría.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (catId, estadoActual) => {
    const nuevoEstado = estadoActual === 1 ? 0 : 1;
    try {
      const res = await apiFetch('/categorias/cambiar-estado', {
        method: 'PUT',
        body: JSON.stringify({ categoria_id: catId, activo: nuevoEstado })
      });
      if (res.exito) {
        cargarCategorias();
      }
    } catch (err) {
      alert(err.message || 'Error al cambiar estado.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <FolderTree className="w-7 h-7 text-rose-600" />
            <span>Gestión de Categorías Comerciales</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Estructuración del catálogo comercial oficial, clasificación de juguetes y slugs SEO.
          </p>
        </div>

        <button
          onClick={abrirModalCrear}
          className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 flex items-center space-x-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Nueva Categoría</span>
        </button>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* Tabla de Categorías */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {cargando ? (
          <div className="text-center py-16 text-xs text-slate-500 font-semibold">
            Consultando categorías en MySQL...
          </div>
        ) : categorias.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No hay categorías registradas.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                <tr>
                  <th className="py-3.5 px-4">Línea / Categoría</th>
                  <th className="py-3.5 px-4">Slug URL SEO</th>
                  <th className="py-3.5 px-4">Descripción Oficial</th>
                  <th className="py-3.5 px-4 text-center">Productos Asociados</th>
                  <th className="py-3.5 px-4 text-center">Estado</th>
                  <th className="py-3.5 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categorias.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{c.nombre}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: #{c.id}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-rose-600">/{c.slug}</td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate" title={c.descripcion}>
                      {c.descripcion || 'Sin descripción'}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg text-[11px]">
                        {c.total_juguetes} juguetes
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        Number(c.activo) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {Number(c.activo) === 1 ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => abrirModalEditar(c)}
                          title="Editar nombre y descripción"
                          className="p-1.5 bg-slate-100 hover:bg-indigo-600 text-slate-600 hover:text-white rounded-lg transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => cambiarEstado(c.id, Number(c.activo))}
                          title={Number(c.activo) === 1 ? 'Suspender categoría' : 'Activar categoría'}
                          className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition cursor-pointer"
                        >
                          {Number(c.activo) === 1 ? (
                            <ToggleRight className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-5 h-5 text-slate-400" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para Crear / Editar Categoría */}
      {modalAbierto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in"
          onClick={cerrarModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 relative"
          >
            <button
              type="button"
              onClick={cerrarModal}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition absolute top-5 right-5 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center">
              <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-lg shadow-rose-600/30">
                {categoriaEditando ? <Pencil className="w-5 h-5" /> : <FolderTree className="w-6 h-6" />}
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                {categoriaEditando ? 'Editar Categoría Comercial' : 'Nueva Categoría Comercial'}
              </h3>
              <p className="text-xs text-slate-500">
                {categoriaEditando
                  ? 'Actualiza el nombre, slug SEO y descripción de la línea'
                  : 'Expande las líneas de productos disponibles en tienda'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleGuardarCategoria} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre de la Categoría</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Robótica Educativa y STEM"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción Comercial</label>
                <textarea
                  rows="3"
                  placeholder="Sets para estimulación temprana, robótica programable y experimentos..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                ></textarea>
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
                >
                  {guardando ? 'Guardando...' : categoriaEditando ? 'Guardar Cambios' : 'Crear Categoría'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};