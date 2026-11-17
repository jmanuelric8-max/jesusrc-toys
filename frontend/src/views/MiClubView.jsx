import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { 
  Award, 
  Tag, 
  Copy, 
  Check, 
  Sparkles, 
  ShoppingBag, 
  Calendar, 
  Gift 
} from 'lucide-react';

export const MiClubView = ({ setVistaActual }) => {
  const { usuario, refrescarPerfil } = useAuth();
  const { setBolsaAbierta } = useCart();

  const [cupones, setCupones] = useState([]);
  const [solesPorPunto, setSolesPorPunto] = useState(0.05);
  const [cargando, setCargando] = useState(true);
  const [copiadoCodigo, setCopiadoCodigo] = useState(null);

  useEffect(() => {
    cargarClub();
  }, []);

  const cargarClub = async () => {
    setCargando(true);
    try {
      await refrescarPerfil();
      const [resCupones, resEmpresa] = await Promise.all([
        apiFetch('/cupones/disponibles').catch(() => ({ datos: [] })),
        apiFetch('/empresa/configuracion').catch(() => ({ datos: null }))
      ]);

      if (resCupones.exito && resCupones.datos) {
        setCupones(resCupones.datos);
      }
      if (resEmpresa.exito && resEmpresa.datos?.soles_por_punto) {
        setSolesPorPunto(Number(resEmpresa.datos.soles_por_punto));
      }
    } catch (e) {
    } finally {
      setCargando(false);
    }
  };

  const puntos = Number(usuario?.puntos_club || 0);
  const nivel = usuario?.nivel_fidelidad || 'ESTANDAR';
  const equivalenciaSoles = (puntos * solesPorPunto).toFixed(2);

  const siguienteMeta = puntos >= 1000 ? 1000 : puntos >= 500 ? 1000 : puntos >= 100 ? 500 : 100;
  const nombreSiguienteNivel = puntos >= 1000 ? 'PLATINUM (Nivel Máximo)' : puntos >= 500 ? 'PLATINUM' : puntos >= 100 ? 'ORO' : 'PLATA';
  const progresoPct = puntos >= 1000 ? 100 : Math.min(100, Math.round((puntos / siguienteMeta) * 100));

  const copiarCodigo = (codigo) => {
    navigator.clipboard.writeText(codigo);
    setCopiadoCodigo(codigo);
    setTimeout(() => setCopiadoCodigo(null), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Tarjeta VIP de Membresía */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950 text-white p-8 rounded-3xl shadow-2xl border border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/40">
              <Award className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 block">
                Programa Oficial de Fidelidad
              </span>
              <h1 className="text-2xl font-black tracking-tight">
                {usuario?.nombres} {usuario?.apellidos}
              </h1>
            </div>
          </div>

          <span className="px-4 py-1.5 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black uppercase tracking-wider w-fit">
            Nivel {nivel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
            <span className="text-[11px] text-slate-400 font-bold block">Puntos Club Disponibles</span>
            <div className="text-3xl font-black text-amber-400 mt-1 font-mono">{puntos} Pts</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
            <span className="text-[11px] text-slate-400 font-bold block">Valor Canjeable en Caja</span>
            <div className="text-3xl font-black text-emerald-400 mt-1 font-mono">S/ {equivalenciaSoles}</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[11px] text-slate-400 font-bold block">Beneficio Directo</span>
            <p className="text-xs text-slate-200 mt-1 leading-relaxed">
              Ganas <strong>1 punto por cada S/ 1</strong> y puedes canjearlos en tu Bolsa de Compras Web o App.
            </p>
          </div>
        </div>

        {/* Progreso al siguiente nivel */}
        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-300 flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Progreso hacia {nombreSiguienteNivel}</span>
            </span>
            <span className="font-mono text-amber-300">{puntos} / {siguienteMeta} pts ({progresoPct}%)</span>
          </div>
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-amber-400 rounded-full transition-all duration-500"
              style={{ width: `${progresoPct}%` }}
            ></div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => setVistaActual('catalogo')}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Explorar Catálogo</span>
          </button>

          <button
            type="button"
            onClick={() => setBolsaAbierta(true)}
            className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 border border-white/15 cursor-pointer"
          >
            <Gift className="w-4 h-4 text-amber-300" />
            <span>Canjear Puntos en Mi Bolsa</span>
          </button>
        </div>
      </div>

      {/* Cupones Promocionales Vigentes */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Tag className="w-5 h-5 text-rose-600" />
            <span>Cupones Promocionales Vigentes</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Copia un código activo y pégalo dentro de tu Bolsa de Compras para obtener el descuento.
          </p>
        </div>

        {cargando ? (
          <div className="text-center py-12 text-xs text-slate-500 font-semibold">
            Consultando promociones activas...
          </div>
        ) : cupones.length === 0 ? (
          <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center text-xs text-slate-400">
            No hay cupones activos en este momento. ¡Vuelve pronto por nuevas campañas!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cupones.map((c) => (
              <div key={c.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-sm bg-rose-50 text-rose-600 border border-rose-200 px-3 py-1 rounded-xl">
                      {c.codigo}
                    </span>
                    <span className="text-sm font-black text-emerald-600">
                      {c.tipo_descuento === 'PORCENTAJE'
                        ? `${Number(c.valor_descuento)}% OFF`
                        : `S/ ${Number(c.valor_descuento).toFixed(2)} OFF`}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-800">{c.descripcion}</p>
                  <div className="text-[11px] text-slate-500">
                    Compra mínima: <strong className="text-slate-800">S/ {Number(c.consumo_minimo).toFixed(2)}</strong>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Válido hasta: {c.valido_hasta}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => copiarCodigo(c.codigo)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold transition flex items-center space-x-1 cursor-pointer"
                  >
                    {copiadoCodigo === c.codigo ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiadoCodigo === c.codigo ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};