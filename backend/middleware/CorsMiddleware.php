<?php
namespace Middleware;

class CorsMiddleware {
    public static function manejar(): void {
        // En producción se puede restringir al dominio oficial
        $origen = $_SERVER['HTTP_ORIGIN'] ?? '*';
        
        header("Access-Control-Allow-Origin: {$origen}");
        header("Access-Control-Allow-Credentials: true");
        header("Access-Control-Max-Age: 86400");
        header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
        header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Device-Type");

        // Responder de inmediato a las peticiones pre-flight OPTIONS de los navegadores
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(200);
            exit;
        }
    }
}