import { MALLOY_FILTER_ANY, TRIPLE_UNDERSCORE } from '#common/constants/top';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionLogic } from '#common/types/blockml/parts/fraction/fraction-logic';
import type { FractionSubTypeOption } from '#common/types/blockml/parts/fraction/fraction-sub-type-option';
import type { FileStoreFractionControl } from '#common/types/blockml/parts/internal/file-store-fraction-control';
import type { FileStoreFractionType } from '#common/types/blockml/parts/internal/file-store-fraction-type';
import { getFractionTypeForAny } from '#front/app/functions/get-fraction-type-for-any';
import type { ParameterField } from './parameter-field';

export function makeDefaultParameterFraction(item: {
  field: ParameterField;
  isPlainAny: boolean;
}): Fraction {
  let { field, isPlainAny } = item;

  let fraction: Fraction;

  if (isUndefined(field.storeModel)) {
    let brick: string = isPlainAny ? 'any' : MALLOY_FILTER_ANY;

    fraction = {
      brick: brick,
      parentBrick: brick,
      operator: 'Or',
      type: getFractionTypeForAny({ result: field.result })
    };

    return fraction;
  }

  let fractionTypes: FileStoreFractionType[] = isUndefined(field.storeFilter)
    ? (field.storeContent?.results.find(
        result => result.result === field.storeResult
      )?.fraction_types ?? [])
    : [];

  let firstType: FileStoreFractionType = fractionTypes[0];

  let controls: FileStoreFractionControl[] = isUndefined(field.storeFilter)
    ? firstType?.controls
    : field.storeContent?.fields.find(
        candidate => candidate.name === field.storeFilter
      )?.fraction_controls;

  if (isUndefined(controls)) {
    return fraction;
  }

  let logicGroup: FractionLogic = isUndefined(firstType) ? undefined : 'OR';

  let storeFractionSubTypeOptions: FractionSubTypeOption[] = (
    ['OR', 'AND_NOT'] satisfies FractionLogic[]
  ).flatMap(logic =>
    fractionTypes.map(type => ({
      logicGroup: logic,
      typeValue: type.type,
      value: `${logic}${TRIPLE_UNDERSCORE}${type.type}`,
      label: type.label
    }))
  );

  fraction = {
    meta: firstType?.meta,
    operator: isUndefined(logicGroup) ? undefined : 'Or',
    logicGroup: logicGroup,
    type: 'StoreFraction',
    storeResult: field.storeResult,
    storeFractionSubTypeOptions: storeFractionSubTypeOptions,
    storeFractionSubType: firstType?.type,
    storeFractionSubTypeLabel: firstType?.label,
    storeFractionLogicGroupWithSubType: isUndefined(firstType)
      ? undefined
      : `${logicGroup}${TRIPLE_UNDERSCORE}${firstType.type}`,
    controls: controls.map(control => ({
      options: control.options,
      value: control.value,
      label: control.label,
      required: control.required,
      name: control.name,
      controlClass: control.controlClass,
      isMetricsDate: control.isMetricsDate
    }))
  };

  return fraction;
}
