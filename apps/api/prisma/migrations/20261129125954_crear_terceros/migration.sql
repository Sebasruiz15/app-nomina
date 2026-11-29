-- CreateEnum
CREATE TYPE "tipo_persona" AS ENUM ('NATURAL', 'JURIDICA');

-- CreateEnum
CREATE TYPE "tipo_documento" AS ENUM ('CC', 'CE', 'NIT', 'PA', 'PPT', 'TI');

-- CreateTable
CREATE TABLE "terceros" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "tipo_persona" "tipo_persona" NOT NULL,
    "tipo_documento" "tipo_documento" NOT NULL,
    "numero_documento" VARCHAR(20) NOT NULL,
    "digito_verificacion" CHAR(1),
    "razon_social" VARCHAR(200),
    "primer_nombre" VARCHAR(60),
    "otros_nombres" VARCHAR(60),
    "primer_apellido" VARCHAR(60),
    "segundo_apellido" VARCHAR(60),
    "email" VARCHAR(254),
    "telefono" VARCHAR(20),
    "direccion" VARCHAR(200),
    "municipio_codigo" CHAR(5),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "terceros_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "terceros_empresa_id_idx" ON "terceros"("empresa_id");

-- CreateIndex
CREATE UNIQUE INDEX "terceros_empresa_id_tipo_documento_numero_documento_key" ON "terceros"("empresa_id", "tipo_documento", "numero_documento");

-- AddForeignKey
ALTER TABLE "terceros" ADD CONSTRAINT "terceros_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "terceros" ADD CONSTRAINT "terceros_numero_documento_chk" CHECK (
  CASE WHEN "tipo_documento" IN ('CC','NIT','TI')
       THEN "numero_documento" ~ '^[0-9]{3,15}$'
       ELSE "numero_documento" ~ '^[A-Za-z0-9]{3,20}$'
  END
);

-- Dígito de verificación: obligatorio si es NIT y prohibido si no lo es
ALTER TABLE "terceros" ADD CONSTRAINT "terceros_dv_chk" CHECK (
  ("tipo_documento" = 'NIT' AND "digito_verificacion" ~ '^[0-9]$')
  OR ("tipo_documento" <> 'NIT' AND "digito_verificacion" IS NULL)
);

-- Una persona jurídica siempre se identifica con NIT
ALTER TABLE "terceros" ADD CONSTRAINT "terceros_juridica_nit_chk" CHECK (
  "tipo_persona" = 'NATURAL' OR "tipo_documento" = 'NIT'
);

-- Jurídica exige razón social; natural exige primer nombre y primer apellido
ALTER TABLE "terceros" ADD CONSTRAINT "terceros_nombres_chk" CHECK (
  ("tipo_persona" = 'JURIDICA' AND btrim(coalesce("razon_social", '')) <> '')
  OR ("tipo_persona" = 'NATURAL'
      AND btrim(coalesce("primer_nombre", '')) <> ''
      AND btrim(coalesce("primer_apellido", '')) <> '')
);

ALTER TABLE "terceros" ADD CONSTRAINT "terceros_municipio_chk" CHECK (
  "municipio_codigo" IS NULL OR "municipio_codigo" ~ '^[0-9]{5}$'
);

ALTER TABLE "terceros" ADD CONSTRAINT "terceros_email_chk" CHECK (
  "email" IS NULL OR "email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
);

-- ===== Permisos: la app lee, crea y edita, pero NUNCA borra =====
GRANT SELECT, INSERT, UPDATE ON "terceros" TO nomina_app;
REVOKE DELETE, TRUNCATE ON "terceros" FROM nomina_app;

-- ===== RLS: cada empresa solo ve sus terceros =====
ALTER TABLE "terceros" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "terceros" FORCE ROW LEVEL SECURITY;

CREATE POLICY "terceros_aislamiento_empresa" ON "terceros"
  FOR ALL TO nomina_app
  USING ("empresa_id" = current_setting('app.empresa_id', true)::uuid)
  WITH CHECK ("empresa_id" = current_setting('app.empresa_id', true)::uuid);