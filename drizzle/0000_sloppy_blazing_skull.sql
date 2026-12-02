CREATE TABLE IF NOT EXISTS "curriculum" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"nome_completo" text NOT NULL,
	"email" text NOT NULL,
	"telefone" text,
	"resumo_profissional" text,
	"experiencias" jsonb DEFAULT '[]'::jsonb,
	"educacao" jsonb DEFAULT '[]'::jsonb,
	"habilidades" jsonb DEFAULT '[]'::jsonb,
	"idiomas" jsonb DEFAULT '[]'::jsonb,
	"formacao_academica" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "matches" (
	"id" text PRIMARY KEY NOT NULL,
	"vaga_id" text NOT NULL,
	"curriculo_id" text NOT NULL,
	"score" integer NOT NULL,
	"justificativa" text NOT NULL,
	"gaps" jsonb DEFAULT '[]'::jsonb,
	"skills_match" jsonb DEFAULT '[]'::jsonb,
	"analisado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vagas" (
	"id" text PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"empresa" text NOT NULL,
	"descricao" text NOT NULL,
	"local" text NOT NULL,
	"tipo_contrato" text NOT NULL,
	"senioridade" text NOT NULL,
	"url_apply" text NOT NULL,
	"source" text NOT NULL,
	"data_postagem" timestamp NOT NULL,
	"salary_range" text,
	"keywords" jsonb DEFAULT '[]'::jsonb,
	"location" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "matches" ADD CONSTRAINT "matches_vaga_id_vagas_id_fk" FOREIGN KEY ("vaga_id") REFERENCES "public"."vagas"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "matches" ADD CONSTRAINT "matches_curriculo_id_curriculum_id_fk" FOREIGN KEY ("curriculo_id") REFERENCES "public"."curriculum"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "curriculum_user_id_idx" ON "curriculum" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "matches_vaga_id_idx" ON "matches" USING btree ("vaga_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "matches_curriculo_id_idx" ON "matches" USING btree ("curriculo_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "matches_vaga_curriculo_idx" ON "matches" USING btree ("vaga_id","curriculo_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "vagas_source_idx" ON "vagas" USING btree ("source");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "vagas_senioridade_idx" ON "vagas" USING btree ("senioridade");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "vagas_data_postagem_idx" ON "vagas" USING btree ("data_postagem");