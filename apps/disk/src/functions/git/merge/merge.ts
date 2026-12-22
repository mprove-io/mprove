import { Result } from '@praha/byethrow';
import type { SimpleGit, StatusResult } from 'simple-git';
import { PROD_REPO_ID } from '#common/constants/top';
import type { DiskMergeError } from '#common/types/disk/function-errors/disk-merge-error';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { ToDiskPreviewMergeOutput } from '#common/types/disk/routes/repos/preview-merge/preview-merge-output';
import { checkoutBranch } from '#disk/functions/git/checkout-branch/checkout-branch';
import { addTraceSpan } from '#node-common/functions/add-trace-span/add-trace-span';
import {
  type ReadMergeRefsOutput,
  readMergeRefs
} from './read-merge-refs/read-merge-refs';
import {
  type ReadMergeTreeOutput,
  readMergeTree
} from './read-merge-tree/read-merge-tree';

export type MergeReview = {
  target: string;
  source: string;
  edits: MergeEdit[];
  message: string;
};

type MergeOutput = {
  integratedSources: string[];
  draft?: ToDiskPreviewMergeOutput['mergeDraft'];
  notice?: string;
};

export async function merge(item: {
  projectId: string;
  projectDir: string;
  repoId: string;
  repoDir: string;
  userAlias: string;
  branch: string;
  theirBranch: string;
  isTheirBranchRemote: boolean;
  isFastForwardOnly?: boolean;
  review?: MergeReview;
  draftSources?: string[];
  git: SimpleGit;
}): Result.ResultAsync<MergeOutput, DiskMergeError> {
  let {
    git,
    repoDir,
    repoId,
    branch,
    theirBranch,
    isTheirBranchRemote,
    isFastForwardOnly,
    userAlias,
    review,
    draftSources = []
  } = item;

  return addTraceSpan({
    spanName: 'disk.git.merge',
    fn: async () => {
      let output: MergeOutput = { integratedSources: [] };

      let refs: ReadMergeRefsOutput = await readMergeRefs({
        git: git,
        repoDir: repoDir,
        branch: branch,
        theirBranch: theirBranch,
        isTheirBranchRemote: isTheirBranchRemote,
        draftSources: draftSources
      });

      let { targetRef, sourceRef, target, source, plumbing, integrated } = refs;

      let base: string = (await git.raw(['merge-base', target, source])).trim();

      let outputSources: string[] = await plumbing.integrated({
        commits: draftSources.filter(x => integrated.indexOf(x) < 0),
        target: source
      });

      output.integratedSources = integrated;

      let isIntegrated: boolean = review
        ? integrated.includes(review.source)
        : base === source;

      if (review && isIntegrated) {
        return Result.fail({
          code: 'DISK_MERGE_DRAFT_CLOSED',
          reason: 'integrated'
        });
      }

      if (isIntegrated || isFastForwardOnly || (!review && base === target)) {
        let checkout: Result.Result<void, DiskMergeError> =
          await checkoutBranch({
            repoDir: repoDir,
            branchName: branch,
            git: git,
            isFetch: false
          });

        if (Result.isFailure(checkout)) {
          return checkout;
        }
      }

      if (isIntegrated) {
        return Result.succeed(output);
      }

      if (isFastForwardOnly || (!review && base === target)) {
        await git.merge([source, '--ff-only']);

        output.integratedSources.push(...outputSources);

        return Result.succeed(output);
      }

      let preview: ReadMergeTreeOutput = await readMergeTree({
        refs: refs,
        branch: branch,
        theirBranch: theirBranch,
        editPaths: review?.edits.map(edit => edit.path),
        includeClean: !!review
      });

      let { tree, message, draft } = preview;

      if (draft) {
        if (!review || review.target !== target || review.source !== source) {
          output.draft = draft;

          return Result.succeed(output);
        }

        tree = await plumbing.resolve({
          tree: tree,
          files: draft.files,
          edits: review.edits
        });
        message = review.message.trim() || message;
      }

      let checkout: Result.Result<void, DiskMergeError> = await checkoutBranch({
        repoDir: repoDir,
        branchName: branch,
        git: git,
        isFetch: false
      });

      if (Result.isFailure(checkout)) {
        return checkout;
      }

      await git.addConfig('user.email', `${userAlias}@`);
      await git.addConfig('user.name', userAlias);

      let commit: string = (
        await plumbing.run({
          args: ['commit-tree', tree, '-p', target, '-p', source],
          input: message
        })
      )
        .toString()
        .trim();

      let status: StatusResult = await git.status();

      if (
        !status.isClean() ||
        status.current !== branch ||
        (await git.revparse([targetRef])).trim() !== target ||
        (await git.revparse([sourceRef])).trim() !== source
      ) {
        throw new Error(
          'Repository changed while preparing merge. Refresh before merging.'
        );
      }

      await git.merge([commit, '--ff-only']);

      output.integratedSources.push(...outputSources);

      if (review && repoId === PROD_REPO_ID) {
        try {
          await git.push('origin', `${commit}:${targetRef}`);
        } catch {
          output.notice =
            'Merge committed locally. Push failed. Retry push or pull the latest remote changes.';
        }
      }

      return Result.succeed(output);
    }
  });
}
