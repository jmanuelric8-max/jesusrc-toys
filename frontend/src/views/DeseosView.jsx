import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Heart, ShoppingBag, BarChart2, Trash2 } from 'lucide-react';

export const DeseosView = () => {
  const { usuario } = useAuth();
  const { agregarAlCarrito, setBolsaAbierta } = useCart();

  const esAdmin = usuario?.rol_nombre === 'ADMINISTRADOR';
  const [pestaña, setPestaña] = useState(esAdmin ? 'demanda' : 'mis_deseos');
  const [reporteDemanda, setReporteDemanda] = useState([]);
  const [misDeseos, setMisDeseos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    setPestaña(esAdmin ? 'demanda' : 'mis_deseos');
    cargarDatos();
  }, [esAdmin]);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      if (esAdmin) {
        const resDemanda = await apiFetch('/deseos/demanda');
        if (resDemanda.exito) setReporteDemanda(resDemanda.datos);
      }

      const resDeseos = await apiFetch('/deseos');
      if (resDeseos.exito) setMisDeseos(resDeseos.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const quitarFavorito = async (jugueteId) => {
    try {
      const res = await apiFetch('/deseos/toggle', {
        method: 'POST',
        body: JSON.stringify({ juguete_id: jugueteId })
      });
      if (res.exito) {
        setMisDeseos(prev => prev.filter(item => item.juguete_id !== jugueteId));
      }
    } catch (err) {
      alert(err.message || 'No se pudo actualizar tu lista de deseos.');
    }
  };

  const agregarFavoritoABolsa = (item) => {
    const jugueteNormalizado = {
      ...item,
      id: item.juguete_id
    };
    agregarAlCarrito(jugueteNormalizado, 1);
    setBolsaAbierta(true);
  };

  const totalPotencial = reporteDemanda.reduce((sum, item) => sum + Number(item.potencial_ventas_estimado || 0), 0);
  const totalInteresados = reporteDemanda.reduce((sum, item) => sum + Number(item.total_interesados || 0), 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Heart className="w-7 h-7 text-rose-600 fill-rose-600" />
            <span>{esAdmin ? 'Lista de Deseos & Demanda Predictiva' : 'Mis Juguetes Favoritos'}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {esAdmin
              ? 'Análisis de intención de compra para optimizar órdenes de abastecimiento antes del quiebre de stock.'
              : 'Guarda los juguetes que más te gustan y agrégalos a tu bolsa cuando estés listo para comprar.'}
          </p>
        </div>

        {esAdmin && (
          <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs text-xs font-bold">
            <button
              onClick={() => setPestaña('demanda')}
              className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
                pestaña === 'demanda' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Demanda Predictiva</span>
            </button>
            <button
              onClick={() => setPestaña('mis_deseos')}
              className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
                pestaña === 'mis_deseos' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Mis Favoritos ({misDeseos.length})</span>
            </button>
          </div>
        )}
      </div>

      {/* PESTAÑA 1: DEMANDA PREDICTIVA (SOLO ADMINISTRADOR) */}
      {esAdmin && pestaña === 'demanda' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Potencial Estimado de Ventas</span>
              <div className="text-2xl font-black text-slate-900">
                S/ {totalPotencial.toFixed(2)}
              </div>
              <span className="text-[11px] text-emerald-600 font-bold">Proyección basada en listas activas</span>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Clientes con Intención de Compra</span>
              <div className="text-2xl font-black text-indigo-600">
                {totalInteresados} clientes
              </div>
              <span className="text-[11px] text-slate-400">En lista de espera en la plataforma</span>
            </div>

            <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-1">
              <span className="text-xs font-bold text-rose-400 uppercase">Diagnóstico Predictivo</span>
              <div className="text-base font-black text-white">
                Abastecimiento Inteligente
              </div>
              <span className="text-[11px] text-slate-400">Sugiere compras a proveedores antes del quiebre</span>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Ranking de Intención de Compra por Producto
              </span>
              <span className="text-[11px] text-slate-400 font-medium">Algoritmo predictivo de rotación</span>
            </div>

            {cargando ? (
              <div className="text-center py-16 text-xs text-slate-500 font-semibold">
                Analizando tendencias en la base de datos...
              </div>
            ) : reporteDemanda.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">Aún no hay clientes con listas de deseos registradas.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
                    <tr>
                      <th className="py-3.5 px-4">Juguete</th>
                      <th className="py-3.5 px-4 text-center">Stock Actual</th>
                      <th className="py-3.5 px-4 text-center">Clientes en Espera</th>
                      <th className="py-3.5 px-4 text-right">Potencial de Venta</th>
                      <th className="py-3.5 px-4 text-center">Semáforo de Abastecimiento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reporteDemanda.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-3">
                            <img src={item.imagen_portada} alt={item.nombre} className="w-10 h-10 object-cover rounded-xl border" />
                            <div>
                              <div className="font-extrabold text-slate-900">{item.nombre}</div>
                              <div className="text-[10px] text-slate-400 font-mono">SKU: {item.codigo_sku} ({item.marca})</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-extrabold text-slate-800">{item.stock_actual} un.</td>
                        <td className="py-3 px-4 text-center font-black text-rose-600 bg-rose-50/50">
                          {item.total_interesados} deseos
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          S/ {Number(item.potencial_ventas_estimado).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                            item.semaforo_demanda === 'CRITICO'
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : item.semaforo_demanda === 'MODERADO'
                              ? 'bg-amber-100 text-amber-700 border border-amber-200'
                              : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}>
                            <span>{item.semaforo_demanda === 'CRITICO' ? 'Demanda Supera Stock' : item.semaforo_demanda === 'MODERADO' ? 'Monitorear Compra' : 'Stock Seguro'}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PESTAÑA 2: FAVORITOS DEL USUARIO */}
      {pestaña === 'mis_deseos' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 animate-in fade-in">
          <h3 className="font-extrabold text-sm text-slate-900">Mis Productos Guardados ({misDeseos.length})</h3>
          
          {cargando ? (
            <div className="p-12 text-center text-slate-400 text-xs">Cargando tu lista de deseos...</div>
          ) : misDeseos.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Aún no tienes juguetes en tu lista de favoritos. Presiona el corazón en cualquier producto del catálogo para guardarlo aquí.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {misDeseos.map((d) => (
                <div key={d.deseo_id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-3">
                  <div className="flex items-center space-x-3">
                    <img src={d.imagen_portada} alt={d.nombre} className="w-16 h-16 object-cover rounded-xl bg-white border border-slate-200 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] text-rose-600 font-bold uppercase">{d.marca}</div>
                      <div className="text-xs font-bold text-slate-900 truncate">{d.nombre}</div>
                      <div className="text-sm font-black text-slate-900 mt-0.5">
                        S/ {Number(d.precio_oferta || d.precio_venta).toFixed(2)}
                      </div>
                      <div className={`text-[10px] font-bold ${d.stock_actual <= d.stock_minimo ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {d.stock_actual > 0 ? `${d.stock_actual} unidades disponibles` : 'Agotado'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => agregarFavoritoABolsa(d)}
                      disabled={d.stock_actual <= 0}
                      className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Agregar a Bolsa</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => quitarFavorito(d.juguete_id)}
                      title="Quitar de favoritos"
                      className="p-2 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-xl transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};