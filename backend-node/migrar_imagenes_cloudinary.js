import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import pool from './src/config/database.js';
import { subirBufferACloudinary } from './src/config/cloudinary.js';

dotenv.config();

const LIMPIAR_ROTAS = process.argv.includes('--limpiar-rotas');

const OBJETIVOS = [
  {
    tabla: 'juguetes',
    columna: 'imagen_portada',
    carpeta: 'juguetes',
    prefijo: 'juguete'
  },
  {
    tabla: 'usuarios',
    columna: 'foto_perfil',
    carpeta: 'perfiles',
    prefijo: 'avatar'
  },
  {
    tabla: 'pedidos_ventas',
    columna: 'voucher_bancario_url',
    carpeta: 'vouchers',
    prefijo: 'voucher'
  }
];

async function buscarArchivoLocal(urlOriginal) {
  const match = urlOriginal.match(/\/uploads\/(.+)$/i);
  if (!match) return null;

  const subruta = match[1].replace(/\//g, path.sep);
  const posiblesRutas = [
    path.resolve('..', 'backend', 'uploads', subruta),
    path.resolve('..', 'backend_viejo', 'uploads', subruta)
  ];

  for (const ruta of posiblesRutas) {
    if (fsSync.existsSync(ruta)) {
      console.log(`  [LOCAL] Archivo encontrado en PC: ${ruta}`);
      return await fs.readFile(ruta);
    }
  }
  return null;
}

async function descargarConNavegador(urlOriginal) {
  const resp = await fetch(urlOriginal, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
    }
  });

  if (!resp.ok) {
    return { ok: false, status: resp.status, buffer: null };
  }

  const contentType = resp.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) {
    return { ok: false, status: `Tipo inválido (${contentType})`, buffer: null };
  }

  const arrayBuffer = await resp.arrayBuffer();
  return { ok: true, status: 200, buffer: Buffer.from(arrayBuffer) };
}

async function migrar() {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    console.error('ERROR: Completa las 3 variables de CLOUDINARY_* en tu archivo backend-node/.env.');
    process.exit(1);
  }

  let totalMigradas = 0;
  let totalLimpiadas = 0;
  let totalErrores = 0;

  try {
    for (const obj of OBJETIVOS) {
      console.log(`\nRevisando tabla "${obj.tabla}" (${obj.columna})...`);

      const [rows] = await pool.query(
        `SELECT id, ${obj.columna} AS url_actual
         FROM ${obj.tabla}
         WHERE ${obj.columna} LIKE '%joselewis11238.store%'`
      );

      if (rows.length === 0) {
        console.log(`  No hay imágenes apuntando a cPanel en ${obj.tabla}.`);
        continue;
      }

      console.log(`  Se encontraron ${rows.length} imagen(es) por migrar...`);

      for (const row of rows) {
        const urlOriginal = String(row.url_actual || '').trim();
        try {
          let buffer = await buscarArchivoLocal(urlOriginal);

          if (!buffer) {
            const descarga = await descargarConNavegador(urlOriginal);
            if (descarga.ok) {
              buffer = descarga.buffer;
            } else {
              if (LIMPIAR_ROTAS) {
                await pool.execute(`UPDATE ${obj.tabla} SET ${obj.columna} = NULL WHERE id = ?`, [
                  row.id
                ]);
                console.log(
                  `  [LIMPIADA] ID ${row.id} inaccesible (${descarga.status}) -> puesta en NULL para mostrar iniciales.`
                );
                totalLimpiadas++;
                continue;
              }

              console.warn(
                `  [OMITIDA] ID ${row.id} respondió ${descarga.status} (${urlOriginal})`
              );
              totalErrores++;
              continue;
            }
          }

          const publicId = `${obj.prefijo}_${row.id}_${Date.now()}`;
          const nuevaUrl = await subirBufferACloudinary(buffer, obj.carpeta, publicId);

          await pool.execute(`UPDATE ${obj.tabla} SET ${obj.columna} = ? WHERE id = ?`, [
            nuevaUrl,
            row.id
          ]);

          console.log(`  [OK] ID ${row.id} migrada -> ${nuevaUrl}`);
          totalMigradas++;
        } catch (err) {
          console.error(`  [ERROR] ID ${row.id}: ${err.message}`);
          totalErrores++;
        }
      }
    }

    console.log('\n=================================================');
    console.log(
      `Finalizado. Migradas: ${totalMigradas} | Limpiadas: ${totalLimpiadas} | Omitidas: ${totalErrores}`
    );
    console.log('=================================================');
  } finally {
    await pool.end();
  }
}

migrar().catch((err) => {
  console.error('Error crítico en migración:', err.message);
  process.exit(1);
});