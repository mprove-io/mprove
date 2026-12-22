import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import {
  bigint,
  boolean,
  json,
  pgTable,
  text,
  uniqueIndex,
  varchar
} from 'drizzle-orm/pg-core';
import type { MergeChoice } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeVersion } from '#common/types/disk/parts/repo/merge-version';

export const mergeDraftFilesTable = pgTable(
  'merge_draft_files',
  {
    mergeDraftFileFullId: varchar('merge_draft_file_full_id', { length: 64 })
      .notNull()
      .primaryKey(),
    mergeDraftFullId: varchar('merge_draft_full_id', { length: 64 }).notNull(),
    path: text('path').notNull(),
    isConflict: boolean('is_conflict').notNull(),
    isInitialChange: boolean('is_initial_change').notNull(),
    isUnresolved: boolean('is_unresolved').notNull(),
    target: json('target').$type<MergeVersion>(),
    source: json('source').$type<MergeVersion>(),
    initial: json('initial').$type<MergeVersion>(),
    choice: text('choice').$type<MergeChoice>(),
    content: text('content'),
    serverTs: bigint('server_ts', { mode: 'number' }).notNull()
  },
  table => [
    uniqueIndex('uidx_merge_draft_files_draft_path').on(
      table.mergeDraftFullId,
      table.path
    )
  ]
);

export type MergeDraftFileEnt = InferSelectModel<typeof mergeDraftFilesTable>;

export type MergeDraftFileEntIns = InferInsertModel<
  typeof mergeDraftFilesTable
>;

export type MergeDraftFileTab = Omit<MergeDraftFileEnt, 'mergeDraftFileFullId'>;
