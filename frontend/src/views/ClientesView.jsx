import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { TablaSkeleton } from '../components/AdminSkeletons';
import { 
  UserCheck, 
  Search, 
  Gift, 
  CheckCircle2, 
  Phone, 
  Mail, 
  X 
} from 'lucide-react';

export const ClientesView = () => {
  const [datosClub, setDatosClub] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  // Modal para Bonificar Puntos
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [puntosDelta, setPuntosDelta] = useState('50');
  const [motivoAjuste, setMotivoAjuste] = useState('Bono de fidelidad comercial');
  const [guardandoPuntos, setGuardandoPuntos] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  useEffect(() => {
    cargarClientes();
  }, []);

  const cargarClientes = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/clientes');
      if (res.exito) setDatosClub(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleAjustarPuntos = async (e) => {
    e.preventDefault();
    setGuardandoPuntos(true);

    try {
      const res = await apiFetch('/clientes/ajustar-puntos', {
        method: 'PUT',
        body: JSON.stringify({
          cliente_id: clienteSeleccionado.cliente_id,
          puntos_delta: Number(puntosDelta),
          motivo: motivoAjuste.trim()
        })
      });

      if (res.exito) {
        setMensajeExito(res.mensaje);
        setClienteSeleccionado(null);
        setPuntosDelta('50');
        cargarClientes();
        setTimeout(() => setMensajeExito(''), 5000);
      }
    } catch (err) {
      alert(err.message || 'Error al ajustar puntos.');
    } finally {
      setGuardandoPuntos(false);
    }
  };

  const listaClientes = datosClub?.clientes || [];
  const clientesFiltrados = listaClientes.filter(c =>
    `${c.nombres} ${c.apellidos}`.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.numero_documento.includes(busqueda) ||
    c.email.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <UserCheck className="w-7 h-7 text-rose-600" />
            <span>Directorio de Clientes y Programa de Fidelidad</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Gestión de membresías Club Jesús RC, niveles de fidelidad (Plata, Oro, Platinum) y saldo de puntos.
          </p>
        </div>

        {/* Buscador */}
        <div className="w-full sm:w-72 relative">
          <input
            type="text"
            placeholder="Buscar por DNI, nombre o correo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 shadow-xs focus:ring-2 focus:ring-rose-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* 3 Tarjetas de Métricas de Lealtad */}
      {datosClub && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
            <span className="text-xs font-bold text-slate-400 uppercase">Miembros Registrados</span>
            <div className="text-2xl font-black text-slate-900">
              {datosClub.total_miembros} clientes
            </div>
            <span className="text-[11px] text-emerald-600 font-bold">Compradores fidelizados</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
            <span className="text-xs font-bold text-slate-400 uppercase">Puntos en Circulación</span>
            <div className="text-2xl font-black text-amber-500">
              {datosClub.puntos_circulacion} Pts
            </div>
            <span className="text-[11px] text-slate-400">Canjeables como descuento en tienda</span>
          </div>

          <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-1">
            <span className="text-xs font-bold text-rose-400 uppercase">Equivalencia en Soles</span>
            <div className="text-2xl font-black text-white">
              S/ {Number(datosClub.equivalencia_soles).toFixed(2)}
            </div>
            <span className="text-[11px] text-slate-400">Respaldo financiero en caja comercial</span>
          </div>
        </div>
      )}

      {/* Tabla de Clientes */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {cargando ? (
          <TablaSkeleton filas={6} columnas={6} />
        ) : clientesFiltrados.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No se encontraron clientes registrados.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                <tr>
                  <th className="py-3.5 px-4">Cliente / Titular</th>
                  <th className="py-3.5 px-4">Documento</th>
                  <th className="py-3.5 px-4">Contacto</th>
                  <th className="py-3.5 px-4 text-center">Nivel Club</th>
                  <th className="py-3.5 px-4 text-center">Saldo Puntos</th>
                  <th className="py-3.5 px-4 text-right">Consumo Histórico</th>
                  <th className="py-3.5 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clientesFiltrados.map((c) => {
                  const tieneFoto = c.foto_perfil && c.foto_perfil.startsWith('http');
                  const iniciales = `${c.nombres?.trim()?.charAt(0) || ''}${c.apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U';

                  return (
                    <tr key={c.cliente_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden shrink-0">
                            {tieneFoto ? (
                              <img 
                                src={c.foto_perfil} 
                                alt="Avatar" 
                                className="w-full h-full object-cover" 
                              />
                            ) : (
                              <span className="text-xs font-black text-white">
                                {iniciales}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900">{c.nombres} {c.apellidos}</div>
                            <div className="text-[10px] text-slate-400">Registrado el: {c.created_at.substring(0, 10)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                        {c.tipo_documento}: {c.numero_documento}
                      </td>
                      <td className="py-3.5 px-4 space-y-0.5">
                        <div className="flex items-center space-x-1.5 text-slate-600 font-mono">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{c.telefono || 'Sin teléfono'}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 text-slate-500">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span>{c.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                          c.nivel_fidelidad === 'PLATINUM'
                            ? 'bg-purple-100 text-purple-700 border border-purple-200'
                            : c.nivel_fidelidad === 'ORO'
                            ? 'bg-amber-100 text-amber-700 border border-amber-200'
                            : c.nivel_fidelidad === 'PLATA'
                            ? 'bg-slate-200 text-slate-800'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {c.nivel_fidelidad}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="font-black text-amber-600 text-sm font-mono">{c.puntos_club} pts</div>
                        <div className="text-[10px] text-slate-400 font-semibold">Equiv: S/ {(c.puntos_club * 0.05).toFixed(2)}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800">
                        S/ {Number(c.total_gastado).toFixed(2)}
                        <div className="text-[10px] text-slate-400 font-normal">{c.total_compras} órdenes</div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => { setClienteSeleccionado(c); setPuntosDelta('50'); }}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white rounded-xl text-[10px] font-bold transition border border-rose-200 flex items-center space-x-1 mx-auto cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>Bonificar Puntos</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para Bonificar / Ajustar Puntos Club */}
      {clienteSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Gift className="w-5 h-5 text-rose-600" />
                <h3 className="font-black text-base text-slate-900">Bonificación de Fidelidad</h3>
              </div>
              <button onClick={() => setClienteSeleccionado(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
              <div className="text-slate-400">Cliente seleccionado:</div>
              <div className="font-extrabold text-slate-900 text-sm">{clienteSeleccionado.nombres} {clienteSeleccionado.apellidos}</div>
              <div className="text-[11px] text-slate-500 font-mono">DNI: {clienteSeleccionado.numero_documento} • Saldo actual: {clienteSeleccionado.puntos_club} pts</div>
            </div>

            <form onSubmit={handleAjustarPuntos} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Cantidad de Puntos a Sumar (o restar con signo -)</label>
                <input
                  type="number"
                  required
                  placeholder="50"
                  value={puntosDelta}
                  onChange={(e) => setPuntosDelta(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-900 focus:bg-white text-base"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Equivale a un descuento directo de S/ {(Number(puntosDelta || 0) * 0.05).toFixed(2)}.</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Motivo Comercial del Bono</label>
                <input
                  type="text"
                  required
                  placeholder="Bono de cumpleaños, campaña de fidelización..."
                  value={motivoAjuste}
                  onChange={(e) => setMotivoAjuste(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setClienteSeleccionado(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoPuntos}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
                >
                  {guardandoPuntos ? 'Actualizando...' : 'Aplicar Bonificación'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};