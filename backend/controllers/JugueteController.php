<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class JugueteController {

    // GET /api/juguetes
    public static function listar(): void {
        $db = Database::getConnection();

        $categoriaId = isset($_GET['categoria']) ? (int)$_GET['categoria'] : null;
        $marca = isset($_GET['marca']) ? trim($_GET['marca']) : null;
        $buscar = isset($_GET['buscar']) ? trim($_GET['buscar']) : null;
        $destacados = isset($_GET['destacados']) ? (int)$_GET['destacados'] : null;

        $condiciones = ["j.activo = 1"];
        $parametros = [];

        if ($categoriaId && $categoriaId > 0) {
            $condiciones[] = "j.categoria_id = :cat_id";
            $parametros[':cat_id'] = $categoriaId;
        }

        if ($marca && !empty($marca)) {
            $condiciones[] = "j.marca = :marca";
            $parametros[':marca'] = $marca;
        }

        if ($destacados !== null) {
            $condiciones[] = "j.es_destacado = :destacado";
            $parametros[':destacado'] = $destacados;
        }

        if ($buscar && !empty($buscar)) {
            $condiciones[] = "(j.nombre LIKE :buscar OR j.marca LIKE :buscar OR j.codigo_barras LIKE :buscar OR j.codigo_sku LIKE :buscar)";
            $parametros[':buscar'] = "%{$buscar}%";
        }

        $whereClause = implode(" AND ", $condiciones);

        $query = "SELECT j.id, j.categoria_id, c.nombre AS categoria_nombre, j.codigo_sku, 
                         j.codigo_barras, j.nombre, j.slug, j.descripcion, j.marca, 
                         j.edad_recomendada, j.precio_compra, j.precio_venta, j.precio_oferta, 
                         j.stock_actual, j.stock_minimo, j.imagen_portada, j.es_destacado,
                         (j.stock_actual <= j.stock_minimo) AS quiebre_stock,
                         COALESCE((SELECT AVG(calificacion) FROM resenas_productos r WHERE r.juguete_id = j.id AND r.estado_aprobacion = 'APROBADO'), 5.0) AS calificacion_promedio
                  FROM juguetes j
                  INNER JOIN categorias c ON j.categoria_id = c.id
                  WHERE {$whereClause}
                  ORDER BY j.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute($parametros);
        $juguetes = $stmt->fetchAll();

        Response::exitoso($juguetes, 'Catálogo de juguetes obtenido correctamente.');
    }

    // GET /api/juguetes/detalle?id=1
    public static function detalle(): void {
        $id = (int)($_GET['id'] ?? 0);
        $slug = trim($_GET['slug'] ?? '');

        if ($id <= 0 && empty($slug)) {
            Response::error('Debe suministrar un ID o Slug de producto válido.', 422);
        }

        $db = Database::getConnection();

        $query = "SELECT j.*, c.nombre AS categoria_nombre,
                         (j.stock_actual <= j.stock_minimo) AS quiebre_stock
                  FROM juguetes j
                  INNER JOIN categorias c ON j.categoria_id = c.id
                  WHERE " . ($id > 0 ? "j.id = :param" : "j.slug = :param") . " AND j.activo = 1
                  LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':param' => $id > 0 ? $id : $slug]);
        $juguete = $stmt->fetch();

        if (!$juguete) {
            Response::error('El producto seleccionado no se encuentra en el catálogo.', 404);
        }

        $relQuery = "SELECT j.id, j.nombre, j.slug, j.marca, j.precio_venta, j.precio_oferta, j.imagen_portada, j.stock_actual
                     FROM juguetes_relacionados jr
                     INNER JOIN juguetes j ON jr.juguete_sugerido_id = j.id
                     WHERE jr.juguete_base_id = :jid AND j.activo = 1 AND j.stock_actual > 0";
        $relStmt = $db->prepare($relQuery);
        $relStmt->execute([':jid' => $juguete['id']]);
        $juguete['venta_cruzada'] = $relStmt->fetchAll();

        Response::exitoso($juguete, 'Ficha técnica del producto cargada.');
    }

    // GET /api/juguetes/alertas-quiebre
    public static function alertasQuiebre(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT j.id, j.codigo_sku, j.codigo_barras, j.nombre, j.marca, 
                         j.stock_actual, j.stock_minimo, c.nombre AS categoria_nombre,
                         (j.stock_minimo - j.stock_actual) AS unidades_deficitarias
                  FROM juguetes j
                  INNER JOIN categorias c ON j.categoria_id = c.id
                  WHERE j.stock_actual <= j.stock_minimo AND j.activo = 1
                  ORDER BY j.stock_actual ASC";

        $stmt = $db->query($query);
        $alertas = $stmt->fetchAll();

        Response::exitoso($alertas, 'Alertas críticas de reposición y quiebre de stock.');
    }

    // POST /api/juguetes
    public static function crear(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $categoriaId = (int)($cuerpo['categoria_id'] ?? 0);
        $codigoSku = trim($cuerpo['codigo_sku'] ?? '');
        $codigoBarras = trim($cuerpo['codigo_barras'] ?? '');
        $nombre = trim($cuerpo['nombre'] ?? '');
        $marca = trim($cuerpo['marca'] ?? '');
        $precioCompra = (float)($cuerpo['precio_compra'] ?? 0);
        $precioVenta = (float)($cuerpo['precio_venta'] ?? 0);
        $stockInicial = (int)($cuerpo['stock_inicial'] ?? 0);
        $stockMinimo = (int)($cuerpo['stock_minimo'] ?? 5);
        $imagenPortada = trim($cuerpo['imagen_portada'] ?? '');
        $edadRecomendada = trim($cuerpo['edad_recomendada'] ?? '4+ años');
        $descripcion = trim($cuerpo['descripcion'] ?? '');

        if ($categoriaId <= 0 || empty($codigoSku) || empty($codigoBarras) || empty($nombre) || $precioVenta <= 0 || empty($imagenPortada)) {
            Response::error('Complete todos los campos obligatorios del producto, incluida la imagen.', 422);
        }

        $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $nombre), '-')) . '-' . substr(md5(uniqid()), 0, 4);

        $db = Database::getConnection();

        try {
            $db->beginTransaction();

            $query = "INSERT INTO juguetes (
                        categoria_id, codigo_sku, codigo_barras, nombre, slug, 
                        descripcion, marca, edad_recomendada, precio_compra, precio_venta, 
                        stock_actual, stock_minimo, imagen_portada, es_destacado, activo
                      ) VALUES (
                        :cat_id, :sku, :barras, :nombre, :slug, 
                        :desc, :marca, :edad, :p_compra, :p_venta, 
                        :stock, :stock_min, :imagen, 0, 1
                      )";

            $stmt = $db->prepare($query);
            $stmt->execute([
                ':cat_id'    => $categoriaId,
                ':sku'       => $codigoSku,
                ':barras'    => $codigoBarras,
                ':nombre'    => $nombre,
                ':slug'      => $slug,
                ':desc'      => $descripcion,
                ':marca'     => $marca,
                ':edad'      => $edadRecomendada,
                ':p_compra'  => $precioCompra,
                ':p_venta'   => $precioVenta,
                ':stock'     => $stockInicial,
                ':stock_min' => $stockMinimo,
                ':imagen'    => $imagenPortada
            ]);

            $nuevoJugueteId = (int)$db->lastInsertId();

            if ($stockInicial > 0) {
                $kardex = "INSERT INTO kardex_movimientos (
                             juguete_id, usuario_id, tipo_movimiento, stock_anterior, 
                             cantidad, stock_actual, costo_unitario, glosa_referencia
                           ) VALUES (
                             :jid, :uid, 'AJUSTE_POSITIVO', 0, 
                             :cant, :stock_act, :costo, 'Inventario inicial por registro de producto'
                           )";
                $kStmt = $db->prepare($kardex);
                $kStmt->execute([
                    ':jid'       => $nuevoJugueteId,
                    ':uid'       => $usuario['usuario_id'],
                    ':cant'      => $stockInicial,
                    ':stock_act' => $stockInicial,
                    ':costo'     => $precioCompra
                ]);
            }

            $db->commit();

            Response::exitoso([
                'id' => $nuevoJugueteId,
                'codigo_sku' => $codigoSku,
                'nombre' => $nombre,
                'stock' => $stockInicial
            ], 'Juguete incorporado al catálogo y auditado en Kardex.', 201);

        } catch (\Throwable $e) {
            $db->rollBack();
            Response::error('Error transaccional al registrar el juguete: ' . $e->getMessage(), 500);
        }
    }

    // PUT /api/juguetes/actualizar
    public static function actualizar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $jugueteId = (int)($cuerpo['id'] ?? 0);
        $categoriaId = (int)($cuerpo['categoria_id'] ?? 0);
        $nombre = trim($cuerpo['nombre'] ?? '');
        $marca = trim($cuerpo['marca'] ?? '');
        $edadRecomendada = trim($cuerpo['edad_recomendada'] ?? '4+ años');
        $precioCompra = (float)($cuerpo['precio_compra'] ?? 0);
        $precioVenta = (float)($cuerpo['precio_venta'] ?? 0);
        $precioOfertaRaw = $cuerpo['precio_oferta'] ?? null;
        $precioOferta = ($precioOfertaRaw !== null && $precioOfertaRaw !== '' && (float)$precioOfertaRaw > 0)
            ? (float)$precioOfertaRaw
            : null;
        $stockMinimo = max(0, (int)($cuerpo['stock_minimo'] ?? 5));
        $esDestacado = !empty($cuerpo['es_destacado']) ? 1 : 0;
        $descripcion = trim($cuerpo['descripcion'] ?? '');

        if ($jugueteId <= 0 || $categoriaId <= 0 || empty($nombre) || empty($marca) || $precioVenta <= 0) {
            Response::error('Complete los datos obligatorios del juguete (nombre, marca, categoría y precio de venta).', 422);
        }

        if ($precioOferta !== null && $precioOferta >= $precioVenta) {
            Response::error('El precio de oferta debe ser menor que el precio oficial de venta.', 422);
        }

        $db = Database::getConnection();

        $check = $db->prepare("SELECT id FROM juguetes WHERE id = :id LIMIT 1");
        $check->execute([':id' => $jugueteId]);
        if (!$check->fetch()) {
            Response::error('El juguete indicado no existe.', 404);
        }

        $sql = "UPDATE juguetes SET
                    categoria_id = :cat_id,
                    nombre = :nombre,
                    marca = :marca,
                    edad_recomendada = :edad,
                    precio_compra = :p_compra,
                    precio_venta = :p_venta,
                    precio_oferta = :p_oferta,
                    stock_minimo = :stock_min,
                    es_destacado = :destacado,
                    descripcion = :desc
                WHERE id = :id";

        $stmt = $db->prepare($sql);
        $stmt->execute([
            ':cat_id'    => $categoriaId,
            ':nombre'    => $nombre,
            ':marca'     => $marca,
            ':edad'      => $edadRecomendada,
            ':p_compra'  => $precioCompra,
            ':p_venta'   => $precioVenta,
            ':p_oferta'  => $precioOferta,
            ':stock_min' => $stockMinimo,
            ':destacado' => $esDestacado,
            ':desc'      => $descripcion,
            ':id'        => $jugueteId
        ]);

        Response::exitoso(['id' => $jugueteId], "Información comercial de \"{$nombre}\" actualizada con éxito.");
    }

    // POST /api/juguetes/subir-imagen
    public static function subirImagen(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        if (!isset($_FILES['imagen']) || $_FILES['imagen']['error'] !== UPLOAD_ERR_OK) {
            Response::error('No se ha recibido ningún archivo de imagen válido.', 400);
        }

        $archivo = $_FILES['imagen'];
        $tamanoMaximo = 5 * 1024 * 1024;

        if ($archivo['size'] > $tamanoMaximo) {
            Response::error('La imagen excede el límite máximo permitido de 5 MB.', 422);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($archivo['tmp_name']);
        $formatosPermitidos = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp'
        ];

        if (!array_key_exists($mime, $formatosPermitidos)) {
            Response::error('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WEBP.', 422);
        }

        $extension = $formatosPermitidos[$mime];
        $jugueteId = (int)($_POST['juguete_id'] ?? 0);
        $prefijo = $jugueteId > 0 ? "juguete_{$jugueteId}_" : 'juguete_nuevo_';
        $nombreArchivo = $prefijo . time() . '_' . bin2hex(random_bytes(3)) . '.' . $extension;

        $carpetaDestino = dirname(__DIR__) . '/uploads/juguetes/';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0755, true);
        }

        $rutaFisicaFinal = $carpetaDestino . $nombreArchivo;

        if (!move_uploaded_file($archivo['tmp_name'], $rutaFisicaFinal)) {
            Response::error('Ocurrió un error al guardar la imagen del juguete en el servidor.', 500);
        }

        $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $host = $_SERVER['HTTP_HOST'] ?? 'joselewis11238.store';
        $urlImagen = "{$protocolo}://{$host}/backend/uploads/juguetes/{$nombreArchivo}";

        Response::exitoso([
            'imagen_url' => $urlImagen
        ], 'Imagen del juguete subida al servidor con éxito.');
    }

    // PUT /api/juguetes/actualizar-imagen
    public static function actualizarImagen(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $jugueteId = (int)($cuerpo['juguete_id'] ?? 0);
        $imagenPortada = trim($cuerpo['imagen_portada'] ?? '');

        if ($jugueteId <= 0 || empty($imagenPortada)) {
            Response::error('Identificador del juguete y URL de imagen son obligatorios.', 422);
        }

        if (!filter_var($imagenPortada, FILTER_VALIDATE_URL) || !preg_match('#^https?://#i', $imagenPortada)) {
            Response::error('La URL de la imagen debe ser un enlace HTTP o HTTPS válido.', 422);
        }

        $db = Database::getConnection();

        $check = $db->prepare("SELECT id, nombre FROM juguetes WHERE id = :id LIMIT 1");
        $check->execute([':id' => $jugueteId]);
        $juguete = $check->fetch();

        if (!$juguete) {
            Response::error('El juguete indicado no existe en el catálogo.', 404);
        }

        $stmt = $db->prepare("UPDATE juguetes SET imagen_portada = :img WHERE id = :id");
        $stmt->execute([
            ':img' => $imagenPortada,
            ':id'  => $jugueteId
        ]);

        Response::exitoso([
            'juguete_id'     => $jugueteId,
            'imagen_portada' => $imagenPortada
        ], "Imagen de \"{$juguete['nombre']}\" actualizada con éxito.");
    }

    // POST /api/juguetes/relacionar (Vincular producto sugerido para Venta Cruzada)
    public static function relacionar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $baseId = (int)($cuerpo['juguete_base_id'] ?? 0);
        $sugeridoId = (int)($cuerpo['juguete_sugerido_id'] ?? 0);

        if ($baseId <= 0 || $sugeridoId <= 0 || $baseId === $sugeridoId) {
            Response::error('Debe elegir dos juguetes distintos válidos para relacionar.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("INSERT IGNORE INTO juguetes_relacionados (juguete_base_id, juguete_sugerido_id) VALUES (:base, :sug)");
        $stmt->execute([':base' => $baseId, ':sug' => $sugeridoId]);

        Response::exitoso(['juguete_base_id' => $baseId, 'juguete_sugerido_id' => $sugeridoId], 'Producto vinculado para venta cruzada.', 201);
    }

    // DELETE /api/juguetes/desrelacionar
    public static function desrelacionar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $baseId = (int)($cuerpo['juguete_base_id'] ?? 0);
        $sugeridoId = (int)($cuerpo['juguete_sugerido_id'] ?? 0);

        if ($baseId <= 0 || $sugeridoId <= 0) {
            Response::error('Identificadores requeridos.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("DELETE FROM juguetes_relacionados WHERE juguete_base_id = :base AND juguete_sugerido_id = :sug");
        $stmt->execute([':base' => $baseId, ':sug' => $sugeridoId]);

        Response::exitoso(null, 'Vínculo de venta cruzada removido.');
    }
}