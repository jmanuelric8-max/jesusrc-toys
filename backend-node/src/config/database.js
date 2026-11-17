import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let pool;

if (process.env.MYSQL_URL && process.env.MYSQL_URL.trim() !== '') {
  pool = mysql.createPool({
    uri: process.env.MYSQL_URL.trim(),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '-05:00',
    dateStrings: true,
    decimalNumbers: true,
    charset: 'utf8mb4'
  });
} else {
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME || 'joselewis11238_jugueteria',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '-05:00',
    dateStrings: true,
    decimalNumbers: true,
    charset: 'utf8mb4'
  });
}

pool.on('connection', (connection) => {
  connection.query("SET time_zone = '-05:00'");
});

export async function verificarConexion() {
  const conn = await pool.getConnection();
  try {
    await conn.query("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    await conn.query("SET time_zone = '-05:00'");
  } finally {
    conn.release();
  }
}

export default pool;