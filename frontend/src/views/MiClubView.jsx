import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { TarjetaVip3D } from '../components/TarjetaVip3D';
import { RuletaClubCard } from '../components/RuletaClubCard';
import { 
  Tag, 
  Copy, 
  Check, 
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

  const copiarCodigo = (codigo) => {
    navigator.clipboard.writeText(codigo);
    setCopiadoCodigo(codigo);
    setTimeout(() => setCopiadoCodigo(null), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      
      {/* Tarjeta VIP Coleccionable Holográfica 3D */}
      <div className="space-y-4">
        <TarjetaVip3D
          usuario={usuario}
          puntos={puntos}
          nivel={nivel}
          solesPorPunto={solesPorPunto}
          documento={usuario?.numero_documento}
        />

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setVistaActual('catalogo')}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 flex items-center space-x-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Explorar Catálogo</span>
          </button>

          <button
            type="button"
            onClick={() => setBolsaAbierta(true)}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-md cursor-pointer"
          >
            <Gift className="w-4 h-4 text-amber-300" />
            <span>Canjear Puntos en Mi Bolsa</span>
          </button>
        </div>
      </div>

      {/* Ruleta Diaria de Puntos Club */}
      <RuletaClubCard onPremioGanado={refrescarPerfil} />

      {/* Cupones Promocionales Vigentes */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Tag className="w-5 h-5 text-rose-600" />
            <span>🎟️ Cupones Promocionales Vigentes</span>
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
              <div key={c.id} className="toy-card-elevate bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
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