<?php
namespace Utils;

class Response {
    public static function json(bool $exito, string $mensaje, mixed $datos = null, int $codigoHttp = 200): void {
        http_response_code($codigoHttp);
        header('Content-Type: application/json; charset=UTF-8');
        
        $cuerpo = [
            'exito'     => $exito,
            'mensaje'   => $mensaje,
            'timestamp' => date('Y-m-d H:i:s'),
            'datos'     => $datos
        ];

        echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        exit;
    }

    public static function exitoso(mixed $datos, string $mensaje = 'Operación procesada con éxito.', int $codigoHttp = 200): void {
        self::json(true, $mensaje, $datos, $codigoHttp);
    }

    public static function error(string $mensaje, int $codigoHttp = 400, mixed $detalles = null): void {
        self::json(false, $mensaje, $detalles, $codigoHttp);
    }
}