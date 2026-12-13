// archivo: apps/api/src/common/validators/si-viene.validator.ts
import { ValidateIf } from 'class-validator';

// Valida si el valor viene definido
export const siViene = () => ValidateIf((_o, valor) => valor !== undefined);