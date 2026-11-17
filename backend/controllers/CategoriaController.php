<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class CategoriaController {

    // GET /api/categorias (Listado con conteo de productos)
    public static function listar(): void {
        $db = Database::getConnection();
        $query = "SELECT c.id, c.nombre, c.slug, c.descripcion, c.activo, c.created_at,
                         (SELECT COUNT(*) FROM juguetes j WHERE j.categoria_id = c.id AND j.activo = 1) AS total_juguetes
                  FROM categorias c
                  ORDER BY c.nombre ASC";

        $stmt = $db->query($query);
        $categorias = $stmt->fetchAll();

        Response::exitoso($categorias, 'Listado oficial de categorías comerciales.');
    }

    // POST /api/categorias (Crear nueva categoría)
    public static function crear(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $nombre = trim($cuerpo['nombre'] ?? '');
        $descripcion = trim($cuerpo['descripcion'] ?? '');

        if (empty($nombre)) {
            Response::error('El nombre de la categoría es obligatorio.', 422);
        }

        // Generar slug URL amigable
        $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $nombre), '-'));

        $db = Database::getConnection();
        
        $check = $db->prepare("SELECT id FROM categorias WHERE slug = :slug LIMIT 1");
        $check->execute([':slug' => $slug]);
        if ($check->fetch()) {
            Response::error('Ya existe una categoría con ese nombre o slug.', 409);
        }

        $query = "INSERT INTO categorias (nombre, slug, descripcion, activo) VALUES (:nombre, :slug, :descripcion, 1)";
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':nombre'      => $nombre,
            ':slug'        => $slug,
            ':descripcion' => $descripcion
        ]);

        Response::exitoso([
            'id' => (int)$db->lastInsertId(),
            'nombre' => $nombre,
            'slug' => $slug
        ], 'Categoría comercial creada con éxito.', 201);
    }

    // PUT /api/categorias/cambiar-estado
    public static function cambiarEstado(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $categoriaId = (int)($cuerpo['categoria_id'] ?? 0);
        $nuevoEstado = isset($cuerpo['activo']) ? (int)$cuerpo['activo'] : null;

        if ($categoriaId <= 0 || !in_array($nuevoEstado, [0, 1], true)) {
            Response::error('Parámetros de categoría no válidos.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE categorias SET activo = :act WHERE id = :id");
        $stmt->execute([':act' => $nuevoEstado, ':id' => $categoriaId]);

        Response::exitoso(['categoria_id' => $categoriaId, 'activo' => $nuevoEstado], 'Estado de la categoría actualizado.');
    }
}