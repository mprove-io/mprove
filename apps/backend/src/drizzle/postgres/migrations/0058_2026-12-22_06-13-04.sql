CREATE TABLE IF NOT EXISTS "merge_draft_files" (
	"merge_draft_file_full_id" varchar(64) PRIMARY KEY NOT NULL,
	"merge_draft_full_id" varchar(64) NOT NULL,
	"path" text NOT NULL,
	"is_conflict" boolean NOT NULL,
	"is_initial_change" boolean NOT NULL,
	"is_unresolved" boolean NOT NULL,
	"target" json,
	"source" json,
	"initial" json,
	"choice" text,
	"content" text,
	"server_ts" bigint NOT NULL
);
--> statement-breakpoint
ALTER TABLE "merge_drafts" ADD COLUMN "target_commit" varchar(64) NOT NULL;--> statement-breakpoint
ALTER TABLE "merge_drafts" ADD COLUMN "is_pull" boolean NOT NULL;--> statement-breakpoint
ALTER TABLE "merge_drafts" ADD COLUMN "is_stale" boolean NOT NULL;--> statement-breakpoint
ALTER TABLE "merge_drafts" ADD COLUMN "message" text NOT NULL;--> statement-breakpoint
ALTER TABLE "merge_drafts" ADD COLUMN "notice" text;--> statement-breakpoint
ALTER TABLE "merge_drafts" ADD COLUMN "errors" json;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uidx_merge_draft_files_draft_path" ON "merge_draft_files" USING btree ("merge_draft_full_id","path");--> statement-breakpoint
ALTER TABLE "merge_drafts" DROP COLUMN IF EXISTS "data";