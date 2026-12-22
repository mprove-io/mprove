import { Result } from '@praha/byethrow';
import type {
  MergeDraftEnt,
  MergeDraftTab
} from '#backend/drizzle/postgres/tables/merge-drafts';

export function mergeDraftEntToTab(item: {
  ent: MergeDraftEnt;
}): Result.Result<MergeDraftTab, never> {
  let { ent } = item;

  let mergeDraft: MergeDraftTab = {
    projectId: ent.projectId,
    targetRepoId: ent.targetRepoId,
    targetBranchId: ent.targetBranchId,
    targetCommit: ent.targetCommit,
    sourceRepoId: ent.sourceRepoId,
    sourceBranchId: ent.sourceBranchId,
    isSourceRemote: ent.isSourceRemote,
    userId: ent.userId,
    sourceCommit: ent.sourceCommit,
    revision: ent.revision,
    isPull: ent.isPull,
    isStale: ent.isStale,
    message: ent.message,
    notice: ent.notice,
    errors: ent.errors,
    serverTs: ent.serverTs
  };

  return Result.succeed(mergeDraft);
}
