<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class LibroReclamacionesController {

    // POST /api/reclamaciones/registrar (Público Web y Móvil)
    public static function registrar(): void {
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $tipoDoc    = strtoupper(trim($cuerpo['tipo_documento'] ?? 'DNI'));
        $numDoc     = trim($cuerpo['numero_documento'] ?? '');
        $nombres    = trim($cuerpo['consumidor_nombres'] ?? '');
        $email      = filter_var($cuerpo['consumidor_email'] ?? '', FILTER_VALIDATE_EMAIL);
        $telefono   = trim($cuerpo['consumidor_telefono'] ?? '');
        $direccion  = trim($cuerpo['consumidor_direccion'] ?? '');
        $esMenor    = !empty($cuerpo['es_menor_edad']) ? 1 : 0;
        $apoderado  = trim($cuerpo['apoderado_nombres'] ?? '');
        $tipoBien   = strtoupper(trim($cuerpo['tipo_bien'] ?? 'PRODUCTO'));
        $monto      = (float)($cuerpo['monto_reclamado'] ?? 0.0);
        $descBien   = trim($cuerpo['descripcion_bien'] ?? '');
        $tipoRec    = strtoupper(trim($cuerpo['tipo_reclamo'] ?? 'RECLAMO'));
        $detalle    = trim($cuerpo['detalle_reclamacion'] ?? '');
        $pedido     = trim($cuerpo['pedido_consumidor'] ?? '');

        if (empty($numDoc) || empty($nombres) || !$email || empty($telefono) || empty($detalle) || empty($pedido)) {
            Response::error('Complete todos los campos legales obligatorios del formulario INDECOPI.', 422);
        }

        $db = Database::getConnection();

        $year = date('Y');
        $corrStmt = $db->prepare("SELECT COUNT(id) AS total FROM libro_reclamaciones WHERE codigo_correlativo LIKE :prefijo");
        $corrStmt->execute([':prefijo' => "LR-{$year}-%"]);
        $conteo = (int)($corrStmt->fetch()['total'] ?? 0);
        $codigoCorrelativo = sprintf("LR-%s-%04d", $year, $conteo + 1);

        $query = "INSERT INTO libro_reclamaciones (
                    codigo_correlativo, tipo_documento, numero_documento, consumidor_nombres, 
                    consumidor_email, consumidor_telefono, consumidor_direccion, es_menor_edad, 
                    apoderado_nombres, tipo_bien, monto_reclamado, descripcion_bien, 
                    tipo_reclamo, detalle_reclamacion, pedido_consumidor, estado
                  ) VALUES (
                    :cod, :tdoc, :ndoc, :nom, 
                    :email, :tel, :dir, :menor, 
                    :apod, :tbien, :monto, :dbien, 
                    :trec, :det, :ped, 'REGISTRADO'
                  )";

        $stmt = $db->prepare($query);
        $stmt->execute([
            ':cod'   => $codigoCorrelativo,
            ':tdoc'  => $tipoDoc,
            ':ndoc'  => $numDoc,
            ':nom'   => $nombres,
            ':email' => $email,
            ':tel'   => $telefono,
            ':dir'   => $direccion,
            ':menor' => $esMenor,
            ':apod'  => $apoderado ?: null,
            ':tbien' => $tipoBien,
            ':monto' => $monto,
            ':dbien' => $descBien,
            ':trec'  => $tipoRec,
            ':det'   => $detalle,
            ':ped'   => $pedido
        ]);

        Response::exitoso([
            'codigo_hoja_reclamacion' => $codigoCorrelativo,
            'fecha_registro'          => date('Y-m-d H:i:s'),
            'plazo_legal_respuesta'   => '15 días hábiles conforme a Ley INDECOPI N° 29571'
        ], 'Hoja de reclamación virtual registrada conforme a ley.', 201);
    }

    // GET /api/reclamaciones/listar (Solo Administrador)
    public static function listar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT * FROM libro_reclamaciones ORDER BY id DESC";
        $stmt = $db->query($query);
        $reclamaciones = $stmt->fetchAll();

        Response::exitoso($reclamaciones, 'Bandeja oficial del Libro de Reclamaciones.');
    }

    // GET /api/reclamaciones/consultar?codigo=LR-2026-0001 (Público Móvil y Web)
    public static function consultarPorCodigo(): void {
        $codigo = strtoupper(trim($_GET['codigo'] ?? ''));
        if (empty($codigo)) {
            Response::error('Debe indicar el código de hoja de reclamación.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("SELECT * FROM libro_reclamaciones WHERE codigo_correlativo = :cod LIMIT 1");
        $stmt->execute([':cod' => $codigo]);
        $hoja = $stmt->fetch();

        if (!$hoja) {
            Response::error('No se localizó ningún expediente con el código indicado.', 404);
        }

        Response::exitoso($hoja, 'Expediente recuperado satisfactoriamente.');
    }

    // PUT /api/reclamaciones/responder (Respuesta Legal del Administrador)
    public static function responder(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $reclamacionId = (int)($cuerpo['reclamacion_id'] ?? 0);
        $respuesta = trim($cuerpo['respuesta_empresa'] ?? '');

        if ($reclamacionId <= 0 || empty($respuesta)) {
            Response::error('El identificador del reclamo y la respuesta legal son obligatorios.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE libro_reclamaciones 
                              SET respuesta_empresa = :resp, estado = 'ATENDIDO', fecha_respuesta = NOW() 
                              WHERE id = :id");
        $stmt->execute([':resp' => $respuesta, ':id' => $reclamacionId]);

        Response::exitoso(['reclamacion_id' => $reclamacionId], 'Respuesta formal emitida y registrada conforme a ley.');
    }
}