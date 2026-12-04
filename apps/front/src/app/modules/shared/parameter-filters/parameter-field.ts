import type { FieldResult } from '#common/types/blockml/parts/field/field-result';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FileStore } from '#common/types/blockml/parts/internal/file-store';
import type { SearchablePickerOption } from '../searchable-picker/searchable-picker.component';

export type ParameterField = {
  id: string;
  label: string;
  source?: string;
  group?: string;
  fractions: Fraction[];
  result?: FieldResult;
  timeframe?: string;
  required?: boolean;
  maxFractions?: number;
  suggestModelDimension?: string;
  storeModel?: string;
  storeContent?: FileStore;
  storeFilter?: string;
  storeResult?: string;
  metricsEndDateYYYYMMDD?: string;
  listen?: string;
  listenerOptions?: SearchablePickerOption[];
};
