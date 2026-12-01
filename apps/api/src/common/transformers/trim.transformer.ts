// archivo: apps/api/src/common/transformers/trim.transformer.ts
import { Transform } from 'class-transformer';

// Quita espacios al inicio y al final de los textos
export const trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));