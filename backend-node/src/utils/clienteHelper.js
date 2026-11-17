import pool from '../config/database.js';

export async function obtenerOCrearClienteId(usuarioId) {
  const [rows] = await pool.execute('SELECT id FROM clientes WHERE usuario_id = ? LIMIT 1', [
    usuarioId
  ]);
  if (rows[0]?.id) {
    return Number(rows[0].id);
  }

  const [insertResult] = await pool.execute(
    `INSERT INTO clientes (usuario_id, tipo_documento, numero_documento, puntos_club, nivel_fidelidad)
     VALUES (?, 'DNI', CONCAT('USR-', LPAD(?, 6, '0')), 0, 'ESTANDAR')`,
    [usuarioId, usuarioId]
  );

  return Number(insertResult.insertId);
}

export async function liberarFkObsoletaChat() {
  try {
    const [dbRows] = await pool.query('SELECT DATABASE() AS db_name');
    const dbName = dbRows[0]?.db_name;
    if (!dbName) return;

    const [fkRows] = await pool.execute(
      `SELECT CONSTRAINT_NAME
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ?
         AND TABLE_NAME = 'chat_conversaciones'
         AND COLUMN_NAME = 'cliente_id'
         AND REFERENCED_TABLE_NAME = 'clientes'`,
      [dbName]
    );

    for (const row of fkRows) {
      const fkName = row.CONSTRAINT_NAME;
      if (fkName) {
        await pool.query(`ALTER TABLE \`chat_conversaciones\` DROP FOREIGN KEY \`${fkName}\``);
      }
    }
  } catch {
    // Ignorar si no existe restricción previa
  }
}