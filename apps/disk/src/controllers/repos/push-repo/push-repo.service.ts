import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { SimpleGit, StatusResult } from 'simple-git';
import { PROD_REPO_ID } from '#common/constants/top';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { ToDiskPushRepoOutput } from '#common/types/disk/routes/repos/push-repo/push-repo-output';
import type { ProjectLt } from '#common/types/shared/st-lt/projects/project-lt';
import type { DiskConfig } from '#disk/config/disk-config';
import { getNodesAndFiles } from '#disk/functions/disk/get-nodes-and-files/get-nodes-and-files';
import { checkoutBranch } from '#disk/functions/git/checkout-branch/checkout-branch';
import { createBranch } from '#disk/functions/git/create-branch/create-branch';
import { createGit } from '#disk/functions/git/create-git/create-git';
import { getRepoStatus } from '#disk/functions/git/get-repo-status/get-repo-status';
import { isLocalBranchExist } from '#disk/functions/git/is-local-branch-exist/is-local-branch-exist';
import { merge } from '#disk/functions/git/merge/merge';
import { pushToRemote } from '#disk/functions/git/push-to-remote/push-to-remote';
import { checkRestoreOrgProjectRepoBranch } from '#disk/functions/restore/check-restore-org-project-repo-branch/check-restore-org-project-repo-branch';
import { logToConsoleDisk } from '#disk/functions/top/log-to-console-disk/log-to-console-disk';
import { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';
import type { DiskResultForOperation } from '#disk/types/disk-result-for-operation';
import { wrapError } from '#node-common/functions/wrap-error/wrap-error';

@Injectable()
export class PushRepoService {
  constructor(
    private diskTabService: DiskTabService,
    private cs: ConfigService<DiskConfig>,
    private logger: Logger
  ) {}

  async process(item: {
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    userAlias: string;
  }): Promise<DiskResultForOperation<'pushRepo'>> {
    let { baseProject } = item;

    let orgPath: string = this.cs.get<DiskConfig['diskOrganizationsPath']>(
      'diskOrganizationsPath'
    );

    let projectLt: ProjectLt = this.diskTabService.decrypt<ProjectLt>({
      encryptedString: baseProject.lt
    });

    let { orgId, projectId, remoteType } = baseProject;

    let { gitUrl, privateKeyEncrypted, publicKey, passPhrase } = projectLt;

    let pushRepoResult = Result.pipe(
      Result.succeed({
        orgId: orgId,
        projectId: projectId,
        projectDir: `${orgPath}/${orgId}/${projectId}`,
        repoId: item.repoId,
        repoDir: `${orgPath}/${orgId}/${projectId}/${item.repoId}`,
        prodRepoDir: `${orgPath}/${orgId}/${projectId}/${PROD_REPO_ID}`,
        userAlias: item.userAlias,
        passPhrase: passPhrase,
        publicKey: publicKey,
        privateKeyEncrypted: privateKeyEncrypted,
        gitUrl: gitUrl,
        branch: item.branch,
        projectLt: projectLt,
        orgPath: orgPath,
        remoteType: remoteType
      }),
      Result.bind('keyDir', v =>
        checkRestoreOrgProjectRepoBranch({
          remoteType: v.remoteType,
          orgId: v.orgId,
          orgPath: v.orgPath,
          projectId: v.projectId,
          projectLt: v.projectLt,
          repoId: v.repoId,
          branchId: v.branch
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
      Result.andThrough(v =>
        checkoutBranch({
          projectId: v.projectId,
          projectDir: v.projectDir,
          repoId: v.repoId,
          repoDir: v.repoDir,
          branchName: v.branch,
          git: v.git,
          isFetch: true
        })
      ),
      Result.andThrough(v =>
        pushToRemote({
          projectId: v.projectId,
          projectDir: v.projectDir,
          repoId: v.repoId,
          repoDir: v.repoDir,
          branch: v.branch,
          git: v.git,
          isFetch: false
        })
      ),
      Result.bind('productionItemCatalog', async v => {
        if (
          v.repoId === PROD_REPO_ID ||
          v.projectLt.isAutoPullEnabled === false
        ) {
          return Result.succeed(undefined);
        }

        // The push succeeded. Only publish a clean fast-forward to that commit.
        try {
          let prodGit: SimpleGit = await Result.unwrap(
            createGit({
              repoDir: v.prodRepoDir,
              remoteType: v.remoteType,
              keyDir: v.keyDir,
              gitUrl: v.gitUrl,
              privateKeyEncrypted: v.privateKeyEncrypted,
              publicKey: v.publicKey,
              passPhrase: v.passPhrase
            })
          );

          await prodGit.fetch('origin', ['--prune']);

          let status: StatusResult = await prodGit.status();

          let pushed: string = await v.git.revparse([`refs/heads/${v.branch}`]);

          let remote: string = await prodGit.revparse([
            `refs/remotes/origin/${v.branch}`
          ]);

          if (!status.isClean() || remote.trim() !== pushed.trim()) {
            return Result.succeed(undefined);
          }

          let isProdBranchExist: boolean = await Result.unwrap(
            isLocalBranchExist({
              repoDir: v.prodRepoDir,
              localBranch: v.branch
            })
          );

          if (isProdBranchExist) {
            // A production-only commit means the branch is ahead or diverged.
            let localCommit: string = await prodGit.raw([
              'rev-list',
              '-1',
              `${remote.trim()}..refs/heads/${v.branch}`
            ]);

            if (localCommit.trim() !== '') {
              logToConsoleDisk({
                log: `Skipping fast-forward for production ${v.projectId}/${v.branch}: local commits are not on the remote`,
                logLevel: 'Info',
                logger: this.logger,
                cs: this.cs
              });

              return Result.succeed(undefined);
            }
          } else {
            await Result.unwrap(
              createBranch({
                repoDir: v.prodRepoDir,
                fromBranch: `origin/${v.branch}`,
                newBranch: v.branch,
                git: prodGit
              })
            );
          }

          await Result.unwrap(
            checkoutBranch({
              projectId: v.projectId,
              projectDir: v.projectDir,
              repoId: PROD_REPO_ID,
              repoDir: v.prodRepoDir,
              branchName: v.branch,
              git: prodGit,
              isFetch: false
            })
          );

          if (isProdBranchExist) {
            await Result.unwrap(
              merge({
                projectId: v.projectId,
                projectDir: v.projectDir,
                repoId: PROD_REPO_ID,
                repoDir: v.prodRepoDir,
                userAlias: v.userAlias,
                branch: v.branch,
                theirBranch: `origin/${v.branch}`,
                isTheirBranchRemote: true,
                isFastForwardOnly: true,
                git: prodGit
              })
            );
          }

          let head: string = await prodGit.revparse(['HEAD']);

          if (head.trim() !== pushed.trim()) {
            return Result.succeed(undefined);
          }

          let catalog = await Result.unwrap(
            getNodesAndFiles({
              projectId: v.projectId,
              projectDir: v.projectDir,
              repoId: PROD_REPO_ID,
              readFiles: true,
              isRootMproveDir: false
            })
          );

          return Result.succeed(catalog);
        } catch (error) {
          logToConsoleDisk({
            log: {
              message: `Could not update production ${v.projectId}/${v.branch}`,
              error: error instanceof Error ? wrapError(error) : error
            },
            logLevel: 'Error',
            logger: this.logger,
            cs: this.cs
          });

          return Result.succeed(undefined);
        }
      }),
      Result.bind('repoStatus', v =>
        getRepoStatus({
          projectId: v.projectId,
          projectDir: v.projectDir,
          repoId: v.repoId,
          repoDir: v.repoDir,
          git: v.git,
          isFetch: true,
          isCheckConflicts: true
        })
      ),
      Result.bind('repoItemCatalog', v =>
        getNodesAndFiles({
          projectId: v.projectId,
          projectDir: v.projectDir,
          repoId: v.repoId,
          readFiles: false,
          isRootMproveDir: false
        })
      ),
      Result.map(
        (v): ToDiskPushRepoOutput => ({
          repo: {
            orgId: v.orgId,
            projectId: v.projectId,
            repoId: v.repoId,
            repoStatus: v.repoStatus.repoStatus,
            repoError: v.repoStatus.repoError,
            currentBranchId: v.repoStatus.currentBranch,
            conflicts: v.repoStatus.conflicts,
            nodes: v.repoItemCatalog.nodes,
            changesToCommit: v.repoStatus.changesToCommit,
            changesToPush: v.repoStatus.changesToPush
          },
          productionFiles: v.productionItemCatalog?.files,
          productionMproveDir: v.productionItemCatalog?.mproveDir
        })
      )
    );

    return pushRepoResult;
  }
}
