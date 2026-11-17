import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

export const uploadImagen = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // Máximo 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (formatosPermitidos.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WEBP.'));
    }
  }
});

export function subirBufferACloudinary(buffer, carpeta, publicId) {
  return new Promise((resolve, reject) => {
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return reject(
        new Error('Faltan las variables de entorno de Cloudinary en el servidor.')
      );
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `jesusrc_toys/${carpeta}`,
        public_id: publicId,
        resource_type: 'image',
        overwrite: true
      },
      (err, result) => {
        if (err) return reject(err);
        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });
}

export default cloudinary;