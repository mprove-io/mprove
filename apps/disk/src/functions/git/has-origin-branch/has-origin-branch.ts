import { Result } from '@praha/byethrow';
import type { SimpleGit } from 'simple-git';

export async function hasOriginBranch(item: {
  git: SimpleGit;
  branch: string;
}): Result.ResultAsync<boolean, never> {
  let { git, branch } = item;

  let ref: string = `refs/heads/${branch}`;

  let output: string = await git.listRemote(['--heads', 'origin', ref]);

  return Result.succeed(
    output.split('\n').some(line => line.endsWith(`\t${ref}`))
  );
}
