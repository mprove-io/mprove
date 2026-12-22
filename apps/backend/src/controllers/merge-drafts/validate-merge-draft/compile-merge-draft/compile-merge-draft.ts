import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type RebuildBlockmlStructOutput,
  rebuildBlockmlStruct
} from '#backend/functions/blockml/rebuild-blockml-struct/rebuild-blockml-struct';
import type { GetMergeDraftCheckExistsOutput } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { CompileMergeDraftError } from '#backend/types/function-errors/compile-merge-draft-error';
import { MPROVE_CONFIG_FILENAME } from '#common/constants/top';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { makeId } from '#common/functions/make-id/make-id';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { RebuildBlockmlStructError } from '#common/types/backend/function-errors/rebuild-blockml-struct-error';
import type { BmlError } from '#common/types/blockml/diagnostics/bml-error';
import type { DiskCatalogFile } from '#common/types/disk/parts/catalog/disk-catalog-file';
import { extractMproveDir } from '#node-common/functions/extract-mprove-dir/extract-mprove-dir';

export async function compileMergeDraft(item: {
  draft: GetMergeDraftCheckExistsOutput;
  projectId: string;
  repoId: string;
  orgId: string;
  envId: string;
  traceId: string;
  db: DbService;
  rpcService: RpcService;
  tabService: TabService;
  logger: Logger;
  cs: ConfigService<BackendConfig>;
}): Result.ResultAsync<BmlError[], CompileMergeDraftError> {
  let {
    draft,
    projectId,
    repoId,
    orgId,
    envId,
    traceId,
    db,
    rpcService,
    tabService,
    logger,
    cs
  } = item;

  let files: DiskCatalogFile[] = draft.files.flatMap(file => {
    let content: string = mergeFileState({
      file: file,
      edit: draft.edits.find(x => x.path === file.path)
    }).version?.content;

    let node = `${projectId}/${file.path}`;

    return content == null
      ? []
      : [
          {
            projectId: projectId,
            repoId: repoId,
            name: file.path.split('/').pop(),
            fileId: encodeFilePath({ filePath: file.path }),
            fileNodeId: node,
            pathString: JSON.stringify(node.split('/')),
            content: content
          }
        ];
  });

  let config: DiskCatalogFile = files.find(
    file => file.fileNodeId === `${projectId}/${MPROVE_CONFIG_FILENAME}`
  );

  let mproveDir: string = isDefined(config)
    ? extractMproveDir({ dir: projectId, content: config.content })
    : undefined;

  let prefix = `${mproveDir}/`;

  let isDirectoryPresent: boolean =
    isDefined(mproveDir) &&
    files.some(file => file.fileNodeId.startsWith(prefix));

  let result: Result.Result<
    RebuildBlockmlStructOutput,
    RebuildBlockmlStructError
  > = await rebuildBlockmlStruct({
    traceId: traceId,
    orgId: orgId,
    projectId: projectId,
    repoId: repoId,
    envId: envId,
    structId: makeId(),
    diskFiles: files.filter(
      file =>
        file === config ||
        (isDirectoryPresent && file.fileNodeId.startsWith(prefix))
    ),
    mproveDir: isDirectoryPresent ? mproveDir : undefined,
    skipDb: true,
    selectedGivens: [],
    overrideTimezone: undefined,
    db: db,
    tabService: tabService,
    rpcService: rpcService,
    cs: cs,
    logger: logger
  });

  if (Result.isFailure(result)) {
    return result;
  }

  return Result.succeed(result.value.struct.errors);
}
