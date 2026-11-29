-- This is an empty migration.
ALTER TABLE "terceros" DROP CONSTRAINT "terceros_dv_chk";
ALTER TABLE "terceros" ADD CONSTRAINT "terceros_dv_chk" CHECK (
  ("tipo_documento" = 'NIT' AND "digito_verificacion" IS NOT NULL AND "digito_verificacion" ~ '^[0-9]$')
  OR ("tipo_documento" <> 'NIT' AND "digito_verificacion" IS NULL)
);