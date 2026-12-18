import type { SimpleGit } from 'simple-git';
import { MergeGit } from '../merge-git';

export type ReadMergeRefsOutput = {
  targetRef: string;
  sourceRef: string;
  target: string;
  source: string;
  integrated: string[];
  plumbing: MergeGit;
};

export async function readMergeRefs(item: {
  git: SimpleGit;
  repoDir: string;
  branch: string;
  theirBranch: string;
  isTheirBranchRemote: boolean;
  draftSources: string[];
}): Promise<ReadMergeRefsOutput> {
  let { git, repoDir, branch, theirBranch, isTheirBranchRemote, draftSources } =
    item;

  let targetRef = `refs/heads/${branch}`;

  let sourceRef = isTheirBranchRemote
    ? `refs/remotes/${theirBranch}`
    : `refs/heads/${theirBranch}`;

  let target: string = (await git.revparse([targetRef])).trim();

  let source: string = (await git.revparse([sourceRef])).trim();

  let plumbing: MergeGit = new MergeGit(repoDir);

  let integrated: string[] = await plumbing.integrated({
    commits: draftSources,
    target: target
  });

  let refs: ReadMergeRefsOutput = {
    targetRef: targetRef,
    sourceRef: sourceRef,
    target: target,
    source: source,
    integrated: integrated,
    plumbing: plumbing
  };

  return refs;
}
