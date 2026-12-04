import type { ModelX } from '#common/types/backend/parts/model/model-x';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';
import type { ParameterField } from '#front/app/modules/shared/parameter-filters/parameter-field';
import { getParameterLabel } from './get-parameter-label';

export function makeTopParameterFields(item: {
  fields: ReportField[];
  storeModels: ModelX[];
  metricsEndDateIncludedYYYYMMDD?: string;
  metricsEndDateExcludedYYYYMMDD?: string;
}): ParameterField[] {
  let {
    fields,
    storeModels,
    metricsEndDateIncludedYYYYMMDD,
    metricsEndDateExcludedYYYYMMDD
  } = item;

  let parameterFields: ParameterField[] = fields.map(field => {
    let label: ReturnType<typeof getParameterLabel> = getParameterLabel({
      label: field.label,
      suggestModelDimension: field.suggestModelDimension,
      storeModel: field.storeModel
    });

    let storeModel: ModelX = storeModels.find(
      model => model.modelId === field.storeModel
    );

    let parameterField: ParameterField = {
      ...field,
      label: label.field,
      source: label.source,
      storeContent: storeModel?.storeContent,
      metricsEndDateYYYYMMDD:
        storeModel?.dateRangeIncludesRightSide === true
          ? metricsEndDateIncludedYYYYMMDD
          : metricsEndDateExcludedYYYYMMDD
    };

    return parameterField;
  });

  return parameterFields;
}
