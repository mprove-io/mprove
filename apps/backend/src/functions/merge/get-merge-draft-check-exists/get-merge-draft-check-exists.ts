import { Result } from '@praha/byethrow';
import { and, eq, isNotNull, type SQL, sql } from 'drizzle-orm';
import {
  type MergeDraftFileEnt,
  type MergeDraftFileTab,
  mergeDraftFilesTable as rows
} from '#backend/drizzle/postgres/tables/merge-draft-files';
import {
  mergeDraftsTable as drafts,
  type MergeDraftEnt,
  type MergeDraftTab
} from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { MergeDraftApi } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { MergeDraftFileApi } from '#common/types/backend/parts/merge-draft/merge-draft-file-api';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';

export type GetMergeDraftCheckExistsOutput = {
  apiMergeDraft: MergeDraftApi;
  files: MergeFile[];
  edits: MergeEdit[];
};

const loadValues = [
  'metadata',
  'header',
  'validate',
  'refresh',
  'commit'
] as const;

export async function getMergeDraftCheckExists(item: {
  db: DbService;
  context: MergeContext;
  revision?: string;
  allowCreate?: boolean;
  path?: string;
  load?: (typeof loadValues)[number];
}): Result.ResultAsync<
  GetMergeDraftCheckExistsOutput,
  GetMergeDraftCheckExistsError
> {
  let { db, context, revision, allowCreate, path, load = 'metadata' } = item;

  // Writers always advance or lock the parent before touching file rows.
  return db.drizzle.transaction(async tx => {
    let [mergeDraftEnt]: MergeDraftEnt[] = await tx
      .select()
      .from(drafts)
      .where(eq(drafts.mergeDraftFullId, context.mergeDraftFullId))
      .for('share');

    if (isUndefined(mergeDraftEnt)) {
      return allowCreate
        ? Result.succeed(undefined)
        : Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
    }

    let mergeDraft: MergeDraftTab = db.mergeDrafts.entToTabUnwrap({
      ent: mergeDraftEnt
    });

    if (!allowCreate && mergeDraft.isPull !== context.isPull) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
    }

    if (isDefined(revision) && mergeDraft.revision !== revision) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
    }

    let files: MergeFile[] = [];

    let edits: MergeEdit[] = [];

    let metadata: MergeDraftFileApi[] = [];

    let identity: SQL = eq(rows.mergeDraftFullId, context.mergeDraftFullId);

    if (isDefined(path) || load === 'validate' || load === 'refresh') {
      let mergeDraftFileEnts: MergeDraftFileEnt[] = await tx
        .select()
        .from(rows)
        .where(
          and(
            identity,
            isDefined(path) ? eq(rows.path, path) : undefined,
            load === 'refresh' ? isNotNull(rows.choice) : undefined
          )
        )
        .orderBy(rows.path);

      if (isDefined(path) && mergeDraftFileEnts.length === 0) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
      }

      let isAnyFileUnresolved: boolean = mergeDraftFileEnts.some(
        x => x.isUnresolved
      );

      if (load === 'validate' && isAnyFileUnresolved) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_UNRESOLVED' });
      }

      mergeDraftFileEnts.forEach(mergeDraftFileEnt => {
        let file: MergeDraftFileTab = db.mergeDraftFiles.entToTabUnwrap({
          ent: mergeDraftFileEnt
        });

        files.push({
          path: file.path,
          isConflict: file.isConflict,
          target: file.target ?? undefined,
          source: file.source ?? undefined,
          initial: file.initial ?? undefined
        });

        if (isDefined(file.choice)) {
          edits.push({
            path: file.path,
            choice: file.choice,
            content: file.content ?? undefined
          });
        }
      });
    } else if (load !== 'header') {
      metadata = await tx
        .select({
          path: rows.path,
          isConflict: rows.isConflict,
          isInitialChange: rows.isInitialChange,
          isUnresolved: rows.isUnresolved,
          choice: rows.choice,
          hasTarget: sql<boolean>`${rows.target} is not null`,
          hasInitial: sql<boolean>`${rows.initial} is not null`
        })
        .from(rows)
        .where(identity)
        .orderBy(rows.path)
        .then(xs =>
          xs.map(x => ({
            ...x,
            choice: x.choice ?? undefined,
            isChanged: x.isInitialChange || isDefined(x.choice)
          }))
        );

      if (load === 'commit') {
        if (metadata.some(file => file.isUnresolved)) {
          return Result.fail({ code: 'BACKEND_MERGE_DRAFT_UNRESOLVED' });
        }

        edits = await tx
          .select({
            path: rows.path,
            choice: rows.choice,
            content: rows.content
          })
          .from(rows)
          .where(and(identity, isNotNull(rows.choice)));
      }
    }

    let apiMergeDraft: MergeDraftApi = {
      targetCommit: mergeDraft.targetCommit,
      sourceCommit: mergeDraft.sourceCommit,
      sourceBranchId: mergeDraft.sourceBranchId,
      isSourceRemote: mergeDraft.isSourceRemote,
      revision: mergeDraft.revision,
      isPull: mergeDraft.isPull,
      isStale: mergeDraft.isStale,
      message: mergeDraft.message,
      notice: mergeDraft.notice ?? undefined,
      files: metadata,
      errors: mergeDraft.errors ?? undefined
    };

    return Result.succeed({
      apiMergeDraft: apiMergeDraft,
      files: files,
      edits: edits
    });
  });
}
