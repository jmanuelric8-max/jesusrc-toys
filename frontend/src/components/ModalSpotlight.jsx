import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Search, X, ArrowRight, Sparkles } from 'lucide-react';

export const ModalSpotlight = ({
  abierto,
  alCerrar,
  usuario,
  setVistaActual,
  alSeleccionarJuguete
}) => {
  const inputRef = useRef(null);
  const [consulta, setConsulta] = useState('');
  const [juguetes, setJuguetes] = useState([]);

  useEffect(() => {
    if (!abierto) return;
    setConsulta('');
    setTimeout(() => inputRef.current?.focus(), 60);

    if (juguetes.length === 0) {
      apiFetch('/juguetes')
        .then((res) => {
          if (res.exito && res.datos) setJuguetes(res.datos);
        })
        .catch(() => {});
    }
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') alCerrar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [abierto, alCerrar]);

  if (!abierto) return null;

  const rol = usuario?.rol_nombre || 'INVITADO';

  const modulos = [
    { id: 'catalogo', label: '🧸 Catálogo Oficial', roles: ['INVITADO', 'CLIENTE', 'CAJERO', 'ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'reclamaciones', label: '📖 Libro de Reclamaciones', roles: ['INVITADO', 'CLIENTE', 'CAJERO', 'ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'club', label: '🏆 Mi Club y Tarjeta VIP 3D', roles: ['CLIENTE'] },
    { id: 'deseos', label: '❤️ Favoritos / Demanda', roles: ['CLIENTE', 'ADMINISTRADOR'] },
    { id: 'mis-pedidos', label: '📦 Mis Pedidos en Vivo', roles: ['CLIENTE', 'CAJERO', 'ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'chat', label: '💬 Chat Privado 1 a 1', roles: ['CLIENTE', 'CAJERO', 'ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'perfil', label: '👤 Mi Perfil y Credencial 3D', roles: ['CLIENTE', 'CAJERO', 'ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'sesiones', label: '🔐 Seguridad y Dispositivos', roles: ['CLIENTE', 'CAJERO', 'ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'pos', label: '🛒 Terminal POS Venta', roles: ['CAJERO', 'ADMINISTRADOR'] },
    { id: 'ventas', label: '🧾 Historial de Ventas', roles: ['CAJERO', 'ADMINISTRADOR'] },
    { id: 'despachos', label: '🚚 Despachos y Rutas GPS', roles: ['CAJERO', 'ADMINISTRADOR'] },
    { id: 'clientes', label: '👥 Clientes Club', roles: ['CAJERO', 'ADMINISTRADOR'] },
    { id: 'kardex', label: '📋 Kardex e Inventario', roles: ['ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'compras', label: '📥 Abastecer Compras', roles: ['ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'categorias', label: '🗂️ Categorías', roles: ['ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'etiquetas', label: '🏷️ Etiquetas Góndola', roles: ['ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'proveedores', label: '🏢 Proveedores', roles: ['ALMACENERO', 'ADMINISTRADOR'] },
    { id: 'dashboard', label: '📊 Dashboard KPIs', roles: ['ADMINISTRADOR'] },
    { id: 'cupones', label: '🎟️ Cupones Promo', roles: ['ADMINISTRADOR'] },
    { id: 'moderacion', label: '⭐ Moderar Reseñas', roles: ['ADMINISTRADOR'] },
    { id: 'usuarios', label: '👤 Usuarios y Roles', roles: ['ADMINISTRADOR'] },
    { id: 'servidor', label: '🖥️ Consola Cloud Servidor', roles: ['ADMINISTRADOR'] },
    { id: 'configuracion', label: '⚙️ Config. Empresa', roles: ['ADMINISTRADOR'] }
  ].filter((m) => m.roles.includes(rol));

  const q = consulta.trim().toLowerCase();

  const modulosFiltrados = modulos
    .filter((m) => !q || m.label.toLowerCase().includes(q))
    .slice(0, 5);

  const juguetesFiltrados = juguetes
    .filter(
      (j) =>
        !q ||
        j.nombre.toLowerCase().includes(q) ||
        j.marca.toLowerCase().includes(q) ||
        String(j.codigo_sku || '').toLowerCase().includes(q)
    )
    .slice(0, 5);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-16 sm:pt-24 p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in"
      onClick={alCerrar}
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra de Búsqueda */}
        <div className="p-4 border-b border-slate-100 flex items-center space-x-3 bg-slate-50/70">
          <Search className="w-5 h-5 text-rose-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Buscar juguetes, marcas, SKU o ir a un módulo (ej. POS, Kardex)..."
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            className="flex-1 bg-transparent text-sm font-semibold text-slate-900 placeholder-slate-400 border-none focus:ring-0 focus:shadow-none"
            style={{ boxShadow: 'none' }}
          />
          <button
            type="button"
            onClick={alCerrar}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {modulosFiltrados.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                Accesos Rápidos
              </div>
              {modulosFiltrados.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setVistaActual(m.id);
                    alCerrar();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl hover:bg-rose-50 text-xs font-bold text-slate-800 hover:text-rose-600 transition cursor-pointer"
                >
                  <span>{m.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                </button>
              ))}
            </div>
          )}

          {juguetesFiltrados.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-rose-500" />
                <span>Juguetes del Catálogo</span>
              </div>
              {juguetesFiltrados.map((j) => {
                const precio = Number(j.precio_oferta || j.precio_venta);
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => {
                      alCerrar();
                      alSeleccionarJuguete(j.id);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-2xl hover:bg-slate-100 transition text-left cursor-pointer"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={j.imagen_portada}
                        alt={j.nombre}
                        className="w-10 h-10 object-contain rounded-xl bg-slate-50 border border-slate-200 p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-slate-900 truncate">{j.nombre}</div>
                        <div className="text-[10px] text-slate-500">
                          {j.marca} • Stock: {j.stock_actual} un.
                        </div>
                      </div>
                    </div>
                    <span className="font-mono font-black text-xs text-rose-600 shrink-0 ml-2">
                      S/ {precio.toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {modulosFiltrados.length === 0 && juguetesFiltrados.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">
              No se encontraron coincidencias para "{consulta}".
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
          <span>Tip: Presiona Ctrl + K desde cualquier pantalla</span>
          <span className="font-mono bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-600">
            ESC cerrar
          </span>
        </div>
      </div>
    </div>
  );
};