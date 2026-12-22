import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { DiskPublishRepoMergeError } from '#common/types/disk/function-errors/disk-publish-repo-merge-error';
import type { ToDiskMergeRepoOutput } from '#common/types/disk/routes/repos/merge-repo/merge-repo-output';
import type { DiskConfig } from '#disk/config/disk-config';
import { getNodesAndFiles } from '#disk/functions/disk/get-nodes-and-files/get-nodes-and-files';
import { getRepoStatus } from '#disk/functions/git/get-repo-status/get-repo-status';
import { type MergeReview, merge } from '#disk/functions/git/merge/merge';
import { openMergeRepo } from '#disk/functions/git/merge/open-merge-repo/open-merge-repo';
import type { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';

export async function publishRepoMerge(item: {
  cs: ConfigService<DiskConfig>;
  diskTabService: DiskTabService;
  review?: MergeReview;
  draftSources?: string[];
  baseProject: BaseProject;
  repoId: string;
  branch: string;
  theirBranch: string;
  isTheirBranchRemote: boolean;
  userAlias: string;
}): Result.ResultAsync<ToDiskMergeRepoOutput, DiskPublishRepoMergeError> {
  return Result.pipe(
    Result.succeed(item),
    Result.bind('repo', v =>
      openMergeRepo({
        cs: v.cs,
        diskTabService: v.diskTabService,
        baseProject: v.baseProject,
        repoId: v.repoId,
        restoreBranch: v.review ? undefined : v.branch,
        draft: v.review
          ? {
              branch: v.branch,
              target: v.review.target,
              source: v.review.source
            }
          : undefined,
        theirBranch: v.theirBranch,
        isTheirBranchRemote: v.isTheirBranchRemote
      })
    ),
    Result.bind('mergeOutput', v =>
      merge({
        review: v.review,
        draftSources: v.draftSources,
        projectId: v.baseProject.projectId,
        projectDir: v.repo.projectDir,
        repoId: v.repoId,
        repoDir: v.repo.repoDir,
        userAlias: v.userAlias,
        branch: v.branch,
        theirBranch: v.repo.theirBranch,
        isTheirBranchRemote: v.isTheirBranchRemote,
        git: v.repo.git
      })
    ),
    Result.bind('repoStatus', async v =>
      v.mergeOutput.draft
        ? Result.succeed(undefined)
        : getRepoStatus({
            repoDir: v.repo.repoDir,
            git: v.repo.git,
            isFetch: false
          })
    ),
    Result.bind('itemCatalog', async v =>
      v.mergeOutput.draft
        ? Result.succeed(undefined)
        : getNodesAndFiles({
            projectId: v.baseProject.projectId,
            projectDir: v.repo.projectDir,
            repoId: v.repoId,
            readFiles: true,
            isRootMproveDir: false
          })
    ),
    Result.map(
      (v): ToDiskMergeRepoOutput =>
        v.mergeOutput.draft
          ? {
              kind: 'preview',
              mergeDraft: v.mergeOutput.draft,
              integratedSources: v.mergeOutput.integratedSources
            }
          : {
              kind: 'completed',
              integratedSources: v.mergeOutput.integratedSources,
              repo: {
                mergeNotice: v.mergeOutput.notice,
                orgId: v.baseProject.orgId,
                projectId: v.baseProject.projectId,
                repoId: v.repoId,
                repoStatus: v.repoStatus.repoStatus,
                repoError: v.repoStatus.repoError,
                currentBranchId: v.repoStatus.currentBranch,
                nodes: v.itemCatalog.nodes,
                changesToCommit: v.repoStatus.changesToCommit,
                changesToPush: v.repoStatus.changesToPush
              },
              files: v.itemCatalog.files,
              mproveDir: v.itemCatalog.mproveDir
            }
    )
  );
}
