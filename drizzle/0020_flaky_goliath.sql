ALTER TABLE "zip_exports" ADD COLUMN "list_id" uuid;--> statement-breakpoint
ALTER TABLE "zip_exports" ADD COLUMN "file_base" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "zip_exports" ADD COLUMN "parts" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "zip_exports" ADD CONSTRAINT "zip_exports_list_id_favorite_lists_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."favorite_lists"("id") ON DELETE cascade ON UPDATE no action;