import { Result } from '@praha/byethrow';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { GetMergeDraftFileError } from '#backend/types/function-errors/get-merge-draft-file-error';
import type { ToBackendGetMergeDraftFileOutput } from '#common/types/backend/routes/repos/get-merge-draft-file/get-merge-draft-file-output';

export async function getMergeDraftFile(item: {
  db: DbService;
  rpcService: RpcService;
  tabService: TabService;
  context: MergeContext;
  revision: string;
  path: string;
}): Result.ResultAsync<
  ToBackendGetMergeDraftFileOutput,
  GetMergeDraftFileError
> {
  return Result.pipe(
    Result.succeed(item),
    Result.andThen(v =>
      getMergeDraftCheckExists({
        db: v.db,
        rpcService: v.rpcService,
        tabService: v.tabService,
        context: v.context,
        revision: v.revision,
        path: v.path
      })
    ),
    Result.map(
      (v): ToBackendGetMergeDraftFileOutput => ({
        file: v.files[0],
        edit: v.edits[0]
      })
    )
  );
}
