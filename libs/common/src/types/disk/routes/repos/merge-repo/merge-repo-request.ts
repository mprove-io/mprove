import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BaseProject,
  zBaseProject
} from '#common/types/backend/parts/project/base-project';

export type ToDiskMergeRepoRequest = {
  operation: 'mergeRepo';
  traceId: string;
  input: {
    draftSources?: string[];
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    theirBranch: string;
    isTheirBranchRemote: boolean;
    userAlias: string;
  };
};

export let zToDiskMergeRepoRequest = z
  .strictObject({
    operation: z.literal('mergeRepo'),
    traceId: z.string(),
    input: z
      .strictObject({
        draftSources: z.array(z.string().regex(/^[a-f0-9]{40,64}$/)).nullish(),
        baseProject: zBaseProject,
        repoId: z.string(),
        branch: z.string(),
        theirBranch: z.string(),
        isTheirBranchRemote: z.boolean(),
        userAlias: z.string()
      })
      .meta({ id: 'ToDiskMergeRepoRequestInput' })
  })
  .meta({ id: 'ToDiskMergeRepoRequest' });

assertTypesEqual<
  ToDiskMergeRepoRequest,
  z.infer<typeof zToDiskMergeRepoRequest>
>({ value: true });
