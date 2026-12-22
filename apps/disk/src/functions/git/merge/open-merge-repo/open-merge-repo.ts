import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { SimpleGit } from 'simple-git';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { DiskOpenMergeRepoError } from '#common/types/disk/function-errors/disk-open-merge-repo-error';
import type { ProjectLt } from '#common/types/shared/st-lt/projects/project-lt';
import type { DiskConfig } from '#disk/config/disk-config';
import { createGit } from '#disk/functions/git/create-git/create-git';
import { isLocalBranchExist } from '#disk/functions/git/is-local-branch-exist/is-local-branch-exist';
import { isRemoteBranchExist } from '#disk/functions/git/is-remote-branch-exist/is-remote-branch-exist';
import { MergeGit } from '#disk/functions/git/merge/merge-git';
import { checkRestoreOrgProjectRepoBranch } from '#disk/functions/restore/check-restore-org-project-repo-branch/check-restore-org-project-repo-branch';
import type { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';

type OpenMergeRepoOutput = {
  git: SimpleGit;
  repoDir: string;
  projectDir: string;
  theirBranch: string;
};

export async function openMergeRepo(item: {
  cs: ConfigService<DiskConfig>;
  diskTabService: DiskTabService;
  baseProject: BaseProject;
  repoId: string;
  restoreBranch?: string;
  draft?: { branch: string; target: string; source: string };
  theirBranch: string;
  isTheirBranchRemote: boolean;
}): Result.ResultAsync<OpenMergeRepoOutput, DiskOpenMergeRepoError> {
  let { baseProject, cs, diskTabService } = item;

  let orgPath: string = cs.get<DiskConfig['diskOrganizationsPath']>(
    'diskOrganizationsPath'
  );

  let projectLt: ProjectLt = diskTabService.decrypt<ProjectLt>({
    encryptedString: baseProject.lt
  });

  let { orgId, projectId, remoteType } = baseProject;

  let { gitUrl, privateKeyEncrypted, publicKey, passPhrase } = projectLt;

  return Result.pipe(
    Result.succeed({
      orgId: orgId,
      projectId: projectId,
      projectDir: `${orgPath}/${orgId}/${projectId}`,
      repoId: item.repoId,
      repoDir: `${orgPath}/${orgId}/${projectId}/${item.repoId}`,
      theirBranch: item.theirBranch,
      isTheirBranchRemote: item.isTheirBranchRemote,
      passPhrase: passPhrase,
      publicKey: publicKey,
      privateKeyEncrypted: privateKeyEncrypted,
      gitUrl: gitUrl,
      restoreBranch: item.restoreBranch,
      draft: item.draft,
      projectLt: projectLt,
      orgPath: orgPath,
      remoteType: remoteType
    }),
    // Preview only inspects an existing checkout; restoring a branch may switch HEAD.
    Result.bind('keyDir', async v =>
      isUndefined(v.restoreBranch)
        ? Result.succeed(`${v.orgPath}/${v.orgId}/_keys/${v.projectId}`)
        : checkRestoreOrgProjectRepoBranch({
            remoteType: v.remoteType,
            orgId: v.orgId,
            orgPath: v.orgPath,
            projectId: v.projectId,
            projectLt: v.projectLt,
            repoId: v.repoId,
            branchId: v.restoreBranch
          })
    ),
    Result.bind('git', v =>
      createGit({
        repoDir: v.repoDir,
        remoteType: v.remoteType,
        keyDir: v.keyDir,
        gitUrl: v.gitUrl,
        privateKeyEncrypted: v.privateKeyEncrypted,
        publicKey: v.publicKey,
        passPhrase: v.passPhrase
      })
    ),
    Result.bind('isTheirBranchExist', v =>
      v.isTheirBranchRemote === true
        ? isRemoteBranchExist({
            repoDir: v.repoDir,
            remoteBranch: v.theirBranch,
            git: v.git,
            isFetch: true
          })
        : isLocalBranchExist({
            repoDir: v.repoDir,
            localBranch: v.theirBranch
          })
    ),
    Result.bind('closeReason', async v =>
      isUndefined(v.draft)
        ? Result.succeed(undefined)
        : Result.succeed(
            await new MergeGit(v.repoDir).draftCloseReason({
              target: v.draft.target,
              source: v.draft.source,
              targetRef: `refs/heads/${v.draft.branch}`,
              sourceRef: v.isTheirBranchRemote
                ? `refs/remotes/origin/${v.theirBranch}`
                : `refs/heads/${v.theirBranch}`
            })
          )
    ),
    Result.andThrough(v =>
      isUndefined(v.closeReason)
        ? Result.succeed()
        : Result.fail({
            code: 'DISK_MERGE_DRAFT_CLOSED',
            reason: v.closeReason
          })
    ),
    Result.andThrough(v =>
      v.isTheirBranchExist === false
        ? Result.fail({ code: 'DISK_THEIR_BRANCH_IS_NOT_EXIST' })
        : Result.succeed()
    ),
    Result.map(
      (v): OpenMergeRepoOutput => ({
        git: v.git,
        repoDir: v.repoDir,
        projectDir: v.projectDir,
        theirBranch: v.isTheirBranchRemote
          ? `origin/${v.theirBranch}`
          : v.theirBranch
      })
    )
  );
}
