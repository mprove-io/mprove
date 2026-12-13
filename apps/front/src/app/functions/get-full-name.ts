import { capitalizeFirstLetter } from '#common/functions/capitalize-first-letter/capitalize-first-letter';
import type { Member } from '#common/types/backend/parts/member';
import type { User } from '#common/types/backend/parts/user';

export function getFullName(item: Member | User): string {
  let { firstName, lastName } = item;

  let fullName: string = [firstName, lastName]
    .filter(Boolean)
    .map(name => capitalizeFirstLetter(name))
    .join(' ');

  return fullName;
}
