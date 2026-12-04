import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';

export type ParameterFractionsChange = {
  fieldId: string;
  fractions: Fraction[];
};
