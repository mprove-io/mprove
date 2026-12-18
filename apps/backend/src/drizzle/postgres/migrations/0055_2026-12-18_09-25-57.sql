ALTER TABLE "merge_drafts" ADD COLUMN "data" jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "merge_drafts" DROP COLUMN IF EXISTS "repo_snapshot";