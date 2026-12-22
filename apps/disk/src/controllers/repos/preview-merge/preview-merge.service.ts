import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { ToDiskMergeSnapshotOutput } from '#common/types/disk/routes/repos/merge-snapshot/merge-snapshot-output';
import type { ToDiskMergeSnapshotRequest } from '#common/types/disk/routes/repos/merge-snapshot/merge-snapshot-request';
import type { ToDiskPreviewMergeOutput } from '#common/types/disk/routes/repos/preview-merge/preview-merge-output';
import type { DiskConfig } from '#disk/config/disk-config';
import { MergeGit } from '#disk/functions/git/merge/merge-git';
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

  async snapshot(item: {
    baseProject: BaseProject;
    repoId: string;
    target: string;
    source: string;
    action: ToDiskMergeSnapshotRequest['input']['action'];
  }): Promise<DiskResultForOperation<'mergeSnapshot'>> {
    let { baseProject, repoId, target, source, action } = item;

    let orgPath: string = this.cs.get<DiskConfig['diskOrganizationsPath']>(
      'diskOrganizationsPath'
    );

    let plumbing: MergeGit = new MergeGit(
      `${orgPath}/${baseProject.orgId}/${baseProject.projectId}/${repoId}`
    );

    let output: ToDiskMergeSnapshotOutput = {
      files: [],
      targetPaths: [],
      sourceOnlyPaths: []
    };

    if (!(await plumbing.hasSnapshot({ target: target, source: source }))) {
      return Result.fail({
        code: 'DISK_MERGE_DRAFT_CLOSED',
        reason: 'snapshotMissing'
      });
    }

    if (action.kind === 'list') {
      let [targetPaths, sourcePaths]: string[][] = await Promise.all([
        plumbing.listPaths({ commit: target }),
        plumbing.listPaths({ commit: source })
      ]);

      let existing: Set<string> = new Set(targetPaths);

      output.targetPaths = targetPaths;
      output.sourceOnlyPaths = sourcePaths.filter(path => !existing.has(path));
    } else {
      output.files = await plumbing.snapshot({
        target: target,
        source: source,
        path: action.kind === 'file' ? action.path : undefined,
        validate: action.kind === 'validate',
        excludePaths:
          action.kind === 'validate' ? action.excludePaths : undefined
      });
    }

    return Result.succeed(output);
  }

  async process(item: {
    draftSources: string[];
    target: string;
    source: string;
    editPaths?: string[];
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
          draft: { branch: v.branch, target: v.target, source: v.source },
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
            editPaths: v.editPaths,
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
