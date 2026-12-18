import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { DiskConfig } from '#disk/config/disk-config';
import { publishRepoMerge } from '#disk/functions/git/merge/publish-repo-merge/publish-repo-merge';
import { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';
import type { DiskResultForOperation } from '#disk/types/disk-result-for-operation';

@Injectable()
export class MergeRepoService {
  constructor(
    private diskTabService: DiskTabService,
    private cs: ConfigService<DiskConfig>
  ) {}

  async process(item: {
    draftSources?: string[];
    baseProject: BaseProject;
    repoId: string;
    branch: string;
    theirBranch: string;
    isTheirBranchRemote: boolean;
    userAlias: string;
  }): Promise<DiskResultForOperation<'mergeRepo'>> {
    let {
      draftSources,
      baseProject,
      repoId,
      branch,
      theirBranch,
      isTheirBranchRemote,
      userAlias
    } = item;

    return publishRepoMerge({
      cs: this.cs,
      diskTabService: this.diskTabService,
      draftSources: draftSources,
      baseProject: baseProject,
      repoId: repoId,
      branch: branch,
      theirBranch: theirBranch,
      isTheirBranchRemote: isTheirBranchRemote,
      userAlias: userAlias
    });
  }
}
