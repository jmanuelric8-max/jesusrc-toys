import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { DashboardDonutCard } from '../components/DashboardDonutCard';
import { DashboardCierreCajaTab } from '../components/DashboardCierreCajaTab';
import { 
  DollarSign, ShoppingCart, AlertTriangle, Users, 
  TrendingUp, Award, CreditCard, FileText, BarChart3
} from 'lucide-react';

export const DashboardView = () => {
  const [pestaña, setPestaña] = useState('kpis');
  const [kpis, setKpis] = useState(null);
  const [cargandoKpis, setCargandoKpis] = useState(true);

  const [fechaDesde, setFechaDesde] = useState(new Date().toISOString().split('T')[0]);
  const [fechaHasta, setFechaHasta] = useState(new Date().toISOString().split('T')[0]);
  const [reporte, setReporte] = useState(null);
  const [barraSeleccionada, setBarraSeleccionada] = useState(null);

  useEffect(() => {
    cargarKpis();
    cargarReporte();
  }, []);

  const cargarKpis = async () => {
    setCargandoKpis(true);
    try {
      const res = await apiFetch('/dashboard/kpis');
      if (res.exito) setKpis(res.datos);
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoKpis(false);
    }
  };

  const cargarReporte = async () => {
    try {
      const res = await apiFetch(`/dashboard/reporte-ventas?desde=${fechaDesde}&hasta=${fechaHasta}`);
      if (res.exito) setReporte(res.datos);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFiltrarFechas = (e) => {
    e.preventDefault();
    cargarReporte();
  };

  const ventasSemanales = kpis?.grafico_semanal || [];
  const maxVentaSemanal = Math.max(...ventasSemanales.map(v => Number(v.total)), 500);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <TrendingUp className="w-7 h-7 text-rose-600" />
            <span>Inteligencia Financiera y Cierre Contable</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Métricas ejecutivas en tiempo real, gráficos analíticos reales y arqueo de caja conforme al marco fiscal peruano.
          </p>
        </div>

        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs text-xs font-bold">
          <button
            onClick={() => setPestaña('kpis')}
            className={`px-4 py-2 rounded-xl transition cursor-pointer ${pestaña === 'kpis' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Tablero de KPIs & Gráficos
          </button>
          <button
            onClick={() => setPestaña('cierre_caja')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${pestaña === 'cierre_caja' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Cierre de Caja & PDF</span>
          </button>
        </div>
      </div>

      {pestaña === 'kpis' && (
        <div className="space-y-8 animate-in fade-in">
          {cargandoKpis ? (
            <div className="text-center py-20 text-xs text-slate-500 font-semibold">
              Calculando indicadores financieros ejecutivos...
            </div>
          ) : kpis ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4">
                  <div className="p-3.5 bg-rose-100 text-rose-600 rounded-2xl"><DollarSign className="w-6 h-6" /></div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">Ingresos del Mes</div>
                    <div className="text-2xl font-black text-slate-900">S/ {kpis.ingresos_mes.toFixed(2)}</div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4">
                  <div className="p-3.5 bg-indigo-100 text-indigo-600 rounded-2xl"><ShoppingCart className="w-6 h-6" /></div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">Pedidos Emitidos</div>
                    <div className="text-2xl font-black text-slate-900">{kpis.pedidos_mes} pedidos</div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4">
                  <div className="p-3.5 bg-amber-100 text-amber-600 rounded-2xl"><AlertTriangle className="w-6 h-6" /></div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">Quiebres de Stock</div>
                    <div className="text-2xl font-black text-amber-600">{kpis.quiebres_stock} productos</div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4">
                  <div className="p-3.5 bg-emerald-100 text-emerald-600 rounded-2xl"><Users className="w-6 h-6" /></div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">Clientes Activos</div>
                    <div className="text-2xl font-black text-slate-900">{kpis.total_clientes} miembros</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b pb-4">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2">
                        <BarChart3 className="w-5 h-5 text-rose-600" />
                        <span>Curva de Recaudación — Últimos 7 Días</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Ventas netas por fecha extraídas de MySQL.</p>
                    </div>

                    {barraSeleccionada && (
                      <div className="bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 animate-in fade-in">
                        {barraSeleccionada.fecha}: S/ {Number(barraSeleccionada.total).toFixed(2)}
                      </div>
                    )}
                  </div>

                  {ventasSemanales.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">Sin ventas en los últimos 7 días.</div>
                  ) : (
                    <div className="pt-6">
                      <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 px-2">
                        {ventasSemanales.map((item, idx) => {
                          const porcentajeAltura = Math.max(12, Math.round((Number(item.total) / maxVentaSemanal) * 100));
                          const esHover = barraSeleccionada?.fecha === item.fecha;

                          return (
                            <div 
                              key={idx} 
                              className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                              onMouseEnter={() => setBarraSeleccionada(item)}
                              onMouseLeave={() => setBarraSeleccionada(null)}
                            >
                              <span className="text-[10px] font-black text-slate-700 font-mono mb-2 group-hover:text-rose-600 transition">
                                S/ {Number(item.total).toFixed(0)}
                              </span>

                              <div 
                                className={`w-full max-w-[48px] rounded-2xl transition-all duration-300 ${
                                  esHover 
                                    ? 'bg-rose-600 shadow-lg shadow-rose-600/40 scale-105' 
                                    : 'bg-gradient-to-t from-slate-900 to-slate-700 hover:from-rose-600 hover:to-rose-500'
                                }`}
                                style={{ height: `${porcentajeAltura}%` }}
                              ></div>

                              <span className="text-[10px] font-bold text-slate-400 mt-2 whitespace-nowrap">
                                {item.fecha.substring(5)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <DashboardDonutCard ventasCategorias={kpis.ventas_categorias || []} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-sm text-slate-800 flex items-center space-x-2">
                    <CreditCard className="w-4 h-4 text-rose-600" />
                    <span>Distribución de Ingresos por Medio de Pago</span>
                  </h3>
                  <div className="space-y-3">
                    {kpis.ventas_metodos.map((m, i) => (
                      <div key={i} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center space-x-3">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
                          <span className="text-xs font-bold text-slate-800">{m.metodo_pago}</span>
                          <span className="text-[11px] text-slate-400">({m.cantidad} transacciones)</span>
                        </div>
                        <span className="text-xs font-black text-slate-900">S/ {Number(m.monto).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-sm text-slate-800 flex items-center space-x-2">
                    <Award className="w-4 h-4 text-rose-600" />
                    <span>Productos de Mayor Demanda y Rotación</span>
                  </h3>
                  <div className="space-y-3">
                    {kpis.top_juguetes.map((j, i) => (
                      <div key={i} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center space-x-3">
                          <span className="font-black text-xs text-rose-600 w-5">#{i + 1}</span>
                          <div>
                            <div className="text-xs font-bold text-slate-800 line-clamp-1">{j.nombre_juguete}</div>
                            <div className="text-[10px] text-slate-400">{j.total_unidades} unidades despachadas</div>
                          </div>
                        </div>
                        <span className="text-xs font-black text-slate-900">S/ {Number(j.total_recaudado).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {pestaña === 'cierre_caja' && (
        <DashboardCierreCajaTab
          fechaDesde={fechaDesde}
          setFechaDesde={setFechaDesde}
          fechaHasta={fechaHasta}
          setFechaHasta={setFechaHasta}
          reporte={reporte}
          onFiltrarFechas={handleFiltrarFechas}
        />
      )}
    </div>
  );
};