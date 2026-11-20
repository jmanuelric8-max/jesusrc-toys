import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider, useCart } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { BolsaDrawerWeb } from './components/BolsaDrawerWeb';
import { ModalSpotlight } from './components/ModalSpotlight';
import { ModalDetalleJuguete } from './components/ModalDetalleJuguete';
import { CatalogoView } from './views/CatalogoView';
import { MisPedidosView } from './views/MisPedidosView';
import { LoginModal } from './views/LoginModal';
import { SesionesView } from './views/SesionesView';
import { PosView } from './views/PosView';
import { DashboardView } from './views/DashboardView';
import { ReclamacionesView } from './views/ReclamacionesView';
import { ChatView } from './views/ChatView';
import { DespachosView } from './views/DespachosView';
import { KardexView } from './views/KardexView';
import { ComprasView } from './views/ComprasView';
import { CategoriasView } from './views/CategoriasView';
import { ClientesView } from './views/ClientesView';
import { ConfiguracionView } from './views/ConfiguracionView';
import { UsuariosView } from './views/UsuariosView';
import { ProveedoresView } from './views/ProveedoresView';
import { DeseosView } from './views/DeseosView';
import { ServidorView } from './views/ServidorView';
import { CuponesView } from './views/CuponesView';
import { MiPerfilView } from './views/MiPerfilView';
import { MiClubView } from './views/MiClubView';
import { VentasHistorialView } from './views/VentasHistorialView';
import { EtiquetasView } from './views/EtiquetasView';
import { ResenasModeracionView } from './views/ResenasModeracionView';

function AppContent({ vistaActual, setVistaActual, loginModalAbierto, setLoginModalAbierto }) {
  const { usuario } = useAuth();
  const { bolsaAbierta } = useCart();

  const [spotlightAbierto, setSpotlightAbierto] = useState(false);
  const [jugueteSpotlightId, setJugueteSpotlightId] = useState(null);

  useEffect(() => {
    const manejarTecla = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightAbierto((prev) => !prev);
      }
    };
    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, []);

  useEffect(() => {
    const vistasPrivadas = [
      'pos', 'ventas', 'clientes', 'despachos', 'kardex', 'compras',
      'categorias', 'etiquetas', 'proveedores', 'dashboard', 'usuarios',
      'cupones', 'moderacion', 'configuracion', 'servidor', 'sesiones',
      'perfil', 'mis-pedidos', 'deseos', 'chat', 'club'
    ];

    if (!usuario && vistasPrivadas.includes(vistaActual)) {
      setVistaActual('catalogo');
    }
  }, [usuario, vistaActual, setVistaActual]);

  return (
    <div className="min-h-screen flex flex-col justify-between overflow-x-hidden transition-colors duration-200">
      <div>
        <Navbar
          vistaActual={vistaActual}
          onAbrirSpotlight={() => setSpotlightAbierto(true)}
          setVistaActual={(vista) => {
            if (vista === 'login') {
              setLoginModalAbierto(true);
            } else {
              setVistaActual(vista);
            }
          }}
        />

        <main className="max-w-[1650px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
          {vistaActual === 'catalogo' && <CatalogoView setVistaActual={setVistaActual} />}
          {vistaActual === 'mis-pedidos' && usuario && <MisPedidosView setVistaActual={setVistaActual} />}
          {vistaActual === 'club' && usuario && <MiClubView setVistaActual={setVistaActual} />}
          {vistaActual === 'sesiones' && usuario && <SesionesView />}
          {vistaActual === 'pos' && usuario && <PosView />}
          {vistaActual === 'ventas' && usuario && <VentasHistorialView />}
          {vistaActual === 'clientes' && usuario && <ClientesView />}
          {vistaActual === 'despachos' && usuario && <DespachosView />}
          {vistaActual === 'kardex' && usuario && <KardexView />}
          {vistaActual === 'compras' && usuario && <ComprasView />}
          {vistaActual === 'categorias' && usuario && <CategoriasView />}
          {vistaActual === 'etiquetas' && usuario && <EtiquetasView />}
          {vistaActual === 'proveedores' && usuario && <ProveedoresView />}
          {vistaActual === 'dashboard' && usuario && <DashboardView />}
          {vistaActual === 'usuarios' && usuario && <UsuariosView />}
          {vistaActual === 'cupones' && usuario && <CuponesView />}
          {vistaActual === 'moderacion' && usuario && <ResenasModeracionView />}
          {vistaActual === 'configuracion' && usuario && <ConfiguracionView />}
          {vistaActual === 'deseos' && usuario && <DeseosView />}
          {vistaActual === 'servidor' && usuario && <ServidorView />}
          {vistaActual === 'reclamaciones' && <ReclamacionesView />}
          {vistaActual === 'chat' && usuario && <ChatView />}
          {vistaActual === 'perfil' && usuario && <MiPerfilView />}
        </main>
      </div>

      <BolsaDrawerWeb onRequiereLogin={() => setLoginModalAbierto(true)} />

      <ModalSpotlight
        abierto={spotlightAbierto}
        alCerrar={() => setSpotlightAbierto(false)}
        usuario={usuario}
        setVistaActual={setVistaActual}
        alSeleccionarJuguete={(id) => setJugueteSpotlightId(id)}
      />

      <ModalDetalleJuguete
        abierto={jugueteSpotlightId !== null}
        alCerrar={() => setJugueteSpotlightId(null)}
        jugueteId={jugueteSpotlightId}
        alSeleccionarRelacionado={(nuevoId) => setJugueteSpotlightId(nuevoId)}
        alConsultarEnChat={() => setVistaActual('chat')}
      />

      <LoginModal
        abierto={loginModalAbierto}
        alCerrar={() => setLoginModalAbierto(false)}
        alIniciarExitoso={(usuarioLogueado) => {
          if (bolsaAbierta) return;
          if (usuarioLogueado && ['ADMINISTRADOR', 'CAJERO'].includes(usuarioLogueado.rol_nombre)) {
            setVistaActual('pos');
          } else {
            setVistaActual('catalogo');
          }
        }}
      />

      <Footer setVistaActual={setVistaActual} />
    </div>
  );
}

export default function App() {
  const [vistaActual, setVistaActual] = useState('catalogo');
  const [loginModalAbierto, setLoginModalAbierto] = useState(false);

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <AppContent
              vistaActual={vistaActual}
              setVistaActual={setVistaActual}
              loginModalAbierto={loginModalAbierto}
              setLoginModalAbierto={setLoginModalAbierto}
            />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}