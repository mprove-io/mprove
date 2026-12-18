import { posix } from 'node:path';
import { load, YAMLException } from 'js-yaml';
import { MyRegex } from '#common/classes/my-regex/my-regex';
import { MPROVE_CONFIG_DIR_DOT_SLASH } from '#common/constants/top';

// Return undefined when file selection must wait for BlockML diagnostics.
export function extractMproveDir(item: {
  dir: string;
  content: string;
}): string {
  let { dir, content } = item;

  let yaml: unknown;

  try {
    yaml = load(content);
  } catch (error) {
    if (error instanceof YAMLException) {
      return undefined;
    }

    throw error;
  }

  if (
    typeof yaml !== 'object' ||
    yaml === null ||
    !('mprove_dir' in yaml) ||
    typeof yaml.mprove_dir !== 'string' ||
    !yaml.mprove_dir.startsWith(MPROVE_CONFIG_DIR_DOT_SLASH)
  ) {
    return undefined;
  }

  if (yaml.mprove_dir === MPROVE_CONFIG_DIR_DOT_SLASH) {
    return dir;
  }

  let relativeDir: string = yaml.mprove_dir.slice(
    MPROVE_CONFIG_DIR_DOT_SLASH.length
  );

  if (MyRegex.CONTAINS_DOT().test(relativeDir)) {
    return undefined;
  }

  let mproveDir: string = posix.join(dir, relativeDir).replace(/\/$/, '');

  return mproveDir;
}
