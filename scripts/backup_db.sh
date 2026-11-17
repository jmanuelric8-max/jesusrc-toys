#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE COPIA DE SEGURIDAD AUTOMATIZADA - JESÚS RC TOYS S.A.C.
# CURSO: ADMINISTRACIÓN DE UN SITIO WEB
# ==============================================================================

set -eo pipefail

# Parámetros de Configuración del Servidor y Base de Datos
CONTAINER_DB="db_mysql_toys"
DB_NAME="jugueteria_db"
DB_USER="root"
DB_PASS="rootpassword2026"

FECHA_ACTUAL=$(date +"%Y%m%d_%H%M%S")
DIRECTORIO_BACKUPS="./backups"
NOMBRE_ARCHIVO="backup_${DB_NAME}_${FECHA_ACTUAL}.sql"
ARCHIVO_COMPRIMIDO="${DIRECTORIO_BACKUPS}/${NOMBRE_ARCHIVO}.gz"
ARCHIVO_LOG="${DIRECTORIO_BACKUPS}/backup_auditoria.log"

# Creación de directorio si no existe
mkdir -p "${DIRECTORIO_BACKUPS}"

echo "==========================================================" >> "${ARCHIVO_LOG}"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] INICIO: Respaldo de Base de Datos ${DB_NAME}" >> "${ARCHIVO_LOG}"

# 1. Extracción del volcado mediante mysqldump dentro del contenedor
if docker exec "${CONTAINER_DB}" mysqldump -u"${DB_USER}" -p"${DB_PASS}" \
    --single-transaction \
    --quick \
    --routines \
    --triggers \
    "${DB_NAME}" | gzip > "${ARCHIVO_COMPRIMIDO}"; then
    
    PESO_ARCHIVO=$(ls -lh "${ARCHIVO_COMPRIMIDO}" | awk '{print $5}')
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ÉXITO: Archivo generado en ${ARCHIVO_COMPRIMIDO} (${PESO_ARCHIVO})" >> "${ARCHIVO_LOG}"
    echo "Respaldo completado con éxito: ${ARCHIVO_COMPRIMIDO} (${PESO_ARCHIVO})"
else
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR CRÍTICO: Falló la ejecución de mysqldump" >> "${ARCHIVO_LOG}"
    echo "Error al generar el respaldo de la base de datos." >&2
    exit 1
fi

# 2. Política de retención: Eliminar backups con más de 7 días de antigüedad
echo "[$(date '+%Y-%m-%d %H:%M:%S')] AUDITORÍA: Depurando archivos anteriores a 7 días..." >> "${ARCHIVO_LOG}"
find "${DIRECTORIO_BACKUPS}" -name "backup_${DB_NAME}_*.sql.gz" -type f -mtime +7 -delete

echo "[$(date '+%Y-%m-%d %H:%M:%S')] FIN: Tarea de mantenimiento finalizada" >> "${ARCHIVO_LOG}"
echo "==========================================================" >> "${ARCHIVO_LOG}"

exit 0