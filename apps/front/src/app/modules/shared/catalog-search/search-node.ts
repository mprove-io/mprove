import type { CatalogSearchField } from '#common/types/backend/parts/catalog-search-field';
import type { FieldClass } from '#common/types/blockml/parts/field/field-class';
import type { FieldResult } from '#common/types/blockml/parts/field/field-result';

export const CATALOG_SEARCH_PREVIEW_LIMIT = 50;

export type SearchField = CatalogSearchField & {
  fieldClass?: FieldClass;
  result?: FieldResult;
  topLabel?: string;
  groupLabel?: string;
};

export type SearchNode =
  | { kind: 'folder'; id: string; label: string; children: SearchNode[] }
  | { kind: 'result'; id: string; label: string; iconPath?: string }
  | {
      kind: 'model';
      id: string;
      label: string;
      matchedFields?: SearchField[];
    };
