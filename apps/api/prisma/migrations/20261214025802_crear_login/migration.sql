-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('ADMIN', 'CONTADOR', 'RRHH', 'JEFE', 'EMPLEADO');

-- CreateEnum
CREATE TYPE "tipo_token" AS ENUM ('VERIFICAR_EMAIL', 'RECUPERAR_CLAVE');

-- CreateEnum
CREATE TYPE "resultado_auditoria" AS ENUM ('EXITO', 'FALLO', 'DENEGADO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "email_verificado_en" TIMESTAMPTZ(3),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "intentos_fallidos" SMALLINT NOT NULL DEFAULT 0,
    "bloqueado_hasta" TIMESTAMPTZ(3),
    "mfa_secreto" VARCHAR(255),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario_empresa" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "rol" "rol_usuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "usuario_empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "empresa_activa_id" UUID,
    "ultimo_uso" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expira_en" TIMESTAMPTZ(3) NOT NULL,
    "ip" VARCHAR(45),
    "user_agent" VARCHAR(255),
    "revocada_en" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tokens_usuario" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "tipo" "tipo_token" NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expira_en" TIMESTAMPTZ(3) NOT NULL,
    "usado_en" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokens_usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditoria" (
    "id" UUID NOT NULL,
    "empresa_id" UUID,
    "usuario_id" UUID,
    "rol" "rol_usuario",
    "accion" VARCHAR(60) NOT NULL,
    "entidad" VARCHAR(60),
    "entidad_id" UUID,
    "antes" JSONB,
    "despues" JSONB,
    "resultado" "resultado_auditoria" NOT NULL DEFAULT 'EXITO',
    "ip" VARCHAR(45),
    "user_agent" VARCHAR(255),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuario_empresa_empresa_id_idx" ON "usuario_empresa"("empresa_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_empresa_usuario_id_empresa_id_key" ON "usuario_empresa"("usuario_id", "empresa_id");

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_token_hash_key" ON "sesiones"("token_hash");

-- CreateIndex
CREATE INDEX "sesiones_usuario_id_idx" ON "sesiones"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "tokens_usuario_token_hash_key" ON "tokens_usuario"("token_hash");

-- CreateIndex
CREATE INDEX "tokens_usuario_usuario_id_tipo_idx" ON "tokens_usuario"("usuario_id", "tipo");

-- CreateIndex
CREATE INDEX "auditoria_empresa_id_created_at_idx" ON "auditoria"("empresa_id", "created_at");

-- CreateIndex
CREATE INDEX "auditoria_empresa_id_entidad_entidad_id_idx" ON "auditoria"("empresa_id", "entidad", "entidad_id");

-- CreateIndex
CREATE INDEX "auditoria_usuario_id_created_at_idx" ON "auditoria"("usuario_id", "created_at");

-- AddForeignKey
ALTER TABLE "usuario_empresa" ADD CONSTRAINT "usuario_empresa_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_empresa" ADD CONSTRAINT "usuario_empresa_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_empresa_activa_id_fkey" FOREIGN KEY ("empresa_activa_id") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tokens_usuario" ADD CONSTRAINT "tokens_usuario_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECKs (recuerda: NULL pasa un CHECK, por eso NOT NULL ya está arriba)
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_email_minusculas_chk" CHECK ("email" = lower("email"));
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_intentos_chk" CHECK ("intentos_fallidos" >= 0);
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_expira_chk" CHECK ("expira_en" > "created_at");
ALTER TABLE "tokens_usuario" ADD CONSTRAINT "tokens_usuario_expira_chk" CHECK ("expira_en" > "created_at");
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_accion_chk" CHECK (length(trim("accion")) > 0);

-- PERMISOS: primero quitamos todo y damos solo lo necesario (mínimo privilegio)
REVOKE ALL ON "usuarios", "usuario_empresa", "sesiones", "tokens_usuario", "auditoria" FROM nomina_app;
GRANT SELECT, INSERT, UPDATE ON "usuarios", "usuario_empresa", "sesiones", "tokens_usuario" TO nomina_app;
GRANT SELECT, INSERT ON "auditoria" TO nomina_app;  -- sin UPDATE ni DELETE

-- RLS usuario_empresa: mis filas O las de la empresa activa
ALTER TABLE "usuario_empresa" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "usuario_empresa" FORCE ROW LEVEL SECURITY;
CREATE POLICY "usuario_empresa_acceso" ON "usuario_empresa" TO nomina_app
  USING (
    "usuario_id" = NULLIF(current_setting('app.usuario_id', true), '')::uuid
    OR "empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid
  )
  WITH CHECK (
    "usuario_id" = NULLIF(current_setting('app.usuario_id', true), '')::uuid
    OR "empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid
  );

-- RLS auditoria: leer solo la empresa activa; insertar en la empresa activa o sin empresa
ALTER TABLE "auditoria" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "auditoria" FORCE ROW LEVEL SECURITY;
CREATE POLICY "auditoria_leer" ON "auditoria" FOR SELECT TO nomina_app
  USING ("empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid);
CREATE POLICY "auditoria_insertar" ON "auditoria" FOR INSERT TO nomina_app
  WITH CHECK (
    "empresa_id" IS NULL
    OR "empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid
  );

-- Candado extra: ni siquiera el dueño (nomina_migrator) puede editar o borrar la auditoría
CREATE FUNCTION "auditoria_inmutable"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La auditoría es de solo inserción';
END;
$$;
CREATE TRIGGER "auditoria_no_update_delete"
  BEFORE UPDATE OR DELETE ON "auditoria"
  FOR EACH ROW EXECUTE FUNCTION "auditoria_inmutable"();