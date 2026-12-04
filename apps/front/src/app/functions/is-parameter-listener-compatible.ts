import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ModelType } from '#common/types/blockml/parts/model/model-type';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';

export function isParameterListenerCompatible(item: {
  field: ModelField;
  modelId: string;
  modelType: ModelType;
  listenerField: ReportField;
}): boolean {
  let { field, modelId, modelType, listenerField } = item;

  let isCompatible: boolean =
    isDefined(listenerField.storeResult) && listenerField.storeModel === modelId
      ? listenerField.storeResult === field.result
      : isDefined(listenerField.storeFilter) &&
          listenerField.storeModel === modelId
        ? field.fieldClass === 'filter' &&
          listenerField.storeFilter === field.id
        : modelType !== 'Store' &&
          isUndefined(listenerField.storeModel) &&
          listenerField.result === field.result;

  return isCompatible;
}
