import { createHash } from 'node:crypto';
import { Result } from '@praha/byethrow';
import type {
  MergeDraftFileEnt,
  MergeDraftFileTab
} from '#backend/drizzle/postgres/tables/merge-draft-files';

export function mergeDraftFileTabToEnt(item: {
  tab: MergeDraftFileTab;
}): Result.Result<MergeDraftFileEnt, never> {
  let { tab } = item;

  let mergeDraftFileEnt: MergeDraftFileEnt = {
    ...tab,
    mergeDraftFileFullId: createHash('sha256')
      .update(JSON.stringify([tab.mergeDraftFullId, tab.path]))
      .digest('hex')
  };

  return Result.succeed(mergeDraftFileEnt);
}
