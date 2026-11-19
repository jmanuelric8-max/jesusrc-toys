import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { TarjetaVip3D } from '../components/TarjetaVip3D';
import { User, Lock, Camera, CheckCircle2, AlertCircle, Save, Award, Upload, Trash2, MapPin } from 'lucide-react';

export const MiPerfilView = () => {
  const { usuario, refrescarPerfil } = useAuth();
  const fileInputRef = useRef(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [error, setError] = useState('');

  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccionHabitual, setDireccionHabitual] = useState('');
  const [fotoPerfil, setFotoPerfil] = useState('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [passwordActual, setPasswordActual] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');

  const [puntosClub, setPuntosClub] = useState(0);
  const [nivelFidelidad, setNivelFidelidad] = useState('ESTANDAR');

  useEffect(() => {
    cargarMiPerfil();
  }, []);

  const cargarMiPerfil = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/auth/perfil');
      if (res.exito && res.datos) {
        const u = res.datos;
        setNombres(u.nombres || '');
        setApellidos(u.apellidos || '');
        setEmail(u.email || '');
        setTelefono(u.telefono || '');
        setDireccionHabitual(u.direccion_habitual || '');
        setNumeroDocumento(u.numero_documento || '');
        setFotoPerfil((u.foto_perfil && !u.foto_perfil.includes('unsplash')) ? u.foto_perfil : '');
        setPuntosClub(u.puntos_club || 0);
        setNivelFidelidad(u.nivel_fidelidad || 'ESTANDAR');
      }
    } catch (err) {
      setError(err.message || 'Error al cargar tu perfil.');
    } finally {
      setCargando(false);
    }
  };

  const iniciales = `${nombres?.trim()?.charAt(0) || ''}${apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U';
  const tieneFotoReal = fotoPerfil && fotoPerfil.startsWith('http') && !fotoPerfil.includes('unsplash');

  const handleSeleccionarFotoPC = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setError('Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP).');
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setError('La imagen es muy pesada. El tamaño máximo permitido es 5 MB.');
      return;
    }

    setError('');
    setMensajeExito('');
    setSubiendoFoto(true);

    try {
      const formData = new FormData();
      formData.append('foto', archivo);

      const res = await apiFetch('/auth/foto-perfil', {
        method: 'POST',
        body: formData
      });

      const urlObtenida = res.foto_url || res.datos?.foto_url;

      if (res.exito && urlObtenida) {
        setFotoPerfil(urlObtenida);
        await refrescarPerfil();
        setMensajeExito('¡Foto de perfil subida y actualizada con éxito!');
      } else {
        throw new Error(res.mensaje || 'Error al procesar la imagen en el servidor.');
      }
    } catch (err) {
      setError(err.message || 'Error al procesar la foto en el servidor.');
    } finally {
      setSubiendoFoto(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError('');
    setMensajeExito('');

    try {
      const payload = {
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        email: email.trim(),
        telefono: telefono.trim(),
        direccion_habitual: direccionHabitual.trim() || null,
        foto_perfil: tieneFotoReal ? fotoPerfil.trim() : null,
        password_actual: passwordActual,
        nueva_password: nuevaPassword
      };

      const res = await apiFetch('/auth/perfil', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        await refrescarPerfil();
        setMensajeExito('¡Tus datos han sido actualizados exitosamente en la base de datos!');
        setPasswordActual('');
        setNuevaPassword('');
        setTimeout(() => setMensajeExito(''), 4000);
      }
    } catch (err) {
      setError(err.message || 'Error al actualizar perfil.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="text-center py-20 text-xs text-slate-500 font-semibold">
        Consultando tu información de usuario en la nube...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center border-2 border-rose-500 shadow-md bg-gradient-to-br from-slate-800 to-slate-950 overflow-hidden">
              {tieneFotoReal ? (
                <img src={fotoPerfil} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl font-black text-white tracking-wider">{iniciales}</span>
              )}
            </div>
            <span className="absolute -bottom-1 -right-1 bg-emerald-500 w-4 h-4 rounded-full border-2 border-slate-900"></span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-rose-400 uppercase tracking-widest block">
              Cuenta Oficial de Usuario
            </span>
            <h1 className="text-2xl font-black tracking-tight">{nombres} {apellidos}</h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{email} • Rol: {usuario?.rol_nombre}</p>
          </div>
        </div>

        {puntosClub > 0 && (
          <div className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700 flex items-center space-x-3">
            <Award className="w-6 h-6 text-amber-400" />
            <div>
              <div className="text-[10px] text-slate-400 font-bold uppercase">Credencial Digital</div>
              <div className="text-sm font-black text-amber-400">{puntosClub} Puntos ({nivelFidelidad})</div>
            </div>
          </div>
        )}
      </div>

      {/* Tarjeta VIP Holográfica 3D interactiva */}
      <TarjetaVip3D
        usuario={{ ...usuario, nombres, apellidos, email }}
        puntos={puntosClub}
        nivel={nivelFidelidad}
        documento={numeroDocumento}
      />

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleGuardar} className="space-y-6">
        
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <Camera className="w-4 h-4 text-rose-600" />
            <span>1. Foto de Perfil Personal</span>
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group shrink-0">
              <div className="w-24 h-24 rounded-2xl flex items-center justify-center border-2 border-slate-200 shadow-sm bg-gradient-to-br from-slate-900 to-slate-800 overflow-hidden">
                {tieneFotoReal ? (
                  <img src={fotoPerfil} alt="Vista previa" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black text-white tracking-wider">{iniciales}</span>
                )}
              </div>
              {subiendoFoto && (
                <div className="absolute inset-0 bg-black/60 rounded-2xl flex items-center justify-center text-white text-[10px] font-bold">
                  Subiendo...
                </div>
              )}
            </div>
            
            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleSeleccionarFotoPC}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={subiendoFoto}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-rose-400" />
                  <span>{subiendoFoto ? 'Procesando foto...' : tieneFotoReal ? 'Cambiar foto desde mi PC' : 'Subir foto desde mi PC'}</span>
                </button>

                {tieneFotoReal && (
                  <button
                    type="button"
                    onClick={() => setFotoPerfil('')}
                    className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border border-rose-200 cursor-pointer"
                    title="Quitar foto y usar iniciales"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Quitar foto</span>
                  </button>
                )}

                <span className="text-[11px] text-slate-400">
                  Formatos admitidos: JPG, PNG, WEBP (Máx. 5MB)
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <User className="w-4 h-4 text-rose-600" />
            <span>2. Información Personal, Contacto y Dirección de Envío</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombres</label>
              <input
                type="text"
                required
                value={nombres}
                onChange={(e) => setNombres(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Apellidos</label>
              <input
                type="text"
                required
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico (Acceso)</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono Móvil</label>
              <input
                type="tel"
                required
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-rose-600" />
                <span>Dirección Habitual de Entrega (Se autocompleta al comprar)</span>
              </label>
              <input
                type="text"
                placeholder="Ej: Av. Arnaldo Márquez 1250, Dpto 401"
                value={direccionHabitual}
                onChange={(e) => setDireccionHabitual(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <Lock className="w-4 h-4 text-rose-600" />
            <span>3. Seguridad y Cambio de Contraseña (Opcional)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña Actual</label>
              <input
                type="password"
                placeholder="Ingresa tu clave actual para validar"
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nueva Contraseña</label>
              <input
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={guardando || subiendoFoto}
          className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{guardando ? 'Guardando Cambios en Servidor...' : 'Guardar y Actualizar Mi Perfil'}</span>
        </button>
      </form>

    </div>
  );
};