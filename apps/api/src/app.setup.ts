// archivo: apps/api/src/app.setup.ts
import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';

/**
 * Configuración global de la app. La usan main.ts Y los tests e2e,
 * para que los tests prueben exactamente lo mismo que corre en producción.
 */
export function configurarApp(app: INestApplication): void {
  app.useGlobalFilters(new AllExceptionsFilter());

  // 1. Cabeceras HTTP de seguridad
  app.use(helmet());

  // 2. CORS: solo el frontend autorizado puede llamar a la API
  const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());
  app.enableCors({ origin: allowedOrigins, credentials: true });

  // 3. Validación global de todo lo que entra
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  // 4. Prefijo y versión de la API
  app.setGlobalPrefix('api/v1');
}