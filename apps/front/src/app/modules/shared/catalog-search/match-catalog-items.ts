import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { matchSearchItems } from './match-search-items';
import type { SearchField } from './search-node';

export type CatalogItemMatch<T> = {
  item: T;
  matchedFields?: SearchField[];
};

type FieldCandidate<T> = {
  item: T;
  field: SearchField;
};

export function matchCatalogItems<T>(item: {
  items: T[];
  getSearchText: (item: T) => string;
  getFields: (item: T) => SearchField[];
  word: string;
}): CatalogItemMatch<T>[] {
  let { items, getSearchText, getFields, word } = item;

  let directMatches: T[] = matchSearchItems({
    items: items,
    getSearchText: getSearchText,
    word: word
  });

  let itemWithFieldsSet = new Set<T>();

  let fieldCandidates: FieldCandidate<T>[] = items.flatMap(owner => {
    let fields: SearchField[] = getFields(owner);

    if (isUndefined(fields)) {
      return [];
    }

    itemWithFieldsSet.add(owner);

    return fields.map(field => ({ item: owner, field: field }));
  });

  let fieldMatches: FieldCandidate<T>[] =
    fieldCandidates.length === 0
      ? []
      : matchSearchItems({
          items: fieldCandidates,
          getSearchText: candidate =>
            `${candidate.field.label} ${candidate.field.id}`,
          word: word
        });

  let fieldMapByItem = new Map<T, Map<string, SearchField>>();

  let searchWord: string = word.toLowerCase();

  fieldMatches.forEach(({ item: owner, field }) => {
    let label: string = field.label || field.id;

    if (
      label.toLowerCase().indexOf(searchWord) < 0 &&
      field.id.toLowerCase().includes(searchWord)
    ) {
      label = `${label} (${field.id})`;
    }

    let fieldMap: Map<string, SearchField> =
      fieldMapByItem.get(owner) ?? new Map<string, SearchField>();

    fieldMap.set(
      isUndefined(field.fieldClass) ? label : field.id,
      label === field.label ? field : { ...field, label: label }
    );

    fieldMapByItem.set(owner, fieldMap);
  });

  let matchingItems = new Set([...directMatches, ...fieldMapByItem.keys()]);

  let matches: CatalogItemMatch<T>[] = [...matchingItems].map(owner => ({
    item: owner,
    matchedFields: itemWithFieldsSet.has(owner)
      ? [...(fieldMapByItem.get(owner)?.values() ?? [])]
      : undefined
  }));

  return matches;
}
