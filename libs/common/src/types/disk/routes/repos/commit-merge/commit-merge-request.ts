import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BaseProject,
  zBaseProject
} from '#common/types/backend/parts/project/base-project';
import {
  type MergeEdit,
  zMergeEdit
} from '#common/types/disk/parts/repo/merge-edit';

export type ToDiskCommitMergeRequest = {
  operation: 'commitMerge';
  traceId: string;
  input: {
    draftSources: string[];
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    theirBranch: string;
    isTheirBranchRemote: boolean;
    target: string;
    source: string;
    edits: MergeEdit[];
    message: string;
    userAlias: string;
  };
};

export let zToDiskCommitMergeRequest = z
  .strictObject({
    operation: z.literal('commitMerge'),
    traceId: z.string(),
    input: z
      .strictObject({
        draftSources: z.array(z.string().regex(/^[a-f0-9]{40,64}$/)),
        baseProject: zBaseProject,
        repoId: z.string(),
        branch: z.string(),
        theirBranch: z.string(),
        isTheirBranchRemote: z.boolean(),
        target: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),
        source: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),
        edits: z.array(zMergeEdit),
        message: z.string().max(4096),
        userAlias: z.string()
      })
      .meta({ id: 'ToDiskCommitMergeRequestInput' })
  })
  .meta({ id: 'ToDiskCommitMergeRequest' });

assertTypesEqual<
  ToDiskCommitMergeRequest,
  z.infer<typeof zToDiskCommitMergeRequest>
>({ value: true });
