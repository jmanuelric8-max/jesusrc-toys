import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Building2, Plus, Phone, Mail, MapPin, CheckCircle2, AlertCircle, FileText, ShoppingCart } from 'lucide-react';

export const ProveedoresView = () => {
  const [proveedores, setProveedores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);

  // Formulario nuevo proveedor
  const [ruc, setRuc] = useState('');
  const [razonSocial, setRazonSocial] = useState('');
  const [nombreContacto, setNombreContacto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [direccion, setDireccion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarProveedores();
  }, []);

  const cargarProveedores = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/proveedores');
      if (res.exito) setProveedores(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleCrearProveedor = async (e) => {
    e.preventDefault();
    setError('');

    // Validación estricta de RUC en Perú (11 dígitos, empieza con 10, 15, 17 o 20)
    if (!/^(10|15|17|20)[0-9]{9}$/.test(ruc.trim())) {
      return setError('El RUC debe contener exactamente 11 dígitos numéricos e iniciar con 10, 15, 17 o 20 conforme a normativa de SUNAT.');
    }

    setGuardando(true);
    try {
      const res = await apiFetch('/proveedores', {
        method: 'POST',
        body: JSON.stringify({
          ruc: ruc.trim(),
          razon_social: razonSocial.trim(),
          nombre_contacto: nombreContacto.trim(),
          telefono: telefono.trim(),
          email: email.trim(),
          direccion: direccion.trim()
        })
      });

      if (res.exito) {
        setMensajeExito(`¡Proveedor ${razonSocial} registrado satisfactoriamente en el directorio oficial!`);
        setModalAbierto(false);
        setRuc('');
        setRazonSocial('');
        setNombreContacto('');
        setTelefono('');
        setEmail('');
        setDireccion('');
        cargarProveedores();
        setTimeout(() => setMensajeExito(''), 5000);
      }
    } catch (err) {
      setError(err.message || 'Error al registrar el proveedor.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Building2 className="w-7 h-7 text-rose-600" />
            <span>Directorio de Proveedores Oficiales (M7)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Empresas distribuidoras y fabricantes autorizados con validación de RUC de 11 dígitos ante SUNAT.
          </p>
        </div>

        <button
          onClick={() => setModalAbierto(true)}
          className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Nuevo Proveedor</span>
        </button>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* Tabla de Proveedores */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {cargando ? (
          <div className="text-center py-16 text-xs text-slate-500 font-semibold">
            Consultando proveedores en la base de datos MySQL...
          </div>
        ) : proveedores.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No hay proveedores registrados.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                <tr>
                  <th className="py-3.5 px-4">RUC Oficial</th>
                  <th className="py-3.5 px-4">Razón Social</th>
                  <th className="py-3.5 px-4">Representante Comercial</th>
                  <th className="py-3.5 px-4">Contacto Directo</th>
                  <th className="py-3.5 px-4">Dirección Fiscal</th>
                  <th className="py-3.5 px-4 text-center">Órdenes de Compra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proveedores.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-rose-600">{p.ruc}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{p.razon_social}</div>
                      <div className="text-[10px] text-slate-400">ID: #{p.id}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{p.nombre_contacto}</td>
                    <td className="py-3.5 px-4 space-y-0.5">
                      <div className="flex items-center space-x-1.5 text-slate-600 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{p.telefono}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 text-slate-500">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>{p.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate" title={p.direccion}>
                      {p.direccion}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg text-[11px]">
                        {p.total_compras_realizadas} órdenes
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para Registrar Proveedor con Validación de RUC */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            
            <div className="text-center">
              <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-lg shadow-rose-600/30">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Nuevo Proveedor Corporativo</h3>
              <p className="text-xs text-slate-500">Registro con validación fiscal de RUC de 11 dígitos</p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCrearProveedor} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">RUC (11 dígitos SUNAT)</label>
                  <input
                    type="text"
                    required
                    maxLength="11"
                    placeholder="20XXXXXXXXX"
                    value={ruc}
                    onChange={(e) => setRuc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Razón Social</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: BANDAI PERU S.A.C."
                    value={razonSocial}
                    onChange={(e) => setRazonSocial(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Representante Comercial</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Laura Paredes"
                    value={nombreContacto}
                    onChange={(e) => setNombreContacto(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Teléfono Corporativo</label>
                  <input
                    type="tel"
                    required
                    placeholder="014228990"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Correo Electrónico de Pedidos</label>
                <input
                  type="email"
                  required
                  placeholder="distribucion@proveedor.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Dirección Fiscal / Sede Central</label>
                <input
                  type="text"
                  required
                  placeholder="Av. Javier Prado Este 2450, San Borja, Lima"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30 disabled:opacity-50"
                >
                  {guardando ? 'Validando RUC...' : 'Registrar Proveedor'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};