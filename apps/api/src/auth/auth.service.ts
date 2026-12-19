// archivo: apps/api/src/auth/auth.service.ts
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Env } from '../config/env.schema.js';
import { ProveedorCorreo } from '../correo/proveedor-correo.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { VerificarEmailDto } from './dto/verificar-email.dto.js';

// Lista corta de claves muy comunes (todas de 12+ caracteres). Se puede ampliar.
const CLAVES_COMUNES = new Set([
  '123456789012',
  'contraseña123',
  'contrasena123',
  'password1234',
  'qwertyuiop12',
  'colombia2026',
]);

const MENSAJE_REGISTRO = 'Si los datos son válidos, te enviamos un correo para verificar tu cuenta';
const HORAS_VERIFICAR_EMAIL = 24;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly correo: ProveedorCorreo,
    private readonly config: ConfigService<Env, true>,
  ) {}

  

  async registrar(dto: RegistroDto): Promise<{ mensaje: string }> {
    this.validarClave(dto.clave, dto.email);
    const passwordHash = await this.passwords.hashear(dto.clave);
    const { token, hash } = this.tokens.generar();

    try {
      await this.prisma.$transaction(async (tx) => {
        // El id lo genera Prisma (@default(uuid(7)) en el schema)
        const usuario = await tx.usuario.create({
          data: { nombre: dto.nombre, email: dto.email, passwordHash },
          select: { id: true },
        });

        // Solo guardamos el HASH del token; el token en claro va únicamente en el correo
        await tx.tokenUsuario.create({
          data: {
            usuarioId: usuario.id,
            tipo: 'VERIFICAR_EMAIL',
            tokenHash: hash,
            expiraEn: this.horasDesdeAhora(HORAS_VERIFICAR_EMAIL),
          },
          select: { id: true },
        });

        // createMany = INSERT sin RETURNING (ver lección de RLS en auditoria)
        await tx.auditoria.createMany({
          data: [
            {
              usuarioId: usuario.id,
              accion: 'USUARIO_REGISTRADO',
              entidad: 'usuarios',
              entidadId: usuario.id,
              resultado: 'EXITO',
            },
          ],
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Correo ya registrado: respondemos IGUAL para no revelar qué correos existen
        this.logger.warn('Intento de registro con un correo ya existente');
        return { mensaje: MENSAJE_REGISTRO };
      }
      throw error;
    }

    // Fuera de la transacción: primero se guarda, después se avisa
    await this.enviarCorreoVerificacion(dto.email, dto.nombre, token);

    return { mensaje: MENSAJE_REGISTRO };
  }
  async verificarEmail(dto: VerificarEmailDto): Promise<{ mensaje: string }> {
    const tokenHash = this.tokens.hashear(dto.token);
    const ahora = new Date();

    await this.prisma.$transaction(async (tx) => {
      const registro = await tx.tokenUsuario.findUnique({
        where: { tokenHash },
        select: { id: true, usuarioId: true, tipo: true, usadoEn: true, expiraEn: true },
      });

      // Un solo mensaje para todo: no revelamos si no existe, ya se usó o venció
      if (
        !registro ||
        registro.tipo !== 'VERIFICAR_EMAIL' ||
        registro.usadoEn !== null ||
        registro.expiraEn <= ahora
      ) {
        throw new BadRequestException('Enlace inválido o vencido');
      }

      // Se marca como usado SOLO si sigue sin usar (evita dos usos al mismo tiempo)
      const { count } = await tx.tokenUsuario.updateMany({
        where: { id: registro.id, usadoEn: null },
        data: { usadoEn: ahora },
      });
      if (count === 0) {
        throw new BadRequestException('Enlace inválido o vencido');
      }

      await tx.usuario.update({
        where: { id: registro.usuarioId },
        data: { emailVerificadoEn: ahora },
        select: { id: true },
      });

      // createMany = INSERT sin RETURNING (lección de RLS en auditoria)
      await tx.auditoria.createMany({
        data: [
          {
            usuarioId: registro.usuarioId,
            accion: 'EMAIL_VERIFICADO',
            entidad: 'usuarios',
            entidadId: registro.usuarioId,
            resultado: 'EXITO',
          },
        ],
      });
    });

    return { mensaje: 'Correo verificado, ya puedes iniciar sesión' };
  }
  private async enviarCorreoVerificacion(email: string, nombre: string, token: string): Promise<void> {
    const appUrl = this.config.get('APP_URL', { infer: true });
    const enlace = `${appUrl}/verificar-email?token=${encodeURIComponent(token)}`;

    try {
      await this.correo.enviar({
        para: email,
        asunto: 'Verifica tu correo',
        texto:
          `Hola ${nombre},\n\n` +
          `Para activar tu cuenta abre este enlace (vence en ${HORAS_VERIFICAR_EMAIL} horas):\n${enlace}\n\n` +
          'Si no creaste esta cuenta, ignora este mensaje.',
      });
    } catch (error) {
      // El usuario YA quedó creado: no le mostramos error; podrá pedir reenvío del correo
      this.logger.error('No se pudo enviar el correo de verificación', error);
    }
  }

  private horasDesdeAhora(horas: number): Date {
    return new Date(Date.now() + horas * 60 * 60 * 1000);
  }

  /** Reglas que el DTO no puede revisar: claves comunes o que contienen el correo. */
  private validarClave(clave: string, email: string): void {
    const claveMin = clave.toLowerCase();
    const usuarioCorreo = email.split('@')[0] ?? '';

    if (CLAVES_COMUNES.has(claveMin)) {
      throw new BadRequestException('La contraseña es demasiado común');
    }
    if (usuarioCorreo.length >= 4 && claveMin.includes(usuarioCorreo)) {
      throw new BadRequestException('La contraseña no puede contener tu correo');
    }
  }
}