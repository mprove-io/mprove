import type { ToDiskPreviewMergeOutput } from '#common/types/disk/routes/repos/preview-merge/preview-merge-output';
import type { ReadMergeRefsOutput } from '../read-merge-refs/read-merge-refs';

export type ReadMergeTreeOutput = {
  tree: string;
  message: string;
  draft?: ToDiskPreviewMergeOutput['mergeDraft'];
};

export async function readMergeTree(item: {
  refs: ReadMergeRefsOutput;
  branch: string;
  theirBranch: string;
  includeClean: boolean;
  editPaths?: string[];
}): Promise<ReadMergeTreeOutput> {
  let { refs, branch, theirBranch, includeClean, editPaths } = item;

  let { plumbing, target, source } = refs;

  let raw: Buffer = await plumbing.run({
    args: [
      '-c',
      'merge.conflictStyle=merge',
      'merge-tree',
      '--write-tree',
      '--name-only',
      '--no-messages',
      '-z',
      target,
      source
    ],
    allowConflict: true
  });

  let [tree, ...paths] = raw.toString().split('\0');

  let conflicts: string[] = paths.filter(Boolean);

  if (!/^[a-f0-9]{40,64}$/.test(tree)) {
    throw new Error('Invalid merge preview');
  }

  let message = `Merged branch ${theirBranch} to ${branch}`;

  let output: ReadMergeTreeOutput = { tree: tree, message: message };

  if (conflicts.length || includeClean) {
    output.draft = {
      target: target,
      source: source,
      message: message,
      files: await plumbing.snapshot({
        target: target,
        source: source,
        tree: tree,
        editPaths: editPaths,
        conflicts: conflicts
      })
    };
  }

  return output;
}
