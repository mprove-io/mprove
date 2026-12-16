import type { EMPTY_SPACE } from '#common/constants/top-front';
import type { Space } from '#common/types/blockml/parts/space';

export function makeSpaceOptions(item: {
  spaces: Space[];
}): (typeof EMPTY_SPACE)[] {
  let { spaces } = item;

  let titleCount: Map<string, number> = new Map();

  spaces.forEach(space => {
    titleCount.set(space.fullTitle, (titleCount.get(space.fullTitle) ?? 0) + 1);
  });

  let options: (typeof EMPTY_SPACE)[] = spaces.map(space => ({
    ...space,
    label:
      titleCount.get(space.fullTitle) > 1
        ? `${space.fullTitle} (${space.space})`
        : space.fullTitle
  }));

  return options;
}
