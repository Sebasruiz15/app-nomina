// archivo: apps/api/src/auth/auth.service.ts
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PasswordService } from './password.service.js';
import { RegistroDto } from './dto/registro.dto.js';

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

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  async registrar(dto: RegistroDto): Promise<{ mensaje: string }> {
    this.validarClave(dto.clave, dto.email);
    const passwordHash = await this.passwords.hashear(dto.clave);

    try {
      await this.prisma.$transaction(async (tx) => {
        // El id lo genera Prisma (@default(uuid(7)) en el schema)
        const usuario = await tx.usuario.create({
          data: { nombre: dto.nombre, email: dto.email, passwordHash },
          select: { id: true },
        });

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
        // TODO: crear token VERIFICAR_EMAIL y enviar el correo
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Correo ya registrado: respondemos IGUAL para no revelar qué correos existen
        this.logger.warn('Intento de registro con un correo ya existente');
        return { mensaje: MENSAJE_REGISTRO };
      }
      throw error;
    }

    return { mensaje: MENSAJE_REGISTRO };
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