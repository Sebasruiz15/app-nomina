// archivo: apps/api/src/auth/dto/registro.dto.ts
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { trim } from '../../common/transformers/trim.transformer.js';
// ⚠️ Copia aquí la MISMA línea de import de `trim` que tienes en terceros/dto/crear-tercero.dto.ts
//    y cambia la ruta: desde auth/dto también es '../../common/transformers/...'

/** Minúsculas y sin espacios: Ana@X.com y ana@x.com son la misma cuenta. */
const normalizarEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegistroDto {
  /**
   * Nombre completo de quien crea la cuenta
   * @example 'Juliana Pérez'
   */
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre!: string;

  /**
   * Correo para ingresar. Se guarda en minúsculas
   * @example 'juliana@ejemplo.com'
   */
  @Transform(normalizarEmail)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  /**
   * Contraseña de 12 a 128 caracteres. Los espacios cuentan
   * @example 'una frase larga de ejemplo'
   */
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  clave!: string;
}