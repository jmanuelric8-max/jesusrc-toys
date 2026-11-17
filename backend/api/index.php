<?php
// Autoloader PSR-4 compatible con Windows y servidores Linux/cPanel (carpetas en minúsculas)
spl_autoload_register(function ($clase) {
    $directorioBase = __DIR__ . '/../';
    $rutaRelativa = str_replace('\\', '/', $clase);

    $archivoExacto = $directorioBase . $rutaRelativa . '.php';
    if (file_exists($archivoExacto)) {
        require_once $archivoExacto;
        return;
    }

    $partes = explode('/', $rutaRelativa);
    $nombreClase = array_pop($partes);
    $carpetasMinusculas = array_map('strtolower', $partes);
    $archivoLinux = $directorioBase . implode('/', $carpetasMinusculas) . '/' . $nombreClase . '.php';

    if (file_exists($archivoLinux)) {
        require_once $archivoLinux;
    }
});

use Middleware\CorsMiddleware;
use Utils\Response;
use Config\Database;
use Controllers\AuthController;
use Controllers\UsuarioController;
use Controllers\CategoriaController;
use Controllers\JugueteController;
use Controllers\ProveedorController;
use Controllers\CompraController;
use Controllers\KardexController;
use Controllers\ClienteController;
use Controllers\CuponController;
use Controllers\VentaController;
use Controllers\DashboardController;
use Controllers\EmpresaController;
use Controllers\LibroReclamacionesController;
use Controllers\InteraccionController;
use Controllers\ServidorController;

CorsMiddleware::manejar();

$metodo = $_SERVER['REQUEST_METHOD'];
$endpoint = $_GET['endpoint'] ?? '';
$endpointLimpio = trim($endpoint, '/');
$partesRuta = explode('/', $endpointLimpio);

$recurso = $partesRuta[0] ?? '';
$accion  = $partesRuta[1] ?? '';

if ($recurso === '' || $recurso === 'estado') {
    try {
        $db = Database::getConnection();
        $stmt = $db->query("SELECT nombre_comercial, ruc FROM configuracion_empresa LIMIT 1");
        $empresa = $stmt->fetch();

        Response::exitoso([
            'sistema' => 'API RESTful Oficial - ' . ($empresa['nombre_comercial'] ?? 'Jesús RC Toys'),
            'ruc' => $empresa['ruc'] ?? '20608945123',
            'estado_servidor' => 'EN_LINEA',
            'base_datos' => 'CONECTADA_CORRECTAMENTE',
            'version_php' => PHP_VERSION,
            'servidor_hora' => date('Y-m-d H:i:s')
        ], 'El servidor backend opera a plena capacidad comercial.');
    } catch (\Throwable $e) {
        Response::error('Error de diagnóstico: ' . $e->getMessage(), 500);
    }
}

switch ($recurso) {
    // M1: AUTENTICACIÓN
    case 'auth':
        if ($metodo === 'POST' && $accion === 'login') AuthController::login();
        elseif ($metodo === 'POST' && $accion === 'registro-cliente') AuthController::registroCliente();
        elseif ($metodo === 'GET' && $accion === 'perfil') AuthController::perfil();
        elseif ($metodo === 'PUT' && $accion === 'perfil') AuthController::actualizarPerfil();
        elseif ($metodo === 'POST' && $accion === 'foto-perfil') AuthController::subirFotoPerfil();
        elseif ($metodo === 'GET' && $accion === 'sesiones') AuthController::listarSesiones();
        elseif ($metodo === 'POST' && $accion === 'cerrar-sesion') AuthController::cerrarSesion();
        elseif ($metodo === 'POST' && $accion === 'expulsar-sesion') AuthController::expulsarSesion();
        else Response::error("Acción '{$accion}' no permitida en auth.", 405);
        break;

    // M2: USUARIOS
    case 'usuarios':
        if ($metodo === 'GET' && $accion === '') UsuarioController::listar();
        elseif ($metodo === 'GET' && $accion === 'roles') UsuarioController::listarRoles();
        elseif ($metodo === 'POST' && $accion === '') UsuarioController::crear();
        elseif ($metodo === 'PUT' && $accion === 'cambiar-estado') UsuarioController::cambiarEstado();
        else Response::error("Acción '{$accion}' no permitida en usuarios.", 405);
        break;

    // M5: CATEGORÍAS
    case 'categorias':
        if ($metodo === 'GET' && $accion === '') CategoriaController::listar();
        elseif ($metodo === 'POST' && $accion === '') CategoriaController::crear();
        elseif ($metodo === 'PUT' && $accion === 'cambiar-estado') CategoriaController::cambiarEstado();
        else Response::error("Acción '{$accion}' no permitida en categorias.", 405);
        break;

    // M4: JUGUETES
    case 'juguetes':
        if ($metodo === 'GET' && $accion === '') JugueteController::listar();
        elseif ($metodo === 'GET' && $accion === 'detalle') JugueteController::detalle();
        elseif ($metodo === 'GET' && $accion === 'alertas-quiebre') JugueteController::alertasQuiebre();
        elseif ($metodo === 'POST' && $accion === '') JugueteController::crear();
        elseif ($metodo === 'PUT' && $accion === 'actualizar') JugueteController::actualizar();
        elseif ($metodo === 'POST' && $accion === 'subir-imagen') JugueteController::subirImagen();
        elseif ($metodo === 'PUT' && $accion === 'actualizar-imagen') JugueteController::actualizarImagen();
        elseif ($metodo === 'POST' && $accion === 'relacionar') JugueteController::relacionar();
        elseif ($metodo === 'DELETE' && $accion === 'desrelacionar') JugueteController::desrelacionar();
        else Response::error("Acción '{$accion}' no permitida en juguetes.", 405);
        break;

    // M7: PROVEEDORES
    case 'proveedores':
        if ($metodo === 'GET' && $accion === '') ProveedorController::listar();
        elseif ($metodo === 'POST' && $accion === '') ProveedorController::crear();
        else Response::error("Acción '{$accion}' no permitida en proveedores.", 405);
        break;

    // M8: COMPRAS
    case 'compras':
        if ($metodo === 'GET' && $accion === '') CompraController::listar();
        elseif ($metodo === 'GET' && $accion === 'detalle') CompraController::detalle();
        elseif ($metodo === 'POST' && $accion === '') CompraController::registrar();
        else Response::error("Acción '{$accion}' no permitida en compras.", 405);
        break;

    // M6: KARDEX
    case 'kardex':
        if ($metodo === 'GET' && $accion === '') KardexController::consultar();
        elseif ($metodo === 'POST' && $accion === 'ajuste') KardexController::registrarAjuste();
        else Response::error("Acción '{$accion}' no permitida en kardex.", 405);
        break;

    // M9: CLIENTES
    case 'clientes':
        if ($metodo === 'GET' && $accion === '') ClienteController::listar();
        elseif ($metodo === 'GET' && $accion === 'buscar-documento') ClienteController::buscarPorDocumento();
        elseif ($metodo === 'PUT' && $accion === 'ajustar-puntos') ClienteController::ajustarPuntos();
        else Response::error("Acción '{$accion}' no permitida en clientes.", 405);
        break;

    // M14: CUPONES
    case 'cupones':
        if ($metodo === 'GET' && $accion === '') CuponController::listar();
        elseif ($metodo === 'GET' && $accion === 'disponibles') CuponController::disponibles();
        elseif ($metodo === 'POST' && $accion === '') CuponController::crear();
        elseif ($metodo === 'PUT' && $accion === 'cambiar-estado') CuponController::cambiarEstado();
        elseif ($metodo === 'POST' && $accion === 'validar') CuponController::validar();
        else Response::error("Acción '{$accion}' no permitida en cupones.", 405);
        break;

    // M10, M11, M13: VENTAS
    case 'ventas':
        if ($metodo === 'GET' && $accion === '') VentaController::listarVentas();
        elseif ($metodo === 'POST' && $accion === 'anular') VentaController::anularVenta();
        elseif ($metodo === 'GET' && $accion === 'calcular-flete') VentaController::calcularFlete();
        elseif ($metodo === 'GET' && $accion === 'despachos') VentaController::listarDespachos();
        elseif ($metodo === 'GET' && $accion === 'mis-pedidos') VentaController::pedidosCliente();
        elseif ($metodo === 'PUT' && $accion === 'cambiar-estado-despacho') VentaController::cambiarEstadoDespacho();
        elseif ($metodo === 'POST' && $accion === 'crear') VentaController::crear();
        elseif ($metodo === 'POST' && $accion === 'subir-voucher') VentaController::subirVoucher();
        elseif ($metodo === 'PUT' && $accion === 'conciliar-voucher') VentaController::conciliarVoucher();
        else Response::error("Acción '{$accion}' no permitida en ventas.", 405);
        break;

    // M3 & M15: DASHBOARD
    case 'dashboard':
        if ($metodo === 'GET' && $accion === 'kpis') DashboardController::kpis();
        elseif ($metodo === 'GET' && $accion === 'reporte-ventas') DashboardController::reporteVentas();
        else Response::error("Acción '{$accion}' no permitida en dashboard.", 405);
        break;

    // M16: EMPRESA
    case 'empresa':
        if ($metodo === 'GET' && $accion === 'configuracion') EmpresaController::obtener();
        elseif ($metodo === 'PUT' && $accion === 'configuracion') EmpresaController::actualizar();
        else Response::error("Acción '{$accion}' no permitida en empresa.", 405);
        break;

    // M18: LIBRO DE RECLAMACIONES
    case 'reclamaciones':
        if ($metodo === 'POST' && $accion === 'registrar') LibroReclamacionesController::registrar();
        elseif ($metodo === 'GET' && $accion === 'listar') LibroReclamacionesController::listar();
        elseif ($metodo === 'GET' && $accion === 'consultar') LibroReclamacionesController::consultarPorCodigo();
        elseif ($metodo === 'PUT' && $accion === 'responder') LibroReclamacionesController::responder();
        else Response::error("Acción '{$accion}' no permitida en reclamaciones.", 405);
        break;

    // M12: BOLSA
    case 'bolsa':
        if ($metodo === 'GET') InteraccionController::obtenerBolsa();
        elseif ($metodo === 'POST' && $accion === 'sincronizar') InteraccionController::agregarBolsa();
        else Response::error("Acción no permitida en bolsa.", 405);
        break;

    // M17: LISTA DE DESEOS
    case 'deseos':
        if ($metodo === 'GET' && $accion === '') InteraccionController::obtenerDeseos();
        elseif ($metodo === 'POST' && $accion === 'toggle') InteraccionController::toggleDeseo();
        elseif ($metodo === 'GET' && $accion === 'demanda') InteraccionController::reporteDemandaPredictiva();
        else Response::error("Acción no permitida en deseos.", 405);
        break;

    // M19: RESEÑAS
    case 'resenas':
        if ($metodo === 'GET' && $accion === 'moderacion') InteraccionController::listarTodasResenas();
        elseif ($metodo === 'PUT' && $accion === 'moderar') InteraccionController::moderarResena();
        elseif ($metodo === 'DELETE' && $accion === 'eliminar') InteraccionController::eliminarResena();
        elseif ($metodo === 'GET' && $accion === '') InteraccionController::listarResenas();
        elseif ($metodo === 'POST' && $accion === '') InteraccionController::crearResena();
        else Response::error("Acción no permitida en resenas.", 405);
        break;

    // M20: CHAT 1 A 1
    case 'chat':
        if ($metodo === 'GET' && $accion === 'conversaciones') InteraccionController::listarConversaciones();
        elseif ($metodo === 'GET' && $accion === 'contactos') InteraccionController::listarContactos();
        elseif ($metodo === 'GET' && $accion === 'no-leidos') InteraccionController::contarNoLeidos();
        elseif ($metodo === 'POST' && $accion === 'iniciar') InteraccionController::iniciarConversacion();
        elseif ($metodo === 'GET' && $accion === 'mensajes') InteraccionController::obtenerMensajes();
        elseif ($metodo === 'POST' && $accion === 'enviar') InteraccionController::enviarMensaje();
        else Response::error("Acción no permitida en chat.", 405);
        break;

    // SERVIDORES
    case 'servidor':
        if ($metodo === 'GET' && $accion === 'metricas') ServidorController::metricas();
        elseif ($metodo === 'GET' && $accion === 'logs') ServidorController::logs();
        elseif ($metodo === 'POST' && $accion === 'backup') ServidorController::ejecutarBackup();
        elseif ($metodo === 'GET' && $accion === 'backups') ServidorController::listarBackups();
        elseif ($metodo === 'GET' && $accion === 'descargar') ServidorController::descargarBackup();
        else Response::error("Acción '{$accion}' no permitida en servidor.", 405);
        break;

    default:
        Response::error("El recurso solicitado '/{$recurso}' no fue encontrado en este servidor.", 404);
        break;
}