import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BaseProject,
  zBaseProject
} from '#common/types/backend/parts/project/base-project';
import {
  type RevertTarget,
  zRevertTarget
} from '#common/types/disk/parts/repo/revert-target';

export type ToDiskRevertRepoToLastCommitRequest = {
  operation: 'revertRepoToLastCommit';
  traceId: string;
  input: {
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    target: RevertTarget;
  };
};

export let zToDiskRevertRepoToLastCommitRequest = z
  .strictObject({
    operation: z.literal('revertRepoToLastCommit'),
    traceId: z.string(),
    input: z
      .object({
        baseProject: zBaseProject,
        repoId: z.string(),
        branch: z.string(),
        target: zRevertTarget
      })
      .meta({ id: 'ToDiskRevertRepoToLastCommitRequestInput' })
  })
  .meta({ id: 'ToDiskRevertRepoToLastCommitRequest' });

assertTypesEqual<
  ToDiskRevertRepoToLastCommitRequest,
  z.infer<typeof zToDiskRevertRepoToLastCommitRequest>
>({ value: true });
