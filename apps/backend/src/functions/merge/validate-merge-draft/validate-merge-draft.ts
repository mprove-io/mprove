import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { and, eq, sql } from 'drizzle-orm';
import type { BackendConfig } from '#backend/config/backend-config';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { compileMergeDraft } from '#backend/functions/merge/validate-merge-draft/compile-merge-draft/compile-merge-draft';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { CompileMergeDraftError } from '#backend/types/function-errors/compile-merge-draft-error';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { ValidateMergeDraftError } from '#backend/types/function-errors/validate-merge-draft-error';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { ToBackendValidateMergeDraftOutput } from '#common/types/backend/routes/repos/validate-merge-draft/validate-merge-draft-output';
import type { BmlError } from '#common/types/blockml/diagnostics/bml-error';

export async function validateMergeDraft(item: {
  db: DbService;
  cs: ConfigService<BackendConfig>;
  tabService: TabService;
  rpcService: RpcService;
  logger: Logger;
  context: MergeContext;
  revision: string;
}): Result.ResultAsync<
  ToBackendValidateMergeDraftOutput,
  ValidateMergeDraftError
> {
  let { db, cs, tabService, rpcService, logger, context, revision } = item;

  let draftResult: Result.Result<MergeDraft, GetMergeDraftCheckExistsError> =
    await getMergeDraftCheckExists({
      db: db,
      context: context,
      revision: revision,
      requireResolved: true
    });

  if (Result.isFailure(draftResult)) {
    return draftResult;
  }

  let compiled: Result.Result<BmlError[], CompileMergeDraftError> =
    await compileMergeDraft({
      draft: draftResult.value.data,
      projectId: context.branch.projectId,
      orgId: context.project.orgId,
      repoId: context.branch.repoId,
      envId: context.envId,
      traceId: context.traceId,
      db: db,
      rpcService: rpcService,
      tabService: tabService,
      logger: logger,
      cs: cs
    });

  if (Result.isFailure(compiled)) {
    return compiled;
  }

  let updatedEnts: { mergeDraftFullId: string }[] = await db.drizzle
    .update(drafts)
    .set({
      data: sql`jsonb_set(${drafts.data}, '{errors}', ${JSON.stringify(compiled.value)}::jsonb)`,
      serverTs: makeTsNumber()
    })
    .where(
      and(
        eq(drafts.mergeDraftFullId, context.mergeDraftFullId),
        eq(drafts.revision, revision)
      )
    )
    .returning({ mergeDraftFullId: drafts.mergeDraftFullId });

  if (!updatedEnts.length) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({ revision: revision, errors: compiled.value });
}
