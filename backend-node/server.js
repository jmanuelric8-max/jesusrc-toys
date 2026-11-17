import dotenv from 'dotenv';
import app from './src/app.js';
import { verificarConexion } from './src/config/database.js';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

async function iniciarServidor() {
  try {
    await verificarConexion();
    console.log('[MYSQL] Conexión verificada correctamente.');
  } catch (err) {
    console.error('[MYSQL] Advertencia al iniciar pool:', err.message);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[JESÚS RC TOYS API] Servidor Node.js corriendo en puerto ${PORT}`);
  });
}

iniciarServidor();