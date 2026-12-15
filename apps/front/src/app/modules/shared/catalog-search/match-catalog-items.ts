import { matchSearchItems } from './match-search-items';
import type { SearchField } from './search-node';

export type CatalogItemMatch<T> = {
  item: T;
  matchedFields: SearchField[];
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

  let directMatchSet = new Set(directMatches);

  let fieldCandidates: FieldCandidate<T>[] = items.flatMap(owner =>
    getFields(owner).map(field => ({ item: owner, field: field }))
  );

  let fieldMatches: FieldCandidate<T>[] =
    fieldCandidates.length === 0
      ? []
      : matchSearchItems({
          items: fieldCandidates,
          getSearchText: candidate =>
            directMatchSet.has(candidate.item)
              ? (candidate.field.label ?? '')
              : `${getSearchText(candidate.item)} ${candidate.field.label ?? ''}`,
          word: word
        });

  let fieldMapByItem = new Map<T, Map<string, SearchField>>();

  fieldMatches.forEach(({ item: owner, field }) => {
    let fieldMap: Map<string, SearchField> =
      fieldMapByItem.get(owner) ?? new Map<string, SearchField>();

    fieldMap.set(field.id, field);

    fieldMapByItem.set(owner, fieldMap);
  });

  let matchingItems = new Set([...directMatches, ...fieldMapByItem.keys()]);

  let matches: CatalogItemMatch<T>[] = [...matchingItems].map(owner => ({
    item: owner,
    matchedFields: [...(fieldMapByItem.get(owner)?.values() ?? [])]
  }));

  return matches;
}
