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
import { projectTabToBaseProject } from '#backend/functions/db/projects/project-tab-to-base-project/project-tab-to-base-project';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { handleMergeDraftFailure } from '#backend/functions/merge/handle-merge-draft-failure/handle-merge-draft-failure';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';
import type { MergeDraftApi } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { MergeDraftFileApi } from '#common/types/backend/parts/merge-draft/merge-draft-file-api';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';
import type { ToDiskMergeSnapshotOutput } from '#common/types/disk/routes/repos/merge-snapshot/merge-snapshot-output';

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

export async function getMergeDraftCheckExists(
  item: {
    db: DbService;
    context: MergeContext;
    revision?: string;
    allowCreate?: boolean;
  } & (
    | { load: 'header'; path?: never; rpcService?: never; tabService?: never }
    | {
        load?: (typeof loadValues)[number];
        path?: string;
        rpcService: RpcService;
        tabService: TabService;
      }
  )
): Result.ResultAsync<
  GetMergeDraftCheckExistsOutput,
  GetMergeDraftCheckExistsError
> {
  let {
    db,
    context,
    revision,
    allowCreate,
    path,
    load = 'metadata',
    rpcService,
    tabService
  } = item;

  let result: Result.Result<
    GetMergeDraftCheckExistsOutput,
    GetMergeDraftCheckExistsError
  > = await db.drizzle.transaction(async tx => {
    let [mergeDraftEnt]: MergeDraftEnt[] = await tx
      .select()
      .from(drafts)
      .where(eq(drafts.mergeDraftFullId, context.mergeDraftFullId));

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

    let isUnresolved = false;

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

      isUnresolved =
        load === 'validate' && mergeDraftFileEnts.some(x => x.isUnresolved);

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

      isUnresolved =
        load === 'commit' && metadata.some(file => file.isUnresolved);

      if (load === 'commit' && !isUnresolved) {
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

    // File changes and the new revision commit together. Reject mixed reads.
    if (load !== 'header') {
      let current: { revision: string } =
        await tx.query.mergeDraftsTable.findFirst({
          columns: { revision: true },
          where: eq(drafts.mergeDraftFullId, context.mergeDraftFullId)
        });

      if (isUndefined(current)) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
      }

      if (current.revision !== mergeDraft.revision) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
      }

      if (isUnresolved) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_UNRESOLVED' });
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

  if (
    Result.isFailure(result) ||
    !result.value ||
    load === 'refresh' ||
    load === 'commit'
  ) {
    return result;
  }

  let { files, apiMergeDraft } = result.value;

  if (isDefined(path) ? files.length > 0 : load === 'header') {
    return result;
  }

  let snapshot: Result.Result<ToDiskMergeSnapshotOutput, SendToDiskError> =
    await rpcService.sendToDisk({
      request: {
        operation: 'mergeSnapshot',
        traceId: context.traceId,
        input: {
          baseProject: projectTabToBaseProject({
            project: context.project,
            tabService: tabService
          }),
          repoId: context.branch.repoId,
          target: apiMergeDraft.targetCommit,
          source: apiMergeDraft.sourceCommit,
          action: isDefined(path)
            ? { kind: 'file', path: path }
            : load === 'validate'
              ? { kind: 'validate', excludePaths: files.map(file => file.path) }
              : { kind: 'list' }
        }
      }
    });

  if (Result.isFailure(snapshot)) {
    return handleMergeDraftFailure({
      db: db,
      mergeDraftFullId: context.mergeDraftFullId,
      revision: apiMergeDraft.revision,
      error: snapshot.error
    });
  }

  if (isDefined(path) && snapshot.value.files.length === 0) {
    return Result.fail({ code: 'BACKEND_INVALID_REQUEST', displayData: [] });
  }

  if (isDefined(path) || load === 'validate') {
    result.value.files = files
      .concat(snapshot.value.files)
      .sort((a, b) => a.path.localeCompare(b.path));
  } else {
    let stored: Set<string> = new Set(
      apiMergeDraft.files.map(file => file.path)
    );

    let { targetPaths, sourceOnlyPaths } = snapshot.value;

    [
      { paths: targetPaths, hasTarget: true },
      { paths: sourceOnlyPaths, hasTarget: false }
    ].forEach(({ paths, hasTarget }) => {
      paths.forEach(filePath => {
        if (!stored.has(filePath)) {
          apiMergeDraft.files.push({
            path: filePath,
            isConflict: false,
            isInitialChange: false,
            isChanged: false,
            isUnresolved: false,
            hasInitial: hasTarget,
            hasTarget: hasTarget
          });
        }
      });
    });

    apiMergeDraft.files.sort((a, b) => a.path.localeCompare(b.path));
  }

  return result;
}
