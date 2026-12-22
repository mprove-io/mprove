import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BaseProject,
  zBaseProject
} from '#common/types/backend/parts/project/base-project';

export type ToDiskPreviewMergeRequest = {
  operation: 'previewMerge';
  traceId: string;
  input: {
    draftSources: string[];
    target: string;
    source: string;
    editPaths?: string[];
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    theirBranch: string;
    isTheirBranchRemote: boolean;
  };
};

export let zToDiskPreviewMergeRequest = z
  .strictObject({
    operation: z.literal('previewMerge'),
    traceId: z.string(),
    input: z
      .object({
        draftSources: z.array(z.string().regex(/^[a-f0-9]{40,64}$/)),
        target: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),
        source: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),
        editPaths: z.array(z.string()).nullish(),
        baseProject: zBaseProject,
        repoId: z.string(),
        branch: z.string(),
        theirBranch: z.string(),
        isTheirBranchRemote: z.boolean()
      })
      .meta({ id: 'ToDiskPreviewMergeRequestInput' })
  })
  .meta({ id: 'ToDiskPreviewMergeRequest' });

assertTypesEqual<
  ToDiskPreviewMergeRequest,
  z.infer<typeof zToDiskPreviewMergeRequest>
>({ value: true });
