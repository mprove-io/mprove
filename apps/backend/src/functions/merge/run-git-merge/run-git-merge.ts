import { Result } from '@praha/byethrow';
import { and, eq, ne } from 'drizzle-orm';
import type { MergeDraftFileTab } from '#backend/drizzle/postgres/tables/merge-draft-files';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import { deleteMergeDrafts } from '#backend/functions/db/merge-drafts/delete-merge-drafts/delete-merge-drafts';
import { writeMergeDraft } from '#backend/functions/db/merge-drafts/write-merge-draft/write-merge-draft';
import { projectTabToBaseProject } from '#backend/functions/db/projects/project-tab-to-base-project/project-tab-to-base-project';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import {
  type GetMergeDraftCheckExistsOutput,
  getMergeDraftCheckExists
} from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { handleMergeDraftFailure } from '#backend/functions/merge/handle-merge-draft-failure/handle-merge-draft-failure';
import { reapplyMergeEdits } from '#backend/functions/merge/run-git-merge/reapply-merge-edits/reapply-merge-edits';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { RunGitMergeError } from '#backend/types/function-errors/run-git-merge-error';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isMergeChange } from '#common/functions/is-merge-change/is-merge-change';
import { makeId } from '#common/functions/make-id/make-id';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';
import type { MergeDraftApi } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { ToDiskMergeRepoOutput } from '#common/types/disk/routes/repos/merge-repo/merge-repo-output';

type DraftSnapshot = {
  mergeDraftFullId: string;
  sourceCommit: string;
  revision: string;
};

const mergeActionValues = ['resume', 'get', 'refresh', 'commit'] as const;

export type RunGitMergeOutput =
  | Extract<ToDiskMergeRepoOutput, { kind: 'completed' }>
  | { kind: 'preview'; mergeDraft: MergeDraftApi };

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

  let draftResult: Result.Result<
    GetMergeDraftCheckExistsOutput,
    GetMergeDraftCheckExistsError
  > = await getMergeDraftCheckExists({
    db: db,
    rpcService: rpcService,
    tabService: tabService,
    context: context,
    revision: revision,
    allowCreate: action === 'resume',
    load: action === 'resume' || action === 'get' ? 'header' : action
  });

  if (Result.isFailure(draftResult)) {
    return draftResult;
  }

  let current: MergeDraftApi = draftResult.value?.apiMergeDraft;

  // Avoid loading every user's file contents for revision-guarded cleanup.
  let snapshots: DraftSnapshot[] = await db.drizzle
    .select({
      mergeDraftFullId: drafts.mergeDraftFullId,
      sourceCommit: drafts.sourceCommit,
      revision: drafts.revision
    })
    .from(drafts)
    .where(
      and(
        eq(drafts.projectId, targetBranch.projectId),
        eq(drafts.targetRepoId, targetBranch.repoId),
        eq(drafts.targetBranchId, targetBranch.branchId),
        ne(drafts.mergeDraftFullId, mergeDraftFullId)
      )
    );

  // Use the owner's checked revision even if a save lands before this query.
  if (isDefined(current)) {
    snapshots.push({
      mergeDraftFullId: mergeDraftFullId,
      sourceCommit: current.sourceCommit,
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
                target: current.targetCommit,
                source: current.sourceCommit,
                edits: draftResult.value.edits,
                message: current.message
              }
            }
          })
        : await rpcService.sendToDisk({
            request: {
              operation: 'previewMerge',
              traceId: context.traceId,
              input: {
                ...mergeInput,
                target: current.targetCommit,
                source: current.sourceCommit,
                editPaths: draftResult.value.edits.map(edit => edit.path)
              }
            }
          });

    if (Result.isFailure(diskResult)) {
      return handleMergeDraftFailure({
        db: db,
        mergeDraftFullId: mergeDraftFullId,
        revision: current.revision,
        error: diskResult.error
      });
    }
  } else {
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
    let deletedIds: string[] = await deleteMergeDrafts({
      db: db,
      snapshots: retired
    });

    let isCurrentRetired: boolean = retired.some(
      snapshot => snapshot.mergeDraftFullId === mergeDraftFullId
    );

    if (isCurrentRetired && diskResult.value.kind === 'preview') {
      if (deletedIds.indexOf(mergeDraftFullId) < 0) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
      }

      return Result.fail({
        code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST',
        reason: 'integrated'
      });
    }
  }

  if (diskResult.value.kind === 'completed') {
    return Result.succeed(diskResult.value);
  }

  let { target, source, files, message } = diskResult.value.mergeDraft;

  if (current && action !== 'refresh') {
    let isStale =
      current.targetCommit !== target || current.sourceCommit !== source;

    if (current.isStale !== isStale) {
      current.isStale = isStale;

      let isUpdated: boolean = await writeMergeDraft({
        db: db,
        mergeDraftFullId: mergeDraftFullId,
        change: {
          operation: 'update',
          revision: current.revision,
          values: { isStale: isStale }
        }
      });

      if (!isUpdated) {
        return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
      }
    }

    // Load the saved tree only after verifying the live branches and revision.
    let savedDraft: Result.Result<
      GetMergeDraftCheckExistsOutput,
      GetMergeDraftCheckExistsError
    > = await getMergeDraftCheckExists({
      db: db,
      rpcService: rpcService,
      tabService: tabService,
      context: context,
      revision: current.revision,
      allowCreate: action === 'resume'
    });

    if (Result.isFailure(savedDraft)) {
      return savedDraft;
    }

    if (!savedDraft.value) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
    }

    return Result.succeed({
      kind: 'preview',
      mergeDraft: savedDraft.value.apiMergeDraft
    });
  }

  let apiMergeDraft: MergeDraftApi = {
    targetCommit: target,
    sourceCommit: source,
    sourceBranchId: sourceBranchId,
    isSourceRemote: isSourceRemote,
    revision: makeId(),
    isPull: current?.isPull ?? context.isPull,
    isStale: false,
    message: message,
    files: []
  };

  let edits: MergeEdit[] = [];

  if (current) {
    reapplyMergeEdits({
      current: draftResult.value,
      draft: { apiMergeDraft: apiMergeDraft, files: files, edits: edits }
    });
  }

  let editByPath: Map<string, MergeEdit> = new Map(
    edits.map(edit => [edit.path, edit])
  );

  let serverTs: number = makeTsNumber();

  let mergeDraftFiles: MergeDraftFileTab[] = files.map(file => {
    let edit: MergeEdit = editByPath.get(file.path);

    return {
      mergeDraftFullId: mergeDraftFullId,
      path: file.path,
      isConflict: file.isConflict,
      isInitialChange: isMergeChange({ file: file }),
      isUnresolved: mergeFileState({ file: file, edit: edit }).isUnresolved,
      target: file.target ?? null,
      source: file.source ?? null,
      initial: file.initial ?? null,
      choice: edit?.choice ?? null,
      content: edit?.content ?? null,
      serverTs: serverTs
    };
  });

  apiMergeDraft.files = mergeDraftFiles.map(file => ({
    path: file.path,
    isConflict: file.isConflict,
    isInitialChange: file.isInitialChange,
    isChanged: file.isInitialChange || isDefined(file.choice),
    isUnresolved: file.isUnresolved,
    hasInitial: isDefined(file.initial),
    hasTarget: isDefined(file.target),
    choice: file.choice ?? undefined
  }));

  let storedFiles: MergeDraftFileTab[] = mergeDraftFiles.filter(
    file => file.isInitialChange || isDefined(file.choice)
  );

  let isSaved: boolean = await writeMergeDraft({
    db: db,
    mergeDraftFullId: mergeDraftFullId,
    change: current
      ? {
          operation: 'update',
          revision: current.revision,
          mergeDraftFiles: storedFiles,
          values: {
            revision: apiMergeDraft.revision,
            targetCommit: target,
            sourceCommit: source,
            isStale: false,
            message: apiMergeDraft.message,
            notice: apiMergeDraft.notice ?? null,
            errors: null
          }
        }
      : {
          operation: 'insert',
          mergeDraftFiles: storedFiles,
          mergeDraft: {
            sourceBranchId: sourceBranchId,
            isSourceRemote: isSourceRemote,
            targetCommit: target,
            sourceCommit: source,
            revision: apiMergeDraft.revision,
            isPull: apiMergeDraft.isPull,
            isStale: false,
            message: apiMergeDraft.message,
            projectId: targetBranch.projectId,
            targetRepoId: targetBranch.repoId,
            targetBranchId: targetBranch.branchId,
            sourceRepoId: sourceRepoId,
            userId: context.user.userId,
            notice: null,
            errors: null,
            serverTs: serverTs
          }
        }
  });

  if (!isSaved) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({
    kind: 'preview',
    mergeDraft: apiMergeDraft
  });
}
