import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type BuilderFileState = {
  projectId: string;
  fileId?: string;
  secondFileNodeId?: string;
  recentPaths: string[];
};

export const zBuilderFileState = z
  .object({
    projectId: z.string(),
    fileId: z.string().nullish(),
    secondFileNodeId: z.string().nullish(),
    recentPaths: z.array(z.string()).max(10)
  })
  .meta({ id: 'BuilderFileState' });

assertTypesEqual<BuilderFileState, z.infer<typeof zBuilderFileState>>({
  value: true
});
