import { Result } from '@praha/byethrow';
import type { SimpleGit, StatusResult } from 'simple-git';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { DiskRevertRepoToLastCommitError } from '#common/types/disk/function-errors/disk-revert-repo-to-last-commit-error';
import type { RevertTarget } from '#common/types/disk/parts/repo/revert-target';
import { addTraceSpan } from '#node-common/functions/add-trace-span/add-trace-span';
import { createSimpleGit } from '#node-common/functions/create-simple-git/create-simple-git';

export async function revertRepoToLastCommit(item: {
  repoDir: string;
  target: RevertTarget;
}): Result.ResultAsync<void, DiskRevertRepoToLastCommitError> {
  let { repoDir, target } = item;

  return addTraceSpan({
    spanName: 'disk.git.revertRepoToLastCommit',
    fn: async (): Result.ResultAsync<void, DiskRevertRepoToLastCommitError> => {
      let git: SimpleGit = createSimpleGit({ baseDir: repoDir });

      if (target.type === 'repo') {
        await git.reset(['--hard', 'HEAD']);

        return Result.succeed();
      }

      let { filePath } = target;

      let status: StatusResult = await git.status(['--untracked-files=all']);

      let isMissing =
        status.files.findIndex(file => file.path === filePath) < 0;

      if (filePath.endsWith('/') || isMissing) {
        return Result.succeed();
      }

      if (status.not_added.includes(filePath)) {
        await git.raw(['clean', '-f', '--', `:(literal)${filePath}`]);

        return Result.succeed();
      }

      let rename: StatusResult['renamed'][number] = status.renamed.find(
        entry => entry.to === filePath
      );

      let paths: string[] = [filePath];

      if (isDefined(rename)) {
        paths.push(rename.from);
      }

      // A file/directory replacement or a reused rename source can contain
      // independent changes that a recursive Git pathspec would overwrite.
      if (
        status.files.some(
          file =>
            file.path === rename?.from ||
            paths.some(
              path =>
                file.path.startsWith(`${path}/`) ||
                path.startsWith(`${file.path}/`)
            )
        )
      ) {
        return Result.fail({ code: 'DISK_FILE_ALREADY_EXIST' });
      }

      await git.raw([
        'restore',
        '--source=HEAD',
        '--staged',
        '--worktree',
        '--',
        ...paths.map(path => `:(literal)${path}`)
      ]);

      return Result.succeed();
    }
  });
}
