import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { ToDiskGetCatalogNodesOutput } from '#common/types/disk/routes/catalogs/get-catalog-nodes/get-catalog-nodes-output';
import type { ProjectLt } from '#common/types/shared/st-lt/projects/project-lt';
import type { ProjectSt } from '#common/types/shared/st-lt/projects/project-st';
import type { DiskConfig } from '#disk/config/disk-config';
import { getNodesAndFiles } from '#disk/functions/disk/get-nodes-and-files/get-nodes-and-files';
import { checkoutBranch } from '#disk/functions/git/checkout-branch/checkout-branch';
import { createGit } from '#disk/functions/git/create-git/create-git';
import { getRepoStatus } from '#disk/functions/git/get-repo-status/get-repo-status';
import { isLocalBranchExist } from '#disk/functions/git/is-local-branch-exist/is-local-branch-exist';
import { checkRestoreOrgProjectRepoBranch } from '#disk/functions/restore/check-restore-org-project-repo-branch/check-restore-org-project-repo-branch';
import { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';
import type { DiskResultForOperation } from '#disk/types/disk-result-for-operation';

@Injectable()
export class GetCatalogNodesService {
  constructor(
    private diskTabService: DiskTabService,
    private cs: ConfigService<DiskConfig>
  ) {}

  async process(item: {
    baseProject: BaseProject;
    repoId: string;
    branch?: string;
    isFetch: boolean;
  }): Promise<DiskResultForOperation<'getCatalogNodes'>> {
    let { baseProject } = item;

    let orgPath: string = this.cs.get<DiskConfig['diskOrganizationsPath']>(
      'diskOrganizationsPath'
    );

    let projectSt: ProjectSt = this.diskTabService.decrypt<ProjectSt>({
      encryptedString: baseProject.st
    });

    let projectLt: ProjectLt = this.diskTabService.decrypt<ProjectLt>({
      encryptedString: baseProject.lt
    });

    let { orgId, projectId, remoteType } = baseProject;

    let { name: projectName } = projectSt;

    let { gitUrl, privateKeyEncrypted, publicKey, passPhrase } = projectLt;

    let getCatalogNodesResult = Result.pipe(
      Result.succeed({
        orgId: orgId,
        projectId: projectId,
        repoId: item.repoId,
        projectDir: `${orgPath}/${orgId}/${projectId}`,
        repoDir: `${orgPath}/${orgId}/${projectId}/${item.repoId}`,
        isFetch: item.isFetch,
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
      Result.andThrough(async v => {
        if (isUndefined(v.branch)) {
          return Result.succeed();
        }

        let isBranchExist: boolean = await Result.unwrap(
          isLocalBranchExist({
            repoDir: v.repoDir,
            localBranch: v.branch
          })
        );

        return isBranchExist === false
          ? Result.fail({ code: 'DISK_BRANCH_IS_NOT_EXIST' })
          : Result.succeed();
      }),
      Result.andThrough(async v =>
        isUndefined(v.branch)
          ? Result.succeed()
          : checkoutBranch({
              repoDir: v.repoDir,
              branchName: v.branch,
              git: v.git,
              isFetch: false
            })
      ),
      Result.andThrough(async v => {
        if (v.isFetch) {
          await v.git.fetch('origin', ['--prune']);
        }

        return Result.succeed();
      }),
      Result.bind('itemCatalog', v =>
        getNodesAndFiles({
          projectId: v.projectId,
          projectDir: v.projectDir,
          repoId: v.repoId,
          readFiles: false,
          isRootMproveDir: false
        })
      ),
      Result.bind('itemStatus', v =>
        getRepoStatus({
          repoDir: v.repoDir,
          git: v.git,
          isFetch: false
        })
      ),
      Result.map(
        (v): ToDiskGetCatalogNodesOutput => ({
          repo: {
            orgId: v.orgId,
            projectId: v.projectId,
            repoId: v.repoId,
            repoStatus: v.itemStatus.repoStatus,
            repoError: v.itemStatus.repoError,
            currentBranchId: v.itemStatus.currentBranch,
            nodes: v.itemCatalog.nodes,
            changesToCommit: v.itemStatus.changesToCommit,
            changesToPush: v.itemStatus.changesToPush
          }
        })
      )
    );

    return getCatalogNodesResult;
  }
}
