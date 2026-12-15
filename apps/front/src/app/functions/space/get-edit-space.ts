import {
  MY_SPACE_ID,
  PERSONAL_SPACE_ID,
  SHARED_SPACE_ID,
  UNCATEGORIZED_SPACE_ID
} from '#common/constants/top';
import { EMPTY_SPACE_NAME } from '#common/constants/top-front';

const syntheticSpaceIds: string[] = [
  MY_SPACE_ID,
  PERSONAL_SPACE_ID,
  SHARED_SPACE_ID,
  UNCATEGORIZED_SPACE_ID
];

export function getEditSpace(item: { space?: string }): string {
  let { space } = item;

  let root: string = space?.split('/')[0];

  let editSpace: string = syntheticSpaceIds.includes(root)
    ? EMPTY_SPACE_NAME
    : space || EMPTY_SPACE_NAME;

  return editSpace;
}
