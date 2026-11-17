import fs from 'fs/promises';
import path from 'path';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function importar() {
  const rutaArchivo = process.argv[2];
  const mysqlUrl = process.env.MYSQL_URL?.trim();

  if (!mysqlUrl) {
    console.error(
      'ERROR: Falta MYSQL_URL en tu archivo backend-node/.env (pega ahí la MYSQL_PUBLIC_URL de Railway).'
    );
    process.exit(1);
  }

  if (!rutaArchivo) {
    console.error('ERROR: Debes indicar la ruta del archivo .sql. Ejemplo:');
    console.error(
      'node importar_sql.js "C:\\Users\\USER\\Downloads\\joselewis11238_jugueteria.sql"'
    );
    process.exit(1);
  }

  const rutaAbsoluta = path.resolve(rutaArchivo);
  console.log(`[1/3] Leyendo archivo SQL: ${rutaAbsoluta}`);

  let sql = await fs.readFile(rutaAbsoluta, 'utf8');
  sql = sql.replace(/utf8mb4_uca1400_ai_ci/g, 'utf8mb4_unicode_ci');

  console.log('[2/3] Conectando a MySQL en Railway...');
  const conn = await mysql.createConnection({
    uri: mysqlUrl,
    multipleStatements: true,
    charset: 'utf8mb4'
  });

  try {
    console.log('[3/3] Importando estructura y datos (espera unos segundos)...');
    await conn.query(sql);

    const [tablas] = await conn.query('SHOW TABLES');
    console.log(`\n¡IMPORTACIÓN EXITOSA! Se crearon ${tablas.length} tablas en Railway:`);
    tablas.forEach((row, idx) => {
      console.log(`  ${idx + 1}. ${Object.values(row)[0]}`);
    });
  } finally {
    await conn.end();
  }
}

importar().catch((err) => {
  console.error('\nERROR AL IMPORTAR SQL:', err.message);
  process.exit(1);
});