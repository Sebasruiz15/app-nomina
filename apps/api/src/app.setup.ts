// archivo: apps/api/src/app.setup.ts
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';

const RUTA_DOCS = 'api/docs';

/**
 * Configuración global de la app. La usan main.ts Y los tests e2e,
 * para que los tests prueben exactamente lo mismo que corre en producción.
 */
export function configurarApp(app: INestApplication): void {
  const esDesarrollo = process.env.NODE_ENV === 'development';

  app.useGlobalFilters(new AllExceptionsFilter());

  // 1. Cabeceras HTTP de seguridad.
  //    Solo en desarrollo se exceptúa la página de Swagger, porque su CSP
  //    bloquea los scripts de la documentación. Todo lo demás queda protegido.
  const seguridad = helmet();
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (esDesarrollo && req.path.startsWith(`/${RUTA_DOCS}`)) return next();
    return seguridad(req, res, next);
  });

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

  // 5. Documentación: SOLO en desarrollo (en producción no existe /api/docs)
  if (esDesarrollo) configurarSwagger(app);
}

function configurarSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('API Nómina')
    .setDescription('API de nómina multiempresa')
    .setVersion('1.0')
    // TEMPORAL hasta tener login: igual que el decorador empresa-actual
    .addGlobalParameters({
      name: 'X-Empresa-Id',
      in: 'header',
      required: true,
      description: 'ID de la empresa (solo en desarrollo, mientras no hay login)',
      schema: { type: 'string', format: 'uuid' },
    })
    .build();

  const documento = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(RUTA_DOCS, app, documento);
}