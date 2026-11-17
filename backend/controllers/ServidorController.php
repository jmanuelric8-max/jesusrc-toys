<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class ServidorController {

    // GET /api/servidor/metricas
    public static function metricas(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $dbName = $db->query("SELECT DATABASE()")->fetchColumn() ?: 'joselewis11238_jugueteria';

        // 1. Análisis de Almacenamiento en MySQL (information_schema)
        $queryDb = "SELECT 
                        ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS tamano_mb,
                        SUM(table_rows) AS total_filas,
                        COUNT(table_name) AS total_tablas
                    FROM information_schema.tables 
                    WHERE table_schema = :db_name";
        $stmtDb = $db->prepare($queryDb);
        $stmtDb->execute([':db_name' => $dbName]);
        $statDb = $stmtDb->fetch();

        // 2. Desglose tabla por tabla
        $queryTablas = "SELECT 
                            table_name AS nombre,
                            engine AS motor,
                            table_rows AS filas,
                            ROUND((data_length + index_length) / 1024, 2) AS tamano_kb
                        FROM information_schema.tables 
                        WHERE table_schema = :db_name
                        ORDER BY (data_length + index_length) DESC";
        $stmtTablas = $db->prepare($queryTablas);
        $stmtTablas->execute([':db_name' => $dbName]);
        $tablas = $stmtTablas->fetchAll();

        // 3. Métricas del Entorno PHP y Servidor Web
        $memoriaConsumida = round(memory_get_usage(true) / 1024 / 1024, 2);
        $memoriaPico = round(memory_get_peak_usage(true) / 1024 / 1024, 2);

        Response::exitoso([
            'servidor' => [
                'software'          => $_SERVER['SERVER_SOFTWARE'] ?? 'Apache 2.4 (Linux / cPanel)',
                'sistema_operativo' => PHP_OS,
                'version_php'       => PHP_VERSION,
                'memoria_actual_mb' => $memoriaConsumida,
                'memoria_pico_mb'   => $memoriaPico,
                'limite_memoria'    => ini_get('memory_limit'),
                'max_execution_time'=> ini_get('max_execution_time') . 's',
                'timezone'          => date_default_timezone_get(),
                'hora_servidor'     => date('Y-m-d H:i:s')
            ],
            'base_datos' => [
                'motor'          => 'MySQL 8.0 / MariaDB (InnoDB)',
                'nombre_bd'      => $dbName,
                'tamano_total_mb'=> (float)($statDb['tamano_mb'] ?? 0.5),
                'total_tablas'   => (int)($statDb['total_tablas'] ?? 22),
                'total_filas'    => (int)($statDb['total_filas'] ?? 0),
                'tablas_detalle' => $tablas
            ]
        ], 'Telemetría del servidor y base de datos recuperada con éxito.');
    }

    // GET /api/servidor/logs
    public static function logs(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();

        $query = "SELECT s.id, s.token_acceso, s.tipo_dispositivo, s.nombre_dispositivo, 
                         s.direccion_ip, s.ultimo_acceso, s.creado_el,
                         CONCAT(u.nombres, ' ', u.apellidos) AS usuario_nombre,
                         u.email, r.nombre AS rol_nombre
                  FROM sesiones_activas s
                  INNER JOIN usuarios u ON s.usuario_id = u.id
                  INNER JOIN roles r ON u.rol_id = r.id
                  ORDER BY s.ultimo_acceso DESC
                  LIMIT 25";

        $logs = $db->query($query)->fetchAll();

        Response::exitoso($logs, 'Bitácora de auditoría de accesos al servidor.');
    }

    // POST /api/servidor/backup
    public static function ejecutarBackup(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $dbName = $db->query("SELECT DATABASE()")->fetchColumn() ?: 'joselewis11238_jugueteria';

        $directorio = __DIR__ . '/../../backups';
        if (!is_dir($directorio)) {
            mkdir($directorio, 0755, true);
        }

        $fecha = date('Ymd_His');
        $nombreArchivo = "backup_jugueteria_db_{$fecha}.sql";
        $rutaCompleta = "{$directorio}/{$nombreArchivo}";

        $tablasStmt = $db->query("SHOW TABLES");
        $tablas = $tablasStmt->fetchAll(PDO::FETCH_COLUMN);

        $contenidoSql = "-- ========================================================\n";
        $contenidoSql .= "-- RESPALDO OFICIAL DE BASE DE DATOS: {$dbName}\n";
        $contenidoSql .= "-- EMPRESA: JESÚS RC TOYS S.A.C. - RUC: 20608945123\n";
        $contenidoSql .= "-- GENERADO POR: {$usuario['nombres']} {$usuario['apellidos']} ({$usuario['rol_nombre']})\n";
        $contenidoSql .= "-- FECHA / HORA: " . date('Y-m-d H:i:s') . "\n";
        $contenidoSql .= "-- ========================================================\n\n";
        $contenidoSql .= "SET FOREIGN_KEY_CHECKS = 0;\n\n";

        foreach ($tablas as $tabla) {
            $createStmt = $db->query("SHOW CREATE TABLE `{$tabla}`")->fetch(PDO::FETCH_ASSOC);
            $contenidoSql .= "DROP TABLE IF EXISTS `{$tabla}`;\n";
            $contenidoSql .= $createStmt['Create Table'] . ";\n\n";

            $filasStmt = $db->query("SELECT * FROM `{$tabla}`");
            $filas = $filasStmt->fetchAll(PDO::FETCH_ASSOC);

            if (count($filas) > 0) {
                foreach ($filas as $fila) {
                    $valores = array_map(function($val) use ($db) {
                        return $val === null ? 'NULL' : $db->quote($val);
                    }, array_values($fila));
                    $contenidoSql .= "INSERT INTO `{$tabla}` VALUES (" . implode(', ', $valores) . ");\n";
                }
                $contenidoSql .= "\n";
            }
        }

        $contenidoSql .= "SET FOREIGN_KEY_CHECKS = 1;\n";

        file_put_contents($rutaCompleta, $contenidoSql);
        $pesoKb = round(filesize($rutaCompleta) / 1024, 2);

        $logFile = "{$directorio}/backup_auditoria.log";
        $logEntry = "[" . date('Y-m-d H:i:s') . "] ÉXITO: Respaldo manual generado por {$usuario['email']}: {$nombreArchivo} ({$pesoKb} KB)\n";
        file_put_contents($logFile, $logEntry, FILE_APPEND);

        Response::exitoso([
            'archivo'    => $nombreArchivo,
            'peso_kb'    => $pesoKb,
            'fecha'      => date('Y-m-d H:i:s'),
            'ruta_local' => "backups/{$nombreArchivo}"
        ], 'Copia de seguridad generada y auditada exitosamente.');
    }

    // GET /api/servidor/backups
    public static function listarBackups(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $directorio = __DIR__ . '/../../backups';
        $archivos = [];

        if (is_dir($directorio)) {
            $elementos = scandir($directorio);
            foreach ($elementos as $elem) {
                if (str_starts_with($elem, 'backup_jugueteria_db_') && str_ends_with($elem, '.sql')) {
                    $ruta = "{$directorio}/{$elem}";
                    $archivos[] = [
                        'nombre'    => $elem,
                        'tamano_kb' => round(filesize($ruta) / 1024, 2),
                        'creado_el' => date('Y-m-d H:i:s', filemtime($ruta))
                    ];
                }
            }
        }

        usort($archivos, fn($a, $b) => strcmp($b['creado_el'], $a['creado_el']));

        Response::exitoso($archivos, 'Listado de copias de seguridad disponibles.');
    }

    // GET /api/servidor/descargar?archivo=backup_jugueteria_db_...sql
    public static function descargarBackup(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $archivo = basename(trim($_GET['archivo'] ?? ''));

        if (!preg_match('/^backup_[a-zA-Z0-9_]+\.sql$/', $archivo)) {
            Response::error('Nombre de archivo de respaldo no válido.', 422);
        }

        $ruta = realpath(__DIR__ . '/../../backups/' . $archivo);
        $directorioBase = realpath(__DIR__ . '/../../backups');

        if (!$ruta || !$directorioBase || !str_starts_with($ruta, $directorioBase) || !is_file($ruta)) {
            Response::error('El archivo de respaldo solicitado no existe en el servidor.', 404);
        }

        header('Content-Description: File Transfer');
        header('Content-Type: application/sql; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $archivo . '"');
        header('Expires: 0');
        header('Cache-Control: must-revalidate');
        header('Pragma: public');
        header('Content-Length: ' . filesize($ruta));

        readfile($ruta);
        exit;
    }
}