-- This is an empty migration.-- archivo: apps/api/prisma/migrations/<fecha>_rls_terceros_nullif/migration.sql
-- Igualar terceros con empresas/sedes: '' se trata como NULL => 0 filas, sin error
ALTER POLICY "terceros_aislamiento_empresa" ON "terceros"
  USING ("empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid)
  WITH CHECK ("empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid);