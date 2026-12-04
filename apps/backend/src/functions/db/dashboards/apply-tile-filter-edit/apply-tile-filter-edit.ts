import { isDefined } from '#common/functions/is-defined/is-defined';
import type { Filter } from '#common/types/blockml/parts/filter/filter';

export function applyTileFilterEdit(item: {
  filters: Filter[];
  deletedFilterFieldIds?: string[];
  filterUpdate?: Filter;
  isAddAllowed: boolean;
}): Filter[] {
  let { filters, filterUpdate, isAddAllowed } = item;

  let deletedFilterFieldIds: string[] = item.deletedFilterFieldIds ?? [];

  let editedFilters: Filter[] = filters.filter(
    filter => deletedFilterFieldIds.indexOf(filter.fieldId) < 0
  );

  if (isDefined(filterUpdate)) {
    let filterIndex: number = editedFilters.findIndex(
      filter => filter.fieldId === filterUpdate.fieldId
    );

    let updatedFilter: Filter = {
      fieldId: filterUpdate.fieldId,
      // Edited fractions serialize separately, not as their original combined condition.
      fractions: filterUpdate.fractions.map(fraction => ({
        ...fraction,
        parentBrick: fraction.brick ?? fraction.parentBrick
      }))
    };

    let isDeleted: boolean = deletedFilterFieldIds.includes(
      filterUpdate.fieldId
    );

    if (filterIndex >= 0) {
      editedFilters[filterIndex] = updatedFilter;
    } else if (isAddAllowed && !isDeleted) {
      editedFilters.push(updatedFilter);
    }
  }

  return editedFilters;
}
