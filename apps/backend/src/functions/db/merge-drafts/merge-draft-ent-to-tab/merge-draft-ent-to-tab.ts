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
    sourceRepoId: ent.sourceRepoId,
    sourceBranchId: ent.sourceBranchId,
    isSourceRemote: ent.isSourceRemote,
    userId: ent.userId,
    sourceCommit: ent.sourceCommit,
    revision: ent.revision,
    data: ent.data,
    serverTs: ent.serverTs
  };

  return Result.succeed(mergeDraft);
}
