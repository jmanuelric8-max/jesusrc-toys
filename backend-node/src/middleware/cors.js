import cors from 'cors';

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Permite peticiones de Vercel, dominio propio y clientes móviles (sin Origin)
    callback(null, origin || true);
  },
  credentials: true,
  maxAge: 86400,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Device-Type']
});