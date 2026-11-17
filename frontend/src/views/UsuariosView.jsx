import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Users, UserPlus, Shield, CheckCircle2, Lock, Mail, Phone, User, AlertCircle, ToggleLeft, ToggleRight } from 'lucide-react';

export const UsuariosView = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);

  // Formulario nuevo usuario
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [rolId, setRolId] = useState(2); // 2: CAJERO por defecto
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [resUsuarios, resRoles] = await Promise.all([
        apiFetch('/usuarios'),
        apiFetch('/usuarios/roles')
      ]);
      if (resUsuarios.exito) setUsuarios(resUsuarios.datos);
      if (resRoles.exito) setRoles(resRoles.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError('');

    try {
      const res = await apiFetch('/usuarios', {
        method: 'POST',
        body: JSON.stringify({
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          email: email.trim(),
          telefono: telefono.trim(),
          password: password,
          rol_id: Number(rolId)
        })
      });

      if (res.exito) {
        setMensaje(`¡Colaborador ${nombres} registrado con éxito!`);
        setModalCrearAbierto(false);
        setNombres('');
        setApellidos('');
        setEmail('');
        setTelefono('');
        setPassword('');
        cargarDatos();
        setTimeout(() => setMensaje(''), 5000);
      }
    } catch (err) {
      setError(err.message || 'Error al registrar colaborador.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (usuarioId, estadoActual) => {
    const nuevoEstado = estadoActual === 1 ? 0 : 1;
    try {
      const res = await apiFetch('/usuarios/cambiar-estado', {
        method: 'PUT',
        body: JSON.stringify({ usuario_id: usuarioId, activo: nuevoEstado })
      });
      if (res.exito) {
        cargarDatos();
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
            <Users className="w-7 h-7 text-rose-600" />
            <span>Gestión de Colaboradores y Roles (M2)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Administración de cuentas con acceso restringido por roles (Administrador, Cajero, Almacenero).
          </p>
        </div>

        <button
          onClick={() => setModalCrearAbierto(true)}
          className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 flex items-center space-x-2"
        >
          <UserPlus className="w-4 h-4" />
          <span>Registrar Nuevo Colaborador</span>
        </button>
      </div>

      {mensaje && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensaje}</span>
        </div>
      )}

      {/* Tabla de Usuarios */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {cargando ? (
          <div className="text-center py-16 text-xs text-slate-500 font-semibold">
            Consultando colaboradores en la base de datos MySQL...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                <tr>
                  <th className="py-3.5 px-4">Colaborador</th>
                  <th className="py-3.5 px-4">Correo Corporativo</th>
                  <th className="py-3.5 px-4">Rol Asignado</th>
                  <th className="py-3.5 px-4">Teléfono</th>
                  <th className="py-3.5 px-4 text-center">Sesiones Activas</th>
                  <th className="py-3.5 px-4 text-center">Estado</th>
                  <th className="py-3.5 px-4 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuarios.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{u.nombres} {u.apellidos}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: #{u.id}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 font-semibold">{u.email}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                        u.rol_nombre === 'ADMINISTRADOR'
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : u.rol_nombre === 'CAJERO'
                          ? 'bg-blue-100 text-blue-700 border border-blue-200'
                          : u.rol_nombre === 'ALMACENERO'
                          ? 'bg-amber-100 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {u.rol_nombre}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">{u.telefono || 'Sin teléfono'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                        {u.total_sesiones_activas} disp.
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        Number(u.activo) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {Number(u.activo) === 1 ? 'Activo' : 'Suspendido'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => cambiarEstado(u.id, Number(u.activo))}
                        title={Number(u.activo) === 1 ? 'Suspender acceso' : 'Activar acceso'}
                        className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition"
                      >
                        {Number(u.activo) === 1 ? (
                          <ToggleRight className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-slate-400" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para Crear Nuevo Colaborador */}
      {modalCrearAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            
            <div className="text-center">
              <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-lg shadow-rose-600/30">
                <UserPlus className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Nuevo Colaborador</h3>
              <p className="text-xs text-slate-500">Asigna credenciales y rol para operar en el sistema</p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCrearUsuario} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombres</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Pedro"
                    value={nombres}
                    onChange={(e) => setNombres(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Apellidos</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Castillo"
                    value={apellidos}
                    onChange={(e) => setApellidos(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Correo Corporativo</label>
                <input
                  type="email"
                  required
                  placeholder="ejemplo@jesusrc-toys.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Teléfono Móvil</label>
                <input
                  type="tel"
                  required
                  placeholder="987654321"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rol Operativo</label>
                <select
                  value={rolId}
                  onChange={(e) => setRolId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{r.nombre} — {r.descripcion}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Contraseña de Acceso</label>
                <input
                  type="password"
                  required
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setModalCrearAbierto(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30 disabled:opacity-50"
                >
                  {guardando ? 'Guardando...' : 'Crear Cuenta'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};