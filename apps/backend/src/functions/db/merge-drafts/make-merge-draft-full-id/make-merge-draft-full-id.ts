import { createHash } from 'node:crypto';

export function makeMergeDraftFullId(item: {
  projectId: string;
  targetRepoId: string;
  targetBranchId: string;
  sourceRepoId: string;
  sourceBranchId: string;
  isSourceRemote: boolean;
  userId: string;
}): string {
  let {
    projectId,
    targetRepoId,
    targetBranchId,
    sourceRepoId,
    sourceBranchId,
    isSourceRemote,
    userId
  } = item;

  let text: string = JSON.stringify([
    projectId,
    targetRepoId,
    targetBranchId,
    sourceRepoId,
    sourceBranchId,
    isSourceRemote,
    userId
  ]);

  let hash: string = createHash('sha256').update(text).digest('hex');

  return hash;
}
