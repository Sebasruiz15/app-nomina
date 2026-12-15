// archivo: apps/api/src/auth/auth.controller.ts
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { RegistroDto } from './dto/registro.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Crea una cuenta nueva. Siempre responde el mismo mensaje (no revela si el correo existe). */
  @Post('registro')
  @HttpCode(HttpStatus.CREATED)
  // ⚠️ Cambia 'corto' y 'largo' por los nombres de tu ThrottlerModule
  @Throttle({
    corto: { limit: 1, ttl: 1_000 },  // 1 por segundo
    largo: { limit: 3, ttl: 60_000 }, // 3 por minuto por IP
  })
  @ApiResponse({ status: 201, description: 'Mensaje genérico de verificación' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o contraseña débil' })
  @ApiResponse({ status: 429, description: 'Demasiados intentos, espera un minuto' })
  registrar(@Body() dto: RegistroDto): Promise<{ mensaje: string }> {
    return this.authService.registrar(dto);
  }
}