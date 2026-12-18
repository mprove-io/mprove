CREATE TABLE IF NOT EXISTS "merge_drafts" (
	"merge_draft_full_id" varchar(64) PRIMARY KEY NOT NULL,
	"project_id" varchar(32) NOT NULL,
	"target_repo_id" varchar(32) NOT NULL,
	"target_branch_id" varchar(32) NOT NULL,
	"source_repo_id" varchar(32) NOT NULL,
	"source_branch_id" varchar(32) NOT NULL,
	"is_source_remote" boolean NOT NULL,
	"user_id" varchar(32) NOT NULL,
	"source_commit" varchar(64) NOT NULL,
	"repo_snapshot" jsonb NOT NULL,
	"server_ts" bigint NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_merge_drafts_project_id" ON "merge_drafts" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_merge_drafts_target_repo_id" ON "merge_drafts" USING btree ("target_repo_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_merge_drafts_source_repo_id" ON "merge_drafts" USING btree ("source_repo_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_merge_drafts_user_id" ON "merge_drafts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_merge_drafts_server_ts" ON "merge_drafts" USING btree ("server_ts");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_merge_drafts_project_source_repo_branch" ON "merge_drafts" USING btree ("project_id","source_repo_id","source_branch_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uidx_merge_drafts_project_target_source_remote_user" ON "merge_drafts" USING btree ("project_id","target_repo_id","target_branch_id","source_repo_id","source_branch_id","is_source_remote","user_id");