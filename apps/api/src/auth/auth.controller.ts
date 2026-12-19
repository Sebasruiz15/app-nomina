// archivo: apps/api/src/auth/auth.controller.ts
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { VerificarEmailDto } from './dto/verificar-email.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Crea una cuenta nueva. Siempre responde el mismo mensaje (no revela si el correo existe). */
  @Post('registro')
  @HttpCode(HttpStatus.CREATED)
  // Los nombres deben coincidir con los del ThrottlerModule (short / long)
  @Throttle({
    short: { limit: 1, ttl: 1_000 },  // 1 por segundo
    long: { limit: 3, ttl: 60_000 },  // 3 por minuto por IP
  })
  @ApiResponse({ status: 201, description: 'Mensaje genérico de verificación' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o contraseña débil' })
  @ApiResponse({ status: 429, description: 'Demasiados intentos, espera un minuto' })
  registrar(@Body() dto: RegistroDto): Promise<{ mensaje: string }> {
    return this.authService.registrar(dto);
  }

  /** Activa la cuenta con el token que llegó por correo. Un solo uso, vence en 24 h. */
  @Post('verificar-email')
  @HttpCode(HttpStatus.OK) // por defecto un POST responde 201; aquí no se crea nada
  @Throttle({
    short: { limit: 3, ttl: 1_000 },
    long: { limit: 10, ttl: 60_000 },
  })
  @ApiResponse({ status: 200, description: 'Correo verificado' })
  @ApiResponse({ status: 400, description: 'Enlace inválido o vencido' })
  @ApiResponse({ status: 429, description: 'Demasiados intentos, espera un minuto' })
  verificarEmail(@Body() dto: VerificarEmailDto): Promise<{ mensaje: string }> {
    return this.authService.verificarEmail(dto);
  }
}