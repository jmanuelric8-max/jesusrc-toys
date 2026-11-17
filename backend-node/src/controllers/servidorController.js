import fs from 'fs/promises';
import fsSync from 'fs';
import os from 'os';
import path from 'path';
import pool from '../config/database.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

const BACKUPS_DIR = path.resolve('backups');

export async function metricas(_req, res) {
  try {
    const [dbRows] = await pool.query('SELECT DATABASE() AS db_name');
    const dbName = dbRows[0]?.db_name || 'joselewis11238_jugueteria';

    const [statRows] = await pool.execute(
      `SELECT
        ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS tamano_mb,
        SUM(table_rows) AS total_filas,
        COUNT(table_name) AS total_tablas
       FROM information_schema.tables
       WHERE table_schema = ?`,
      [dbName]
    );
    const statDb = statRows[0] || {};

    const [tablas] = await pool.execute(
      `SELECT
        table_name AS nombre,
        engine AS motor,
        table_rows AS filas,
        ROUND((data_length + index_length) / 1024, 2) AS tamano_kb
       FROM information_schema.tables
       WHERE table_schema = ?
       ORDER BY (data_length + index_length) DESC`,
      [dbName]
    );

    const mem = process.memoryUsage();
    const memoriaConsumida = Number((mem.rss / 1024 / 1024).toFixed(2));
    const memoriaPico = Number((mem.heapTotal / 1024 / 1024).toFixed(2));
    const limiteMemMb = Math.round(os.totalmem() / 1024 / 1024);

    return exitoso(
      res,
      {
        servidor: {
          software: `Node.js ${process.version} / Express (${os.platform()})`,
          sistema_operativo: `${os.type()} ${os.release()}`,
          version_php: `Node.js ${process.version}`,
          memoria_actual_mb: memoriaConsumida,
          memoria_pico_mb: memoriaPico,
          limite_memoria: `${limiteMemMb} MB`,
          max_execution_time: '30s',
          timezone: 'America/Lima',
          hora_servidor: obtenerFechaHoraPeru()
        },
        base_datos: {
          motor: 'MySQL 8.0 / MariaDB (InnoDB)',
          nombre_bd: dbName,
          tamano_total_mb: Number(statDb.tamano_mb ?? 0.5),
          total_tablas: Number(statDb.total_tablas ?? 22),
          total_filas: Number(statDb.total_filas ?? 0),
          tablas_detalle: tablas
        }
      },
      'Telemetría del servidor y base de datos recuperada con éxito.'
    );
  } catch (err) {
    return error(res, `Error al obtener métricas del servidor: ${err.message}`, 500);
  }
}

export async function logs(_req, res) {
  try {
    const query = `
      SELECT s.id, s.token_acceso, s.tipo_dispositivo, s.nombre_dispositivo,
             s.direccion_ip, s.ultimo_acceso, s.creado_el,
             CONCAT(u.nombres, ' ', u.apellidos) AS usuario_nombre,
             u.email, r.nombre AS rol_nombre
      FROM sesiones_activas s
      INNER JOIN usuarios u ON s.usuario_id = u.id
      INNER JOIN roles r ON u.rol_id = r.id
      ORDER BY s.ultimo_acceso DESC
      LIMIT 25
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Bitácora de auditoría de accesos al servidor.');
  } catch (err) {
    return error(res, `Error al consultar logs: ${err.message}`, 500);
  }
}

export async function ejecutarBackup(req, res) {
  try {
    const [dbRows] = await pool.query('SELECT DATABASE() AS db_name');
    const dbName = dbRows[0]?.db_name || 'joselewis11238_jugueteria';

    await fs.mkdir(BACKUPS_DIR, { recursive: true });

    const ahoraPeru = obtenerFechaHoraPeru();
    const fechaSlug = ahoraPeru.replace(/[-:]/g, '').replace(' ', '_');
    const nombreArchivo = `backup_jugueteria_db_${fechaSlug}.sql`;
    const rutaCompleta = path.join(BACKUPS_DIR, nombreArchivo);

    const [tablasRows] = await pool.query('SHOW TABLES');
    const tablas = tablasRows.map((row) => Object.values(row)[0]);

    let contenidoSql = '-- ========================================================\n';
    contenidoSql += `-- RESPALDO OFICIAL DE BASE DE DATOS: ${dbName}\n`;
    contenidoSql += '-- EMPRESA: JESÚS RC TOYS S.A.C. - RUC: 20608945123\n';
    contenidoSql += `-- GENERADO POR: ${req.usuario.nombres} ${req.usuario.apellidos} (${req.usuario.rol_nombre})\n`;
    contenidoSql += `-- FECHA / HORA: ${ahoraPeru}\n`;
    contenidoSql += '-- ========================================================\n\n';
    contenidoSql += 'SET FOREIGN_KEY_CHECKS = 0;\n\n';

    for (const tabla of tablas) {
      const [createRows] = await pool.query(`SHOW CREATE TABLE \`${tabla}\``);
      contenidoSql += `DROP TABLE IF EXISTS \`${tabla}\`;\n`;
      contenidoSql += `${createRows[0]['Create Table']};\n\n`;

      const [filas] = await pool.query(`SELECT * FROM \`${tabla}\``);
      if (filas.length > 0) {
        for (const fila of filas) {
          const valores = Object.values(fila).map((val) =>
            val === null ? 'NULL' : pool.escape(val)
          );
          contenidoSql += `INSERT INTO \`${tabla}\` VALUES (${valores.join(', ')});\n`;
        }
        contenidoSql += '\n';
      }
    }

    contenidoSql += 'SET FOREIGN_KEY_CHECKS = 1;\n';

    await fs.writeFile(rutaCompleta, contenidoSql, 'utf8');
    const stats = await fs.stat(rutaCompleta);
    const pesoKb = Number((stats.size / 1024).toFixed(2));

    const logFile = path.join(BACKUPS_DIR, 'backup_auditoria.log');
    const logEntry = `[${ahoraPeru}] ÉXITO: Respaldo manual generado por ${req.usuario.email}: ${nombreArchivo} (${pesoKb} KB)\n`;
    await fs.appendFile(logFile, logEntry, 'utf8');

    return exitoso(
      res,
      {
        archivo: nombreArchivo,
        peso_kb: pesoKb,
        fecha: ahoraPeru,
        ruta_local: `backups/${nombreArchivo}`
      },
      'Copia de seguridad generada y auditada exitosamente.'
    );
  } catch (err) {
    return error(res, `Error al ejecutar respaldo: ${err.message}`, 500);
  }
}

export async function listarBackups(_req, res) {
  try {
    const archivos = [];

    if (fsSync.existsSync(BACKUPS_DIR)) {
      const elementos = await fs.readdir(BACKUPS_DIR);
      for (const elem of elementos) {
        if (elem.startsWith('backup_jugueteria_db_') && elem.endsWith('.sql')) {
          const ruta = path.join(BACKUPS_DIR, elem);
          const stats = await fs.stat(ruta);
          archivos.push({
            nombre: elem,
            tamano_kb: Number((stats.size / 1024).toFixed(2)),
            creado_el: obtenerFechaHoraPeru(stats.mtime)
          });
        }
      }
    }

    archivos.sort((a, b) => b.creado_el.localeCompare(a.creado_el));
    return exitoso(res, archivos, 'Listado de copias de seguridad disponibles.');
  } catch (err) {
    return error(res, `Error al listar backups: ${err.message}`, 500);
  }
}

export async function descargarBackup(req, res) {
  try {
    const archivo = path.basename(String(req.query?.archivo || '').trim());
    if (!/^backup_[a-zA-Z0-9_]+\.sql$/.test(archivo)) {
      return error(res, 'Nombre de archivo de respaldo no válido.', 422);
    }

    const ruta = path.resolve(BACKUPS_DIR, archivo);
    if (!ruta.startsWith(BACKUPS_DIR) || !fsSync.existsSync(ruta)) {
      return error(res, 'El archivo de respaldo solicitado no existe en el servidor.', 404);
    }

    return res.download(ruta, archivo);
  } catch (err) {
    return error(res, `Error al descargar respaldo: ${err.message}`, 500);
  }
}