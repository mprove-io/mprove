import { Result } from '@praha/byethrow';
import { and, eq, inArray, type SQL } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import { projectTabToBaseProject } from '#backend/functions/db/projects/project-tab-to-base-project/project-tab-to-base-project';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { reapplyMergeEdits } from '#backend/functions/merge/run-git-merge/reapply-merge-edits/reapply-merge-edits';
import { withLockedMergeDraft } from '#backend/functions/merge/with-locked-merge-draft/with-locked-merge-draft';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { RunGitMergeError } from '#backend/types/function-errors/run-git-merge-error';
import { makeId } from '#common/functions/make-id/make-id';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';
import type { MergeDraftData } from '#common/types/disk/parts/repo/merge-draft-data';
import type { ToDiskMergeRepoOutput } from '#common/types/disk/routes/repos/merge-repo/merge-repo-output';

const mergeActionValues = ['resume', 'refresh', 'commit'] as const;

export type RunGitMergeOutput =
  | Extract<ToDiskMergeRepoOutput, { kind: 'completed' }>
  | { kind: 'preview'; mergeDraft: MergeDraftData }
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

  return withLockedMergeDraft<RunGitMergeOutput, SendToDiskError>({
    db: db,
    context: context,
    revision: revision,
    allowCreate: action === 'resume',
    requireResolved: action === 'commit',
    run: async (current, tx, owner) => {
      let targetScope: SQL = and(
        eq(drafts.projectId, targetBranch.projectId),
        eq(drafts.targetRepoId, targetBranch.repoId),
        eq(drafts.targetBranchId, targetBranch.branchId)
      );

      let sourceEnts: { sourceCommit: string }[] = await tx
        .selectDistinct({ sourceCommit: drafts.sourceCommit })
        .from(drafts)
        .where(targetScope);

      let input = {
        draftSources: sourceEnts.map(x => x.sourceCommit),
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
                    target: current.target,
                    source: current.source,
                    edits: current.edits,
                    message: current.message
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

        if (diskResult.value.integratedSources.includes(current.source)) {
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

      if (integrated.length) {
        await tx
          .delete(drafts)
          .where(and(targetScope, inArray(drafts.sourceCommit, integrated)));
      }

      if (diskResult.value.kind === 'completed') {
        return Result.succeed(diskResult.value);
      }

      if (!current && action === 'refresh') {
        return Result.succeed({ kind: 'integrated' });
      }

      let draft: MergeDraftData = {
        ...diskResult.value.mergeDraft,
        branch: sourceBranchId,
        isRemote: isSourceRemote,
        isPull: current?.isPull ?? context.isPull,
        edits: [],
        revision: '',
        isStale: false
      };

      if (current && action !== 'refresh') {
        let isStale =
          current.target !== draft.target || current.source !== draft.source;

        if (current.isStale !== isStale) {
          current.isStale = isStale;

          await tx
            .update(drafts)
            .set({
              data: current,
              serverTs: makeTsNumber()
            })
            .where(owner);
        }

        return Result.succeed({ kind: 'preview', mergeDraft: current });
      }

      if (current) {
        reapplyMergeEdits({ current: current, draft: draft });
      }

      draft.revision = makeId();

      let serverTs: number = makeTsNumber();

      await tx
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
          sourceCommit: draft.source,
          data: draft,
          serverTs: serverTs
        })
        .onConflictDoUpdate({
          target: drafts.mergeDraftFullId,
          set: {
            data: draft,
            sourceCommit: draft.source,
            serverTs: serverTs
          }
        });

      return Result.succeed({ kind: 'preview', mergeDraft: draft });
    }
  });
}
