import { Result } from '@praha/byethrow';
import type {
  MergeDraftFileEnt,
  MergeDraftFileTab
} from '#backend/drizzle/postgres/tables/merge-draft-files';

export function mergeDraftFileEntToTab(item: {
  ent: MergeDraftFileEnt;
}): Result.Result<MergeDraftFileTab, never> {
  let { mergeDraftFileFullId: _, ...mergeDraftFile } = item.ent;

  return Result.succeed(mergeDraftFile);
}
