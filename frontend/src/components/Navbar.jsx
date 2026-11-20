import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme, ESTILOS_DECORACION } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../services/api';
import { estaSilenciado, alternarSilencio, sonidoPop } from '../utils/soundEffects';
import { SelectorEstiloMenu } from './SelectorEstiloMenu';
import { 
  ShoppingBag, LogOut, Bell, AlertTriangle, 
  FileText, Truck, Sun, Moon, ChevronDown, User, Search,
  Volume2, VolumeX, Menu, X
} from 'lucide-react';

export const Navbar = ({ vistaActual, setVistaActual, onAbrirSpotlight }) => {
  const { usuario, cerrarSesion } = useAuth();
  const { esOscuro, toggleTema, estiloId, setEstiloId } = useTheme();
  const { totalItems, setBolsaAbierta } = useCart();

  const [empresa, setEmpresa] = useState({ nombre_comercial: 'Jesús RC Toys' });
  const [notificacionesAbierto, setNotificacionesAbierto] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(null);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [alertas, setAlertas] = useState({ quiebres: 0, despachosPendientes: 0 });
  const [chatNoLeidos, setChatNoLeidos] = useState(0);
  const [silenciado, setSilenciado] = useState(() => estaSilenciado());

  useEffect(() => {
    const handler = (e) => setSilenciado(e.detail);
    window.addEventListener('cambio_silencio_toys', handler);
    return () => window.removeEventListener('cambio_silencio_toys', handler);
  }, []);

  const handleToggleSonido = () => {
    const nuevo = alternarSilencio();
    setSilenciado(nuevo);
    if (!nuevo) sonidoPop();
  };

  useEffect(() => {
    apiFetch('/empresa/configuracion')
      .then((res) => {
        if (res.exito && res.datos) setEmpresa(res.datos);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!usuario) {
      setChatNoLeidos(0);
      return;
    }

    const cargarContadores = () => {
      apiFetch('/chat/no-leidos')
        .then((res) => {
          if (res.exito && res.datos) {
            setChatNoLeidos(Number(res.datos.total_no_leidos || 0));
          }
        })
        .catch(() => {});

      if (['ADMINISTRADOR', 'CAJERO', 'ALMACENERO'].includes(usuario.rol_nombre)) {
        Promise.all([
          apiFetch('/juguetes/alertas-quiebre').catch(() => ({ datos: [] })),
          apiFetch('/ventas/despachos').catch(() => ({ datos: [] }))
        ]).then(([resQ, resD]) => {
          setAlertas({
            quiebres: resQ.datos?.length || 0,
            despachosPendientes:
              resD.datos?.filter((d) => d.estado_envio === 'POR_DESPACHAR').length || 0
          });
        });
      }
    };

    cargarContadores();
    const intervalo = setInterval(cargarContadores, 5000);
    return () => clearInterval(intervalo);
  }, [usuario, vistaActual]);

  const palabrasNombre = (empresa.nombre_comercial || 'JJ Toys').trim().split(/\s+/);
  const inicialesLogo =
    palabrasNombre[0]?.length === 2 && palabrasNombre[0] === palabrasNombre[0].toUpperCase()
      ? palabrasNombre[0]
      : palabrasNombre.slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('') || 'RC';

  const inicialesUsuario = usuario
    ? `${usuario.nombres?.trim()?.charAt(0) || ''}${usuario.apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U'
    : 'U';
  const tieneFotoUsuario =
    usuario?.foto_perfil &&
    usuario.foto_perfil.startsWith('http') &&
    !usuario.foto_perfil.includes('unsplash');

  const totalNotificaciones = alertas.quiebres + alertas.despachosPendientes;
  const esAdmin = usuario?.rol_nombre === 'ADMINISTRADOR';
  const esCajero = usuario?.rol_nombre === 'CAJERO';
  const esAlmacenero = usuario?.rol_nombre === 'ALMACENERO';
  const esCliente = usuario?.rol_nombre === 'CLIENTE';

  const navegar = (vista) => {
    sonidoPop();
    setMenuAbierto(null);
    setNotificacionesAbierto(false);
    setMenuMovilAbierto(false);
    setVistaActual(vista);
  };

  const handleCerrarSesion = async () => {
    sonidoPop();
    setMenuMovilAbierto(false);
    await cerrarSesion();
    setVistaActual('catalogo');
  };

  const claseBotonNav = (activo) =>
    `flex items-center space-x-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
      activo
        ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
        : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-700'
    }`;

  const itemsAlmacen = [
    { id: 'kardex', label: '📋 Kardex e Inventario' },
    { id: 'compras', label: '📥 Abastecer Compras' },
    { id: 'categorias', label: '🗂️ Categorías' },
    { id: 'etiquetas', label: '🏷️ Etiquetas Góndola' },
    { id: 'proveedores', label: '🏢 Proveedores' }
  ];

  const itemsGerencia = [
    { id: 'dashboard', label: '📊 Dashboard KPIs' },
    { id: 'clientes', label: '👥 Clientes Club' },
    { id: 'cupones', label: '🎟️ Cupones Promo' },
    { id: 'moderacion', label: '⭐ Moderar Reseñas' },
    { id: 'deseos', label: '❤️ Demanda y Deseos' },
    { id: 'reclamaciones', label: '📖 Libro de Reclamos' },
    { id: 'usuarios', label: '👤 Usuarios y Roles' },
    { id: 'servidor', label: '🖥️ Consola Servidor' },
    { id: 'sesiones', label: '🔐 Seguridad Sesiones' },
    { id: 'mis-pedidos', label: '📦 Mis Pedidos' },
    { id: 'configuracion', label: '⚙️ Config. Empresa' }
  ];

  return (
    <header className="bg-slate-950/95 backdrop-blur-md text-white sticky top-0 z-50 shadow-xl border-b border-slate-800/80">
      <div className="max-w-[1650px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[68px] sm:h-[72px] gap-2">
          
          {/* Logo Dinámico + Botón Menú Móvil */}
          <div className="flex items-center space-x-2 sm:space-x-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNotificacionesAbierto(false);
                setMenuMovilAbierto((prev) => !prev);
              }}
              className="lg:hidden p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
              title="Abrir menú"
            >
              {menuMovilAbierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div
              className="flex items-center space-x-2.5 cursor-pointer group"
              onClick={() => navegar('catalogo')}
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-rose-600 flex items-center justify-center font-black text-sm sm:text-base tracking-wider shadow-lg shadow-rose-600/30 border border-white/20 group-hover:scale-105 transition duration-300">
                {inicialesLogo}
              </div>
              <div className="hidden sm:block">
                <span className="font-black text-base tracking-tight text-white block leading-none group-hover:text-rose-400 transition">
                  {empresa.nombre_comercial}
                </span>
                <span className="text-[9px] text-rose-400 font-bold uppercase tracking-widest mt-1 block">
                  Juguetería Oficial
                </span>
              </div>
            </div>
          </div>

          {/* Menú Desktop en 1 sola línea ordenada */}
          <nav className="hidden lg:flex items-center space-x-1 flex-nowrap">
            <button onClick={() => navegar('catalogo')} className={claseBotonNav(vistaActual === 'catalogo')}>
              <span>🧸 Catálogo</span>
            </button>

            {esCliente && (
              <>
                <button onClick={() => navegar('deseos')} className={claseBotonNav(vistaActual === 'deseos')}>
                  <span>❤️ Favoritos</span>
                </button>
                <button onClick={() => navegar('club')} className={claseBotonNav(vistaActual === 'club')}>
                  <span>🏆 Mi Club</span>
                </button>
              </>
            )}

            {usuario && !esAdmin && (
              <button onClick={() => navegar('mis-pedidos')} className={claseBotonNav(vistaActual === 'mis-pedidos')}>
                <span>📦 Mis Pedidos</span>
              </button>
            )}

            {(esAdmin || esCajero) && (
              <>
                <button onClick={() => navegar('pos')} className={claseBotonNav(vistaActual === 'pos')}>
                  <span>🛒 POS Venta</span>
                </button>
                <button onClick={() => navegar('ventas')} className={claseBotonNav(vistaActual === 'ventas')}>
                  <span>🧾 Ventas</span>
                </button>
                <button onClick={() => navegar('despachos')} className={claseBotonNav(vistaActual === 'despachos')}>
                  <span>🚚 Despachos</span>
                </button>
              </>
            )}

            {esCajero && (
              <button onClick={() => navegar('clientes')} className={claseBotonNav(vistaActual === 'clientes')}>
                <span>👥 Clientes Club</span>
              </button>
            )}

            {esAlmacenero && itemsAlmacen.map((it) => (
              <button key={it.id} onClick={() => navegar(it.id)} className={claseBotonNav(vistaActual === it.id)}>
                <span>{it.label}</span>
              </button>
            ))}

            {esAdmin && (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificacionesAbierto(false);
                      setMenuAbierto(menuAbierto === 'almacen' ? null : 'almacen');
                    }}
                    className={claseBotonNav(itemsAlmacen.some((i) => i.id === vistaActual))}
                  >
                    <span>📦 Almacén</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {menuAbierto === 'almacen' && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuAbierto(null)} />
                      <div className="absolute left-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 text-slate-900 z-50 space-y-1 animate-in fade-in zoom-in-95">
                        {itemsAlmacen.map((it) => (
                          <button
                            key={it.id}
                            onClick={() => navegar(it.id)}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                              vistaActual === it.id ? 'bg-rose-600 text-white' : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            {it.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificacionesAbierto(false);
                      setMenuAbierto(menuAbierto === 'gerencia' ? null : 'gerencia');
                    }}
                    className={claseBotonNav(itemsGerencia.some((i) => i.id === vistaActual))}
                  >
                    <span>📊 Gerencia</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {menuAbierto === 'gerencia' && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuAbierto(null)} />
                      <div className="absolute left-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 text-slate-900 z-50 space-y-1 animate-in fade-in zoom-in-95 max-h-[75vh] overflow-y-auto">
                        {itemsGerencia.map((it) => (
                          <button
                            key={it.id}
                            onClick={() => navegar(it.id)}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                              vistaActual === it.id ? 'bg-rose-600 text-white' : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            {it.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}

            {usuario && (
              <button onClick={() => navegar('chat')} className={`${claseBotonNav(vistaActual === 'chat')} relative`}>
                <span>💬 Chat</span>
                {chatNoLeidos > 0 && (
                  <span className="bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none">
                    {chatNoLeidos > 99 ? '99+' : chatNoLeidos}
                  </span>
                )}
              </button>
            )}

            {usuario && !esAdmin && (
              <button onClick={() => navegar('sesiones')} className={claseBotonNav(vistaActual === 'sesiones')}>
                <span>📱 Dispositivos</span>
              </button>
            )}

            {!esAdmin && (
              <button onClick={() => navegar('reclamaciones')} className={claseBotonNav(vistaActual === 'reclamaciones')}>
                <span>📖 Reclamos</span>
              </button>
            )}
          </nav>

          {/* Herramientas Derecha (compacto en móvil para evitar desbordes) */}
          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              type="button"
              onClick={onAbrirSpotlight}
              className="flex items-center space-x-1.5 p-2 sm:px-2.5 sm:py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition border border-slate-800 text-xs font-bold cursor-pointer"
              title="Buscador rápido (Ctrl + K)"
            >
              <Search className="w-4 h-4 text-rose-400" />
              <span className="hidden 2xl:inline font-mono text-[10px] bg-slate-800 px-1.5 py-0.5 rounded">
                Ctrl+K
              </span>
            </button>

            {/* En móvil se accede a Sonido, Decorar y Tema desde el menú hamburguesa para no saturar */}
            <button
              type="button"
              onClick={handleToggleSonido}
              className="hidden md:inline-flex p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition border border-slate-800 cursor-pointer"
              title={silenciado ? 'Activar efectos de sonido' : 'Silenciar efectos de sonido'}
            >
              {silenciado ? (
                <VolumeX className="w-4 h-4 text-slate-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-rose-400" />
              )}
            </button>

            <button
              onClick={() => {
                sonidoPop();
                setBolsaAbierta(true);
              }}
              className="p-2 sm:p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white transition border border-slate-800 relative cursor-pointer"
              title="Abrir Mi Bolsa de Compras"
            >
              <ShoppingBag className="w-4 h-4 text-rose-400" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border-2 border-slate-950">
                  {totalItems > 99 ? '99+' : totalItems}
                </span>
              )}
            </button>

            <div className="hidden md:block">
              <SelectorEstiloMenu />
            </div>

            <button
              onClick={() => {
                sonidoPop();
                toggleTema();
              }}
              className="hidden md:inline-flex p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-amber-400 transition border border-slate-800 cursor-pointer"
              title={esOscuro ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
            >
              {esOscuro ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>

            {usuario && (esAdmin || esCajero || esAlmacenero) && (
              <div className="relative">
                <button
                  onClick={() => {
                    sonidoPop();
                    setMenuAbierto(null);
                    setMenuMovilAbierto(false);
                    setNotificacionesAbierto(!notificacionesAbierto);
                  }}
                  className="p-2 sm:p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition border border-slate-800 relative cursor-pointer"
                  title="Centro de Alertas"
                >
                  <Bell className="w-4 h-4" />
                  {totalNotificaciones > 0 && (
                    <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full animate-pulse border-2 border-slate-950">
                      {totalNotificaciones}
                    </span>
                  )}
                </button>

                {notificacionesAbierto && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotificacionesAbierto(false)} />
                    <div className="fixed inset-x-3 top-[74px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-3 sm:w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 p-4 text-slate-900 z-50 space-y-2 text-xs">
                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="font-extrabold">🔔 Centro de Alertas</span>
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                          {totalNotificaciones} activas
                        </span>
                      </div>
                      {alertas.quiebres > 0 && (
                        <div onClick={() => navegar('kardex')} className="p-2.5 bg-amber-50 hover:bg-amber-100 rounded-xl cursor-pointer border border-amber-200 flex items-start space-x-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">Quiebre de Stock</div>
                            <div className="text-[11px] text-slate-500">{alertas.quiebres} juguetes en nivel crítico.</div>
                          </div>
                        </div>
                      )}
                      {alertas.despachosPendientes > 0 && (
                        <div onClick={() => navegar('despachos')} className="p-2.5 bg-blue-50 hover:bg-blue-100 rounded-xl cursor-pointer border border-blue-200 flex items-start space-x-2">
                          <Truck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">Despachos Pendientes</div>
                            <div className="text-[11px] text-slate-500">{alertas.despachosPendientes} pedidos por enviar.</div>
                          </div>
                        </div>
                      )}
                      <div onClick={() => navegar('reclamaciones')} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl cursor-pointer border border-slate-200 flex items-start space-x-2">
                        <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">Libro de Reclamaciones</div>
                          <div className="text-[11px] text-slate-500">Bandeja oficial INDECOPI.</div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {usuario ? (
              <div className="flex items-center space-x-1.5 sm:space-x-2 bg-slate-900/90 border border-slate-800 p-1 sm:p-1.5 sm:pr-2 rounded-2xl">
                <div
                  onClick={() => navegar('perfil')}
                  className="w-8 h-8 rounded-xl flex items-center justify-center border border-rose-500 cursor-pointer hover:scale-105 transition bg-rose-600 overflow-hidden shrink-0"
                  title="Ver Mi Perfil"
                >
                  {tieneFotoUsuario ? (
                    <img src={usuario.foto_perfil} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-black text-white">{inicialesUsuario}</span>
                  )}
                </div>

                <div onClick={() => navegar('perfil')} className="text-left hidden xl:block cursor-pointer max-w-[140px]">
                  <div className="text-[9px] font-bold text-rose-400 leading-none">{usuario.rol_nombre}</div>
                  <div className="text-xs font-extrabold text-white leading-tight mt-0.5 hover:text-rose-400 transition truncate">
                    {usuario.nombres} {usuario.apellidos ? usuario.apellidos.split(' ')[0] : ''}
                  </div>
                </div>

                <button
                  onClick={handleCerrarSesion}
                  title="Cerrar Sesión"
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => navegar('login')}
                className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-lg shadow-rose-600/30 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Ingresar</span>
              </button>
            )}
          </div>

        </div>

        {/* Menú desplegable en móviles/tablets (< lg) */}
        {menuMovilAbierto && (
          <div className="lg:hidden pb-4 pt-3 border-t border-slate-800 space-y-3 animate-in fade-in max-h-[calc(100dvh-76px)] overflow-y-auto">
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => navegar('catalogo')} className={claseBotonNav(vistaActual === 'catalogo')}>
                <span>🧸 Catálogo</span>
              </button>
              {esCliente && (
                <>
                  <button onClick={() => navegar('deseos')} className={claseBotonNav(vistaActual === 'deseos')}>
                    <span>❤️ Favoritos</span>
                  </button>
                  <button onClick={() => navegar('club')} className={claseBotonNav(vistaActual === 'club')}>
                    <span>🏆 Mi Club</span>
                  </button>
                </>
              )}
              {usuario && (
                <button onClick={() => navegar('mis-pedidos')} className={claseBotonNav(vistaActual === 'mis-pedidos')}>
                  <span>📦 Mis Pedidos</span>
                </button>
              )}
              {(esAdmin || esCajero) && (
                <>
                  <button onClick={() => navegar('pos')} className={claseBotonNav(vistaActual === 'pos')}>
                    <span>🛒 POS Venta</span>
                  </button>
                  <button onClick={() => navegar('ventas')} className={claseBotonNav(vistaActual === 'ventas')}>
                    <span>🧾 Ventas</span>
                  </button>
                  <button onClick={() => navegar('despachos')} className={claseBotonNav(vistaActual === 'despachos')}>
                    <span>🚚 Despachos</span>
                  </button>
                </>
              )}
              {esCajero && (
                <button onClick={() => navegar('clientes')} className={claseBotonNav(vistaActual === 'clientes')}>
                  <span>👥 Clientes Club</span>
                </button>
              )}
              {(esAdmin || esAlmacenero) && itemsAlmacen.map((it) => (
                <button key={it.id} onClick={() => navegar(it.id)} className={claseBotonNav(vistaActual === it.id)}>
                  <span>{it.label}</span>
                </button>
              ))}
              {esAdmin && itemsGerencia.map((it) => (
                <button key={it.id} onClick={() => navegar(it.id)} className={claseBotonNav(vistaActual === it.id)}>
                  <span>{it.label}</span>
                </button>
              ))}
              {usuario && (
                <button onClick={() => navegar('chat')} className={claseBotonNav(vistaActual === 'chat')}>
                  <span>💬 Chat {chatNoLeidos > 0 ? `(${chatNoLeidos})` : ''}</span>
                </button>
              )}
              {usuario && !esAdmin && (
                <button onClick={() => navegar('sesiones')} className={claseBotonNav(vistaActual === 'sesiones')}>
                  <span>📱 Dispositivos</span>
                </button>
              )}
              {!esAdmin && (
                <button onClick={() => navegar('reclamaciones')} className={claseBotonNav(vistaActual === 'reclamaciones')}>
                  <span>📖 Reclamos</span>
                </button>
              )}
            </div>

            {/* Preferencias rápidas en móvil (< md) */}
            <div className="md:hidden pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleSonido}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {silenciado ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-rose-400" />}
                  <span>{silenciado ? 'Sonido Off' : 'Sonido On'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sonidoPop();
                    toggleTema();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {esOscuro ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
                  <span>{esOscuro ? 'Modo Claro' : 'Modo Oscuro'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">Tema:</span>
                {ESTILOS_DECORACION.map((est) => (
                  <button
                    key={est.id}
                    type="button"
                    onClick={() => setEstiloId(est.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1.5 shrink-0 border cursor-pointer ${
                      estiloId === est.id
                        ? 'bg-rose-600 text-white border-rose-500'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    <span>{est.emoji}</span>
                    <span>{est.nombre.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};