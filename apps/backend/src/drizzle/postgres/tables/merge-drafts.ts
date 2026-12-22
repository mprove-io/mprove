import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  json,
  pgTable,
  text,
  uniqueIndex,
  varchar
} from 'drizzle-orm/pg-core';
import type { BmlError } from '#common/types/blockml/diagnostics/bml-error';

export const mergeDraftsTable = pgTable(
  'merge_drafts',
  {
    mergeDraftFullId: varchar('merge_draft_full_id', { length: 64 })
      .notNull()
      .primaryKey(),
    projectId: varchar('project_id', { length: 32 }).notNull(),
    targetRepoId: varchar('target_repo_id', { length: 32 }).notNull(),
    targetBranchId: varchar('target_branch_id', { length: 32 }).notNull(),
    targetCommit: varchar('target_commit', { length: 64 }).notNull(),
    sourceRepoId: varchar('source_repo_id', { length: 32 }).notNull(),
    sourceBranchId: varchar('source_branch_id', { length: 32 }).notNull(),
    isSourceRemote: boolean('is_source_remote').notNull(),
    userId: varchar('user_id', { length: 32 }).notNull(),
    sourceCommit: varchar('source_commit', { length: 64 }).notNull(),
    revision: varchar('revision', { length: 32 }).notNull(),
    isPull: boolean('is_pull').notNull(),
    isStale: boolean('is_stale').notNull(),
    message: text('message').notNull(),
    notice: text('notice'),
    errors: json('errors').$type<BmlError[]>(),
    serverTs: bigint('server_ts', { mode: 'number' }).notNull()
  },
  table => [
    index('idx_merge_drafts_project_id').on(table.projectId),
    index('idx_merge_drafts_target_repo_id').on(table.targetRepoId),
    index('idx_merge_drafts_source_repo_id').on(table.sourceRepoId),
    index('idx_merge_drafts_user_id').on(table.userId),
    index('idx_merge_drafts_server_ts').on(table.serverTs),
    index('idx_merge_drafts_project_source_repo_branch').on(
      table.projectId,
      table.sourceRepoId,
      table.sourceBranchId
    ),
    uniqueIndex('uidx_merge_drafts_project_target_source_remote_user').on(
      table.projectId,
      table.targetRepoId,
      table.targetBranchId,
      table.sourceRepoId,
      table.sourceBranchId,
      table.isSourceRemote,
      table.userId
    )
  ]
);

export type MergeDraftEnt = InferSelectModel<typeof mergeDraftsTable>;

export type MergeDraftEntIns = InferInsertModel<typeof mergeDraftsTable>;

export type MergeDraftTab = Omit<MergeDraftEnt, 'mergeDraftFullId'>;
