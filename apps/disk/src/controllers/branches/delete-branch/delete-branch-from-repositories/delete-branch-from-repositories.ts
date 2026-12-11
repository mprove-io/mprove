import { Result } from '@praha/byethrow';
import type { SimpleGit } from 'simple-git';
import { PROD_REPO_ID } from '#common/constants/top';
import type { DiskDeleteBranchFromRepositoriesError } from '#common/types/disk/function-errors/disk-delete-branch-from-repositories-error';
import { deleteLocalBranch } from '#disk/controllers/branches/delete-branch/delete-branch-from-repositories/delete-local-branch/delete-local-branch';
import { deleteRemoteBranch } from '#disk/controllers/branches/delete-branch/delete-branch-from-repositories/delete-remote-branch/delete-remote-branch';
import { isLocalBranchExist } from '#disk/functions/git/is-local-branch-exist/is-local-branch-exist';
import { isRemoteBranchExist } from '#disk/functions/git/is-remote-branch-exist/is-remote-branch-exist';

export async function deleteBranchFromRepositories(item: {
  projectDir: string;
  repoId: string;
  repoDir: string;
  branch: string;
  isMissingBranchAllowed: boolean;
  git: SimpleGit;
}): Result.ResultAsync<void, DiskDeleteBranchFromRepositoriesError> {
  return Result.pipe(
    Result.succeed(item),
    Result.bind('isRemoteBranchExist', async v =>
      v.repoId === PROD_REPO_ID
        ? isRemoteBranchExist({
            repoDir: v.repoDir,
            remoteBranch: v.branch,
            git: v.git,
            isFetch: true
          })
        : Result.succeed(false)
    ),
    Result.andThrough(v =>
      v.isRemoteBranchExist === true
        ? deleteRemoteBranch({
            projectDir: v.projectDir,
            branch: v.branch,
            git: v.git
          })
        : Result.succeed()
    ),
    Result.bind('isLocalBranchExist', v =>
      isLocalBranchExist({
        repoDir: v.repoDir,
        localBranch: v.branch
      })
    ),
    Result.andThen(async v =>
      v.isLocalBranchExist === true
        ? deleteLocalBranch({
            repoDir: v.repoDir,
            branch: v.branch
          })
        : v.isRemoteBranchExist === true || v.isMissingBranchAllowed
          ? Result.succeed()
          : Result.fail({ code: 'DISK_BRANCH_IS_NOT_EXIST' })
    )
  );
}
