import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { ToDiskPreviewMergeOutput } from '#common/types/disk/routes/repos/preview-merge/preview-merge-output';
import type { DiskConfig } from '#disk/config/disk-config';
import { openMergeRepo } from '#disk/functions/git/merge/open-merge-repo/open-merge-repo';
import { readMergeRefs } from '#disk/functions/git/merge/read-merge-refs/read-merge-refs';
import { readMergeTree } from '#disk/functions/git/merge/read-merge-tree/read-merge-tree';
import { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';
import type { DiskResultForOperation } from '#disk/types/disk-result-for-operation';

@Injectable()
export class PreviewMergeService {
  constructor(
    private diskTabService: DiskTabService,
    private cs: ConfigService<DiskConfig>
  ) {}

  async process(item: {
    draftSources: string[];
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    theirBranch: string;
    isTheirBranchRemote: boolean;
  }): Promise<DiskResultForOperation<'previewMerge'>> {
    return Result.pipe(
      Result.succeed(item),
      Result.bind('repo', v =>
        openMergeRepo({
          cs: this.cs,
          diskTabService: this.diskTabService,
          baseProject: v.baseProject,
          repoId: v.repoId,
          theirBranch: v.theirBranch,
          isTheirBranchRemote: v.isTheirBranchRemote
        })
      ),
      Result.bind('refs', async v =>
        Result.succeed(
          await readMergeRefs({
            git: v.repo.git,
            repoDir: v.repo.repoDir,
            branch: v.branch,
            theirBranch: v.repo.theirBranch,
            isTheirBranchRemote: v.isTheirBranchRemote,
            draftSources: v.draftSources
          })
        )
      ),
      Result.bind('preview', async v =>
        Result.succeed(
          await readMergeTree({
            refs: v.refs,
            branch: v.branch,
            theirBranch: v.repo.theirBranch,
            includeClean: true
          })
        )
      ),
      Result.map(
        (v): ToDiskPreviewMergeOutput => ({
          kind: 'preview',
          mergeDraft: v.preview.draft,
          integratedSources: v.refs.integrated
        })
      )
    );
  }
}
