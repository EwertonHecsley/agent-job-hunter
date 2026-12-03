CREATE TABLE IF NOT EXISTS "search_history" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"keyword" text NOT NULL,
	"location" text,
	"company" text,
	"remote" integer DEFAULT 0 NOT NULL,
	"seniority" text,
	"date_posted" text,
	"result_count" integer DEFAULT 0 NOT NULL,
	"searched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "search_history_user_id_idx" ON "search_history" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "search_history_searched_at_idx" ON "search_history" USING btree ("searched_at");