import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { FileStore } from '#common/types/blockml/parts/internal/file-store';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';
import type { ParameterField } from '#front/app/modules/shared/parameter-filters/parameter-field';
import { isParameterListenerCompatible } from './is-parameter-listener-compatible';

export function makeModelParameterFields(item: {
  mconfig?: MconfigX;
  storeContent?: FileStore;
  listen?: Record<string, string>;
  listenerFields?: ReportField[];
  isAllowSuggestions?: boolean;
  metricsEndDateYYYYMMDD?: string;
}): ParameterField[] {
  let {
    mconfig,
    storeContent,
    listen,
    listenerFields,
    isAllowSuggestions,
    metricsEndDateYYYYMMDD
  } = item;

  let fields: ParameterField[] = (mconfig?.extendedFilters ?? []).flatMap(
    filter => {
      let field: ModelField = filter.field;

      if (isUndefined(field)) {
        return [];
      }

      let isStore: boolean = mconfig.modelType === 'Store';

      let parameterField: ParameterField = {
        id: filter.fieldId,
        source: field.topLabel,
        group: field.groupLabel,
        label: field.label,
        fractions: filter.fractions,
        maxFractions: field.maxFractions,
        result: field.result,
        suggestModelDimension:
          isAllowSuggestions === false
            ? undefined
            : field.suggestModelDimension,
        storeModel: isStore ? mconfig.modelId : undefined,
        storeContent: storeContent,
        storeResult: isStore ? field.result : undefined,
        storeFilter:
          isStore && field.fieldClass === 'filter' ? field.id : undefined,
        required: field.required,
        timeframe: field.timeframe,
        metricsEndDateYYYYMMDD: metricsEndDateYYYYMMDD,
        listen: listen?.[filter.fieldId],
        listenerOptions: isDefined(listenerFields)
          ? [
              { value: '', label: 'Empty (no listener)' },
              ...listenerFields
                .filter(listenerField =>
                  isParameterListenerCompatible({
                    field: field,
                    modelId: mconfig.modelId,
                    modelType: mconfig.modelType,
                    listenerField: listenerField
                  })
                )
                .map(listenerField => ({
                  value: listenerField.id,
                  label: listenerField.label
                }))
            ]
          : undefined
      };

      return [parameterField];
    }
  );

  return fields;
}
