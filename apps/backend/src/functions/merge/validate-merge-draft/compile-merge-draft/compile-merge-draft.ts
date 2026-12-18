import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { load } from 'js-yaml';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type RebuildBlockmlStructOutput,
  rebuildBlockmlStruct
} from '#backend/functions/blockml/rebuild-blockml-struct/rebuild-blockml-struct';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { CompileMergeDraftError } from '#backend/types/function-errors/compile-merge-draft-error';
import {
  MPROVE_CONFIG_DIR_DOT_SLASH,
  MPROVE_CONFIG_FILENAME
} from '#common/constants/top';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { makeId } from '#common/functions/make-id/make-id';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { RebuildBlockmlStructError } from '#common/types/backend/function-errors/rebuild-blockml-struct-error';
import type { BmlError } from '#common/types/blockml/diagnostics/bml-error';
import type { DiskCatalogFile } from '#common/types/disk/parts/catalog/disk-catalog-file';
import type { MergeDraftData } from '#common/types/disk/parts/repo/merge-draft-data';

export async function compileMergeDraft(item: {
  draft: MergeDraftData;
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
    x => x.fileNodeId === `${projectId}/${MPROVE_CONFIG_FILENAME}`
  );

  let dir: string;

  try {
    let yaml: unknown = load(config?.content ?? '');

    if (
      yaml &&
      typeof yaml === 'object' &&
      'mprove_dir' in yaml &&
      typeof yaml.mprove_dir === 'string' &&
      yaml.mprove_dir.startsWith(MPROVE_CONFIG_DIR_DOT_SLASH)
    ) {
      dir = yaml.mprove_dir.substring(2).replace(/\/$/, '');
    }
  } catch {
    // Let BlockML diagnose the malformed project configuration.
  }

  let prefix = dir ? `${projectId}/${dir}/` : `${projectId}/`;

  let isDirectoryPresent: boolean =
    dir != null &&
    !dir.includes('.') &&
    files.some(x => x.fileNodeId.startsWith(prefix));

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
      x =>
        x === config || (isDirectoryPresent && x.fileNodeId.startsWith(prefix))
    ),
    mproveDir: isDirectoryPresent ? prefix.slice(0, -1) : undefined,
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
