import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { DiskConfig } from '#disk/config/disk-config';
import { publishRepoMerge } from '#disk/functions/git/merge/publish-repo-merge/publish-repo-merge';
import { DiskTabService } from '#disk/services/disk-tab/disk-tab.service';
import type { DiskResultForOperation } from '#disk/types/disk-result-for-operation';

@Injectable()
export class CommitMergeService {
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
    target: string;
    source: string;
    edits: MergeEdit[];
    message: string;
    userAlias: string;
  }): Promise<DiskResultForOperation<'commitMerge'>> {
    let {
      draftSources,
      baseProject,
      repoId,
      branch,
      theirBranch,
      isTheirBranchRemote,
      target,
      source,
      edits,
      message,
      userAlias
    } = item;

    return publishRepoMerge({
      cs: this.cs,
      diskTabService: this.diskTabService,
      draftSources: [...new Set([...draftSources, source])],
      baseProject: baseProject,
      repoId: repoId,
      branch: branch,
      theirBranch: theirBranch,
      isTheirBranchRemote: isTheirBranchRemote,
      userAlias: userAlias,
      review: { target: target, source: source, edits: edits, message: message }
    });
  }
}
