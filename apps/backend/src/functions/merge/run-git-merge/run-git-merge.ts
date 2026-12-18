import { Result } from '@praha/byethrow';
import { and, eq, ne, or, type SQL, sql } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import { projectTabToBaseProject } from '#backend/functions/db/projects/project-tab-to-base-project/project-tab-to-base-project';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { reapplyMergeEdits } from '#backend/functions/merge/run-git-merge/reapply-merge-edits/reapply-merge-edits';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { RunGitMergeError } from '#backend/types/function-errors/run-git-merge-error';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { makeId } from '#common/functions/make-id/make-id';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { MergeDraftData } from '#common/types/disk/parts/repo/merge-draft-data';
import type { ToDiskMergeRepoOutput } from '#common/types/disk/routes/repos/merge-repo/merge-repo-output';

const mergeActionValues = ['resume', 'refresh', 'commit'] as const;

type DraftSnapshot = {
  mergeDraftFullId: string;
  sourceCommit: string;
  revision: string;
};

export type RunGitMergeOutput =
  | Extract<ToDiskMergeRepoOutput, { kind: 'completed' }>
  | { kind: 'preview'; mergeDraft: MergeDraft }
  | { kind: 'integrated' };

export async function runGitMerge(item: {
  db: DbService;
  tabService: TabService;
  rpcService: RpcService;
  context: MergeContext;
  action: (typeof mergeActionValues)[number];
  revision?: string;
}): Result.ResultAsync<RunGitMergeOutput, RunGitMergeError> {
  let { db, tabService, rpcService, context, action, revision } = item;

  let {
    branch: targetBranch,
    sourceRepoId,
    sourceBranchId,
    isSourceRemote,
    mergeDraftFullId
  } = context;

  let draftResult: Result.Result<MergeDraft, GetMergeDraftCheckExistsError> =
    await getMergeDraftCheckExists({
      db: db,
      context: context,
      revision: revision,
      allowCreate: action === 'resume',
      requireResolved: action === 'commit'
    });

  if (Result.isFailure(draftResult)) {
    return draftResult;
  }

  let current: MergeDraft = draftResult.value;

  // Use the owner's checked revision even if a save lands before this query.
  let targetScope: SQL = and(
    eq(drafts.projectId, targetBranch.projectId),
    eq(drafts.targetRepoId, targetBranch.repoId),
    eq(drafts.targetBranchId, targetBranch.branchId),
    ne(drafts.mergeDraftFullId, mergeDraftFullId)
  );

  let snapshots: DraftSnapshot[] = await db.drizzle
    .select({
      mergeDraftFullId: drafts.mergeDraftFullId,
      sourceCommit: drafts.sourceCommit,
      revision: drafts.revision
    })
    .from(drafts)
    .where(targetScope);

  if (isDefined(current)) {
    snapshots.push({
      mergeDraftFullId: mergeDraftFullId,
      sourceCommit: current.data.source,
      revision: current.revision
    });
  }

  let input = {
    draftSources: [
      ...new Set(snapshots.map(snapshot => snapshot.sourceCommit))
    ],
    baseProject: projectTabToBaseProject({
      tabService: tabService,
      project: context.project
    }),
    repoId: targetBranch.repoId,
    branch: targetBranch.branchId
  };

  let mergeInput = {
    ...input,
    theirBranch: sourceBranchId,
    isTheirBranchRemote: isSourceRemote
  };

  let diskResult: Result.Result<ToDiskMergeRepoOutput, SendToDiskError>;

  if (current) {
    diskResult =
      action === 'commit'
        ? await rpcService.sendToDisk({
            request: {
              operation: 'commitMerge',
              traceId: context.traceId,
              input: {
                ...mergeInput,
                userAlias: context.user.alias,
                target: current.data.target,
                source: current.data.source,
                edits: current.data.edits,
                message: current.data.message
              }
            }
          })
        : await rpcService.sendToDisk({
            request: {
              operation: 'previewMerge',
              traceId: context.traceId,
              input: mergeInput
            }
          });

    if (Result.isFailure(diskResult)) {
      return diskResult;
    }

    if (diskResult.value.integratedSources.includes(current.data.source)) {
      current = undefined;
    }
  }

  // Only a new user initiation may merge commits beyond a retired draft.
  if (!current && action === 'resume') {
    diskResult = context.isPull
      ? await rpcService.sendToDisk({
          request: {
            operation: 'pullRepo',
            traceId: context.traceId,
            input: { ...input, userAlias: context.user.alias }
          }
        })
      : await rpcService.sendToDisk({
          request: {
            operation: 'mergeRepo',
            traceId: context.traceId,
            input: {
              ...mergeInput,
              userAlias: context.user.alias
            }
          }
        });
  }

  if (Result.isFailure(diskResult)) {
    return diskResult;
  }

  let integrated: string[] = diskResult.value.integratedSources;

  let retired: DraftSnapshot[] = snapshots.filter(snapshot =>
    integrated.includes(snapshot.sourceCommit)
  );

  if (retired.length > 0) {
    // A successful Git operation must never remove edits saved during the RPC.
    let deletedEnts: { mergeDraftFullId: string }[] = await db.drizzle
      .delete(drafts)
      .where(
        or(
          ...retired.map(snapshot =>
            and(
              eq(drafts.mergeDraftFullId, snapshot.mergeDraftFullId),
              eq(drafts.revision, snapshot.revision)
            )
          )
        )
      )
      .returning({ mergeDraftFullId: drafts.mergeDraftFullId });

    if (action === 'refresh' && !current) {
      if (
        deletedEnts.findIndex(x => x.mergeDraftFullId === mergeDraftFullId) < 0
      ) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
      }

      return Result.succeed({ kind: 'integrated' });
    }
  }

  if (diskResult.value.kind === 'completed') {
    return Result.succeed(diskResult.value);
  }

  let data: MergeDraftData = {
    ...diskResult.value.mergeDraft,
    branch: sourceBranchId,
    isRemote: isSourceRemote,
    isPull: current?.data.isPull ?? context.isPull,
    edits: [],
    isStale: false
  };

  if (current && action !== 'refresh') {
    let isStale =
      current.data.target !== data.target ||
      current.data.source !== data.source;

    if (current.data.isStale !== isStale) {
      current.data.isStale = isStale;

      let updatedEnts: { mergeDraftFullId: string }[] = await db.drizzle
        .update(drafts)
        .set({
          data: sql`jsonb_set(${drafts.data}, '{isStale}', to_jsonb(${isStale}::boolean))`,
          serverTs: makeTsNumber()
        })
        .where(
          and(
            eq(drafts.mergeDraftFullId, mergeDraftFullId),
            eq(drafts.revision, current.revision)
          )
        )
        .returning({ mergeDraftFullId: drafts.mergeDraftFullId });

      if (!updatedEnts.length) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
      }
    }

    return Result.succeed({ kind: 'preview', mergeDraft: current });
  }

  if (current) {
    reapplyMergeEdits({ current: current.data, draft: data });
  }

  let nextRevision: string = makeId();

  let serverTs: number = makeTsNumber();

  let savedEnts: { mergeDraftFullId: string }[] = current
    ? await db.drizzle
        .update(drafts)
        .set({
          revision: nextRevision,
          data: data,
          sourceCommit: data.source,
          serverTs: serverTs
        })
        .where(
          and(
            eq(drafts.mergeDraftFullId, mergeDraftFullId),
            eq(drafts.revision, current.revision)
          )
        )
        .returning({ mergeDraftFullId: drafts.mergeDraftFullId })
    : await db.drizzle
        .insert(drafts)
        .values({
          mergeDraftFullId: mergeDraftFullId,
          projectId: targetBranch.projectId,
          targetRepoId: targetBranch.repoId,
          targetBranchId: targetBranch.branchId,
          sourceRepoId: sourceRepoId,
          sourceBranchId: sourceBranchId,
          isSourceRemote: isSourceRemote,
          userId: context.user.userId,
          sourceCommit: data.source,
          revision: nextRevision,
          data: data,
          serverTs: serverTs
        })
        .onConflictDoNothing()
        .returning({ mergeDraftFullId: drafts.mergeDraftFullId });

  if (!savedEnts.length) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({
    kind: 'preview',
    mergeDraft: { revision: nextRevision, data: data }
  });
}
