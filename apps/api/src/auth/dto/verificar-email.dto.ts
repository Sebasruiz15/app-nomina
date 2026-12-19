// archivo: apps/api/src/auth/dto/verificar-email.dto.ts
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerificarEmailDto {
  /**
   * Token que llegó en el enlace del correo
   * @example NOs7a2dUPHjahE9DYgfXXVBkFBEyuHN3K9oNlZCns4Y
   */
  @IsString()
  @IsNotEmpty()
  @MaxLength(100) // el token real mide 43; esto frena basura enorme
  token!: string;
}
