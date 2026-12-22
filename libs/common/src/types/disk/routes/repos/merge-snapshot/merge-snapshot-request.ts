import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BaseProject,
  zBaseProject
} from '#common/types/backend/parts/project/base-project';

export type ToDiskMergeSnapshotRequest = {
  operation: 'mergeSnapshot';
  traceId: string;
  input: {
    baseProject: BaseProject;
    repoId: string;
    target: string;
    source: string;
    action:
      | { kind: 'list' }
      | { kind: 'file'; path: string }
      | { kind: 'validate'; excludePaths: string[] };
  };
};

const commitPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;

export const zToDiskMergeSnapshotRequest = z
  .strictObject({
    operation: z.literal('mergeSnapshot'),
    traceId: z.string(),
    input: z.object({
      baseProject: zBaseProject,
      repoId: z.string(),
      target: z.string().regex(commitPattern),
      source: z.string().regex(commitPattern),
      action: z.discriminatedUnion('kind', [
        z.object({ kind: z.literal('list') }),
        z.object({ kind: z.literal('file'), path: z.string() }),
        z.object({
          kind: z.literal('validate'),
          excludePaths: z.array(z.string())
        })
      ])
    })
  })
  .transform(request => ({
    ...request,
    input: { ...request.input, action: request.input.action }
  }));

assertTypesEqual<
  ToDiskMergeSnapshotRequest,
  z.infer<typeof zToDiskMergeSnapshotRequest>
>({ value: true });
