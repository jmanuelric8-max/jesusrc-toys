import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';
import { X, Lock, Mail, AlertCircle, Shield, UserPlus, Award } from 'lucide-react';

export const LoginModal = ({ abierto, alCerrar, alIniciarExitoso }) => {
  const { iniciarSesion, establecerSesion } = useAuth();
  const [modo, setModo] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [regNombres, setRegNombres] = useState('');
  const [regApellidos, setRegApellidos] = useState('');
  const [regDni, setRegDni] = useState('');
  const [regTelefono, setRegTelefono] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  if (!abierto) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const datos = await iniciarSesion(email.trim(), password);
      alCerrar();
      if (alIniciarExitoso) alIniciarExitoso(datos?.usuario);
    } catch (err) {
      setError(err.message || 'Credenciales de acceso incorrectas.');
    } finally {
      setCargando(false);
    }
  };

  const handleRegistroSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const payload = {
        nombres: regNombres.trim(),
        apellidos: regApellidos.trim(),
        numero_documento: regDni.trim(),
        telefono: regTelefono.trim(),
        email: regEmail.trim(),
        password: regPassword
      };

      const res = await apiFetch('/auth/registro-cliente', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito && res.datos) {
        establecerSesion(res.datos.token, res.datos.usuario);
        alCerrar();
        if (alIniciarExitoso) alIniciarExitoso(res.datos.usuario);
      }
    } catch (err) {
      setError(err.message || 'Error al registrar cliente.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        
        <button
          onClick={alCerrar}
          className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition absolute top-5 right-5 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex bg-slate-100 p-1 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => { setModo('login'); setError(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              modo === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => { setModo('registro'); setError(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 cursor-pointer ${
              modo === 'registro' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-300" />
            <span>Crear Cuenta Club</span>
          </button>
        </div>

        <div className="text-center mb-5">
          <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-lg shadow-rose-600/30">
            {modo === 'login' ? <Shield className="w-6 h-6" /> : <UserPlus className="w-6 h-6" />}
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {modo === 'login' ? 'Acceso al Sistema' : 'Únete al Club Jesús RC'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {modo === 'login' 
              ? 'Ingresa tus credenciales para acceder a la plataforma'
              : 'Regístrate hoy y recibe 50 Puntos Club de bienvenida'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {modo === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Correo Electrónico
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ejemplo@jesusrc-toys.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
            >
              {cargando ? 'Validando...' : 'Ingresar al Sistema'}
            </button>
          </form>
        )}

        {modo === 'registro' && (
          <form onSubmit={handleRegistroSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombres</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Renato"
                  value={regNombres}
                  onChange={(e) => setRegNombres(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Apellidos</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Zevallos"
                  value={regApellidos}
                  onChange={(e) => setRegApellidos(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">DNI (8 dígitos)</label>
                <input
                  type="text"
                  required
                  maxLength="8"
                  placeholder="71987654"
                  value={regDni}
                  onChange={(e) => setRegDni(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Teléfono</label>
                <input
                  type="tel"
                  required
                  placeholder="992556677"
                  value={regTelefono}
                  onChange={(e) => setRegTelefono(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Correo Electrónico</label>
              <input
                type="email"
                required
                placeholder="tu.correo@gmail.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Contraseña Nueva</label>
              <input
                type="password"
                required
                placeholder="Mínimo 6 caracteres"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
              />
            </div>

            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-center space-x-2">
              <Award className="w-4 h-4 text-amber-600 shrink-0" />
              <span><strong>¡Bono de Bienvenida!</strong> Recibirás 50 Puntos Club canjeables en tu primera compra.</span>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
            >
              {cargando ? 'Creando Membresía...' : 'Registrarme en el Club'}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};