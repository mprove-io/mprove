import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BaseProject,
  zBaseProject
} from '#common/types/backend/parts/project/base-project';

export type ToDiskPullRepoRequest = {
  operation: 'pullRepo';
  traceId: string;
  input: {
    draftSources?: string[];
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    userAlias: string;
  };
};

export let zToDiskPullRepoRequest = z
  .strictObject({
    operation: z.literal('pullRepo'),
    traceId: z.string(),
    input: z
      .strictObject({
        draftSources: z.array(z.string().regex(/^[a-f0-9]{40,64}$/)).nullish(),
        baseProject: zBaseProject,
        repoId: z.string(),
        branch: z.string(),
        userAlias: z.string()
      })
      .meta({ id: 'ToDiskPullRepoRequestInput' })
  })
  .meta({ id: 'ToDiskPullRepoRequest' });

assertTypesEqual<ToDiskPullRepoRequest, z.infer<typeof zToDiskPullRepoRequest>>(
  {
    value: true
  }
);
