import type { Space } from '#common/types/blockml/parts/space';
import type { SpaceExtra } from '#common/types/front/ui/space-extra';

export function makeSpaceExtras(item: { spaces: Space[] }): SpaceExtra[] {
  let { spaces } = item;

  let titleCount: Map<string, number> = new Map();

  spaces.forEach(space => {
    titleCount.set(space.fullTitle, (titleCount.get(space.fullTitle) ?? 0) + 1);
  });

  let spaceExtras: SpaceExtra[] = spaces.map(space => ({
    ...space,
    label:
      titleCount.get(space.fullTitle) > 1
        ? `${space.fullTitle} (${space.space})`
        : space.fullTitle
  }));

  return spaceExtras;
}
