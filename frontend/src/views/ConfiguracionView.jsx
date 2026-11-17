import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Settings, Building2, Phone, Truck, Award, CheckCircle2, Save, AlertCircle } from 'lucide-react';

export const ConfiguracionView = () => {
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [error, setError] = useState('');

  // Parámetros de la Empresa
  const [nombreComercial, setNombreComercial] = useState('');
  const [razonSocial, setRazonSocial] = useState('');
  const [ruc, setRuc] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [fleteBase, setFleteBase] = useState('5.00');
  const [fleteKm, setFleteKm] = useState('1.50');

  useEffect(() => {
    cargarConfiguracion();
  }, []);

  const cargarConfiguracion = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/empresa/configuracion');
      if (res.exito && res.datos) {
        const d = res.datos;
        setNombreComercial(d.nombre_comercial || '');
        setRazonSocial(d.razon_social || '');
        setRuc(d.ruc || '');
        setDireccion(d.direccion_fiscal || '');
        setTelefono(d.telefono_contacto || '');
        setCorreo(d.correo_contacto || '');
        setFleteBase(Number(d.costo_flete_base).toFixed(2));
        setFleteKm(Number(d.costo_flete_km).toFixed(2));
      }
    } catch (err) {
      setError(err.message || 'Error al cargar parámetros corporativos.');
    } finally {
      setCargando(false);
    }
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError('');
    setMensajeExito('');

    try {
      const payload = {
        nombre_comercial: nombreComercial.trim(),
        razon_social: razonSocial.trim(),
        telefono_contacto: telefono.trim(),
        correo_contacto: correo.trim(),
        direccion_fiscal: direccion.trim(),
        costo_flete_base: Number(fleteBase),
        costo_flete_km: Number(fleteKm)
      };

      const res = await apiFetch('/empresa/configuracion', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        setMensajeExito('¡Parámetros actualizados con éxito! El nuevo nombre y tarifas ya se reflejan en tiempo real en la Web y en la App Móvil Android.');
        setTimeout(() => {
          setMensajeExito('');
          // Recargar página suavemente para refrescar Navbar
          window.location.reload();
        }, 3000);
      }
    } catch (err) {
      setError(err.message || 'Error al guardar configuración corporativa.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="text-center py-20 text-xs text-slate-500 font-semibold">
        Cargando parámetros corporativos desde MySQL...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-rose-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg shadow-rose-600/30">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">Parámetros Dinámicos y Marca en Caliente</h1>
            <p className="text-xs text-slate-400 mt-0.5">Control gerencial omnicanal (afecta a la Web y la App Móvil sin reiniciar)</p>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleGuardar} className="space-y-6">
        
        {/* Bloque 1: Identidad Corporativa */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-rose-600" />
            <span>1. Identidad Corporativa y Razón Social</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Comercial de la Tienda</label>
              <input
                type="text"
                required
                value={nombreComercial}
                onChange={(e) => setNombreComercial(e.target.value)}
                placeholder="Ej: Jesús RC Toys"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 focus:bg-white"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Aparece en el encabezado de la Web y en la App Móvil.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Razón Social Oficial (SUNAT)</label>
              <input
                type="text"
                required
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                placeholder="Ej: JESUS RC TOYS S.A.C."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">RUC Corporativo (11 dígitos)</label>
              <input
                type="text"
                disabled
                value={ruc}
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-500 cursor-not-allowed"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Identificador tributario formal no modificable.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dirección Fiscal / Almacén Central</label>
              <input
                type="text"
                required
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Av. Arnaldo Márquez 1250, Jesús María, Lima"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Bloque 2: Canales de Atención y Contacto */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <Phone className="w-4 h-4 text-rose-600" />
            <span>2. Canales de Contacto Oficial</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono Móvil / WhatsApp Oficial</label>
              <input
                type="text"
                required
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+51 987 654 321"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico Corporativo</label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="ventas@jesusrc-toys.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Bloque 3: Tarifas Logísticas Geodésicas (Haversine) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <Truck className="w-4 h-4 text-rose-600" />
            <span>3. Tarifas Logísticas de Despacho (Algoritmo Haversine)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Flete Base Urbano (S/)</label>
              <input
                type="number"
                step="0.10"
                required
                value={fleteBase}
                onChange={(e) => setFleteBase(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-rose-600 focus:bg-white"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Tarifa mínima fija aplicada a cada despacho.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Costo por Kilómetro Recorrido (S/ por Km)</label>
              <input
                type="number"
                step="0.10"
                required
                value={fleteKm}
                onChange={(e) => setFleteKm(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-rose-600 focus:bg-white"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Multiplicador geodésico calculado por coordenadas GPS.</span>
            </div>
          </div>
        </div>

        {/* Botón Guardar */}
        <button
          type="submit"
          disabled={guardando}
          className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center justify-center space-x-2"
        >
          <Save className="w-4 h-4" />
          <span>{guardando ? 'Guardando en Base de Datos...' : 'Guardar Parámetros Corporativos en Caliente'}</span>
        </button>
      </form>

    </div>
  );
};