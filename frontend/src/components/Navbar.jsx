import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../services/api';
import { 
  Store, ShoppingCart, ShoppingBag, Truck, Receipt,
  ClipboardList, PackagePlus, Building2, Barcode,
  FolderTree, UserCheck, LayoutDashboard, ShieldCheck, 
  Settings, Users, Heart, Server, Tag, MessageSquare, 
  BookOpen, User, LogOut, Bell, AlertTriangle, FileText,
  Sun, Moon, Package, Award, MonitorSmartphone
} from 'lucide-react';

export const Navbar = ({ vistaActual, setVistaActual }) => {
  const { usuario, cerrarSesion } = useAuth();
  const { esOscuro, toggleTema } = useTheme();
  const { totalItems, setBolsaAbierta } = useCart();
  const [empresa, setEmpresa] = useState({ nombre_comercial: 'Jesús RC Toys' });
  const [notificacionesAbierto, setNotificacionesAbierto] = useState(false);
  const [alertas, setAlertas] = useState({ quiebres: 0, despachosPendientes: 0, reclamaciones: 0 });
  const [chatNoLeidos, setChatNoLeidos] = useState(0);

  useEffect(() => {
    apiFetch('/empresa/configuracion')
      .then(res => {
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
      cargarChatNoLeidos();
      if (['ADMINISTRADOR', 'CAJERO', 'ALMACENERO'].includes(usuario.rol_nombre)) {
        cargarAlertas();
      }
    };

    cargarContadores();
    const intervalo = setInterval(cargarContadores, 5000);
    return () => clearInterval(intervalo);
  }, [usuario, vistaActual]);

  const cargarChatNoLeidos = async () => {
    try {
      const res = await apiFetch('/chat/no-leidos');
      if (res.exito && res.datos) {
        setChatNoLeidos(Number(res.datos.total_no_leidos || 0));
      }
    } catch (e) {}
  };

  const cargarAlertas = async () => {
    try {
      const [resQuiebres, resDespachos] = await Promise.all([
        apiFetch('/juguetes/alertas-quiebre').catch(() => ({ datos: [] })),
        apiFetch('/ventas/despachos').catch(() => ({ datos: [] }))
      ]);

      const totalQuiebres = resQuiebres.datos?.length || 0;
      const pendientesDespacho = resDespachos.datos?.filter(d => d.estado_envio === 'POR_DESPACHAR').length || 0;

      setAlertas({
        quiebres: totalQuiebres,
        despachosPendientes: pendientesDespacho,
        reclamaciones: 1
      });
    } catch (e) {}
  };

  const totalNotificaciones = alertas.quiebres + alertas.despachosPendientes;

  const inicialesNav = usuario
    ? `${usuario.nombres?.trim()?.charAt(0) || ''}${usuario.apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U'
    : 'U';
  const tieneFotoUsuario = usuario?.foto_perfil && usuario.foto_perfil.startsWith('http') && !usuario.foto_perfil.includes('unsplash');

  const handleCerrarSesion = async () => {
    await cerrarSesion();
    setVistaActual('catalogo');
  };

  return (
    <header className="bg-slate-950 text-white sticky top-0 z-50 shadow-xl border-b border-slate-800">
      <div className="max-w-[1650px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          <div 
            className="flex items-center space-x-3 cursor-pointer shrink-0"
            onClick={() => setVistaActual('catalogo')}
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center font-black text-xl tracking-wider shadow-lg shadow-rose-600/30 border border-rose-400/30">
              RC
            </div>
            <div>
              <span className="font-black text-lg tracking-tight text-white block leading-none">
                {empresa.nombre_comercial}
              </span>
              <span className="text-[10px] text-rose-400 font-bold uppercase tracking-widest mt-1 block">
                Juguetería Comercial Oficial
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto py-2">
            
            <button
              onClick={() => setVistaActual('catalogo')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                vistaActual === 'catalogo'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Catálogo</span>
            </button>

            {usuario && usuario.rol_nombre === 'CLIENTE' && (
              <>
                <button
                  onClick={() => setVistaActual('deseos')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'deseos'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Heart className="w-4 h-4 text-rose-400" />
                  <span>Favoritos</span>
                </button>

                <button
                  onClick={() => setVistaActual('club')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'club'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Mi Club</span>
                </button>
              </>
            )}

            {usuario && (
              <button
                onClick={() => setVistaActual('mis-pedidos')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  vistaActual === 'mis-pedidos'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                }`}
              >
                <Package className="w-4 h-4 text-rose-400" />
                <span>Mis Pedidos</span>
              </button>
            )}

            {usuario && ['ADMINISTRADOR', 'CAJERO'].includes(usuario.rol_nombre) && (
              <>
                <button
                  onClick={() => setVistaActual('pos')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'pos'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>POS Venta</span>
                </button>

                <button
                  onClick={() => setVistaActual('ventas')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'ventas'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                  <span>Ventas</span>
                </button>

                <button
                  onClick={() => setVistaActual('clientes')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'clientes'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Clientes Club</span>
                </button>

                <button
                  onClick={() => setVistaActual('despachos')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'despachos'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  <span>Despachos</span>
                </button>
              </>
            )}

            {usuario && ['ADMINISTRADOR', 'ALMACENERO'].includes(usuario.rol_nombre) && (
              <>
                <button
                  onClick={() => setVistaActual('kardex')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'kardex'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>Kardex</span>
                </button>

                <button
                  onClick={() => setVistaActual('compras')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'compras'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>Abastecer</span>
                </button>

                <button
                  onClick={() => setVistaActual('categorias')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'categorias'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <FolderTree className="w-4 h-4" />
                  <span>Categorías</span>
                </button>

                <button
                  onClick={() => setVistaActual('etiquetas')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'etiquetas'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Barcode className="w-4 h-4" />
                  <span>Etiquetas</span>
                </button>

                <button
                  onClick={() => setVistaActual('proveedores')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'proveedores'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Proveedores</span>
                </button>
              </>
            )}

            {usuario && usuario.rol_nombre === 'ADMINISTRADOR' && (
              <>
                <button
                  onClick={() => setVistaActual('dashboard')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'dashboard'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard KPIs</span>
                </button>

                <button
                  onClick={() => setVistaActual('cupones')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'cupones'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Tag className="w-4 h-4" />
                  <span>Cupones</span>
                </button>

                <button
                  onClick={() => setVistaActual('moderacion')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'moderacion'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Moderación</span>
                </button>

                <button
                  onClick={() => setVistaActual('usuarios')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'usuarios'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Usuarios</span>
                </button>

                <button
                  onClick={() => setVistaActual('deseos')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'deseos'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>Deseos</span>
                </button>

                <button
                  onClick={() => setVistaActual('servidor')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'servidor'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Server className="w-4 h-4" />
                  <span>Servidor</span>
                </button>

                <button
                  onClick={() => setVistaActual('sesiones')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'sesiones'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Seguridad</span>
                </button>

                <button
                  onClick={() => setVistaActual('configuracion')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    vistaActual === 'configuracion'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Configuración</span>
                </button>
              </>
            )}

            {usuario && (
              <button
                onClick={() => setVistaActual('chat')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition relative cursor-pointer ${
                  vistaActual === 'chat'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat</span>
                {chatNoLeidos > 0 && (
                  <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none">
                    {chatNoLeidos > 99 ? '99+' : chatNoLeidos}
                  </span>
                )}
              </button>
            )}

            {usuario && usuario.rol_nombre !== 'ADMINISTRADOR' && (
              <button
                onClick={() => setVistaActual('sesiones')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  vistaActual === 'sesiones'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
                }`}
              >
                <MonitorSmartphone className="w-4 h-4" />
                <span>Dispositivos</span>
              </button>
            )}

            <button
              onClick={() => setVistaActual('reclamaciones')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                vistaActual === 'reclamaciones'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Reclamaciones</span>
            </button>
          </nav>

          <div className="flex items-center space-x-2.5 shrink-0">
            <button
              onClick={() => setBolsaAbierta(true)}
              className="p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white transition border border-slate-800 relative cursor-pointer"
              title="Abrir Mi Bolsa de Compras"
            >
              <ShoppingBag className="w-4 h-4 text-rose-400" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border-2 border-slate-950 animate-in zoom-in">
                  {totalItems > 99 ? '99+' : totalItems}
                </span>
              )}
            </button>

            <button
              onClick={toggleTema}
              className="p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-amber-300 transition border border-slate-800 cursor-pointer"
              title={esOscuro ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
            >
              {esOscuro ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>

            {usuario && ['ADMINISTRADOR', 'CAJERO', 'ALMACENERO'].includes(usuario.rol_nombre) && (
              <div className="relative">
                <button
                  onClick={() => setNotificacionesAbierto(!notificacionesAbierto)}
                  className="p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition border border-slate-800 relative cursor-pointer"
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
                  <div className="absolute right-0 mt-3 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 p-4 text-slate-900 z-50 animate-in fade-in zoom-in-95">
                    <div className="flex items-center justify-between border-b pb-2 mb-3">
                      <span className="font-extrabold text-xs text-slate-900">Centro de Alertas en Vivo</span>
                      <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                        {totalNotificaciones} activas
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {alertas.quiebres > 0 && (
                        <div 
                          onClick={() => { setVistaActual('kardex'); setNotificacionesAbierto(false); }}
                          className="p-2.5 bg-amber-50 hover:bg-amber-100/70 rounded-xl cursor-pointer transition border border-amber-200 flex items-start space-x-2.5"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-slate-900">Alerta de Quiebre de Stock</div>
                            <div className="text-[11px] text-slate-500">{alertas.quiebres} productos con stock crítico en almacén.</div>
                          </div>
                        </div>
                      )}

                      {alertas.despachosPendientes > 0 && (
                        <div 
                          onClick={() => { setVistaActual('despachos'); setNotificacionesAbierto(false); }}
                          className="p-2.5 bg-blue-50 hover:bg-blue-100/70 rounded-xl cursor-pointer transition border border-blue-200 flex items-start space-x-2.5"
                        >
                          <Truck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-slate-900">Despachos por Entregar</div>
                            <div className="text-[11px] text-slate-500">{alertas.despachosPendientes} pedidos en espera de salida por courier.</div>
                          </div>
                        </div>
                      )}

                      <div 
                        onClick={() => { setVistaActual('reclamaciones'); setNotificacionesAbierto(false); }}
                        className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl cursor-pointer transition border border-slate-200 flex items-start space-x-2.5"
                      >
                        <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-slate-900">Libro de Reclamaciones</div>
                          <div className="text-[11px] text-slate-500">Bandeja INDECOPI conforme a Ley 29571.</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {usuario ? (
              <div className="flex items-center space-x-3 bg-slate-900/90 border border-slate-800 p-1.5 pr-3 rounded-2xl">
                <div 
                  onClick={() => setVistaActual('perfil')}
                  className="w-8 h-8 rounded-xl flex items-center justify-center border border-rose-500 cursor-pointer hover:scale-105 transition bg-gradient-to-br from-rose-600 to-rose-700 overflow-hidden shrink-0"
                  title="Ver y Editar Mi Perfil"
                >
                  {tieneFotoUsuario ? (
                    <img src={usuario.foto_perfil} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-black text-white">{inicialesNav}</span>
                  )}
                </div>

                <div 
                  onClick={() => setVistaActual('perfil')}
                  className="text-left hidden xl:block cursor-pointer"
                  title="Editar Mi Cuenta"
                >
                  <div className="text-[10px] font-bold text-rose-400 leading-none">{usuario.rol_nombre}</div>
                  <div className="text-xs font-extrabold text-white leading-tight mt-0.5 hover:text-rose-300 transition">
                    {usuario.nombres} {usuario.apellidos ? usuario.apellidos.split(' ')[0] : ''}
                  </div>
                </div>

                <button
                  onClick={handleCerrarSesion}
                  title="Cerrar Sesión Segura"
                  className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-600 text-slate-400 hover:text-white transition border border-slate-700/60 ml-1 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setVistaActual('login')}
                className="flex items-center space-x-2 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-lg shadow-rose-600/30 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>Ingresar</span>
              </button>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};