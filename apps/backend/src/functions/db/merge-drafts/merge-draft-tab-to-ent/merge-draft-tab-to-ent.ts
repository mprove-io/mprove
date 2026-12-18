import { Result } from '@praha/byethrow';
import type {
  MergeDraftEnt,
  MergeDraftTab
} from '#backend/drizzle/postgres/tables/merge-drafts';
import { makeMergeDraftFullId } from '#backend/functions/db/merge-drafts/make-merge-draft-full-id/make-merge-draft-full-id';

export function mergeDraftTabToEnt(item: {
  tab: MergeDraftTab;
}): Result.Result<MergeDraftEnt, never> {
  let { tab } = item;

  let mergeDraftEnt: MergeDraftEnt = {
    ...tab,
    mergeDraftFullId: makeMergeDraftFullId({
      projectId: tab.projectId,
      targetRepoId: tab.targetRepoId,
      targetBranchId: tab.targetBranchId,
      sourceRepoId: tab.sourceRepoId,
      sourceBranchId: tab.sourceBranchId,
      isSourceRemote: tab.isSourceRemote,
      userId: tab.userId
    })
  };

  return Result.succeed(mergeDraftEnt);
}
